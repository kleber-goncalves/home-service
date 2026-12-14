# Plano de desempenho, cache, concorrência e sincronização

> **Versão:** 0.1  
> **Data:** 10/12/2026  
> **Status:** implementação incremental em `dev`; validação real após sincronização do Apps Script ainda pendente.  
> **Ambiente-alvo:** branch `dev` e Preview isolado, com dados fictícios.  
> **Fora do escopo:** habilitar backend em Production, alterar `main`, migrar o banco ou adicionar Redis sem uma decisão arquitetural separada.

## 1. Objetivo

Reduzir o tempo das operações do painel profissional, diminuir leituras e gravações desnecessárias no Google Sheets, controlar contenção entre requisições e fazer a interface recuperar o estado real sem depender de atualização manual da página.

Esta proposta nasceu do relato de falhas HTTP 502 durante várias operações de pausar/publicar serviços, seguido da necessidade de clicar em **Atualizar lista**. A ocorrência demonstra uma falha observada, mas os cabeçalhos enviados não identificam isoladamente sua causa. Não há evidência suficiente para afirmar que a sessão foi desconectada, que a planilha caiu ou que uma cota diária foi atingida.

**Regra de continuidade:** nenhuma alteração de backend, planilha, sessão, cache ou frequência de atualização deve ser implementada apenas com base na hipótese. Primeiro medir o fluxo atual; depois aplicar mudanças pequenas e testar cada etapa.

## 2. Conclusão arquitetural antecipada

A proposta de criar uma aba `CACHE` na planilha para imitar o Redis **não será adotada como solução inicial**.

Uma aba adicional continuaria sendo lida e gravada pelo Apps Script/Google Sheets. Isso poderia acrescentar operações de armazenamento sem retirar o custo de comunicação com a planilha. Uma aba temporária também não oferece, por si só, expiração automática, isolamento de cache, eviction, concorrência atômica ou recuperação de falhas equivalentes às de um serviço de cache dedicado.

A alternativa inicial a investigar é:

- usar o `CacheService` nativo do Apps Script para dados de leitura adequados a cache;
- aproveitar e ampliar somente quando necessário o cache em memória já existente no frontend;
- manter o Google Sheets como fonte oficial dos dados;
- manter as gravações críticas imediatas e confirmadas no armazenamento oficial;
- fazer o frontend aplicar a resposta confirmada do backend e reconciliar o estado quando o resultado de uma chamada for desconhecido;
- medir antes de alterar a frequência de sincronização.

O `CacheService` é temporário e best-effort: o Google informa que um item pode desaparecer antes do vencimento e que uma leitura pode retornar `null`. Portanto, cache deve ser reconstruível a partir da fonte oficial e nunca pode ser o único registro de um dado essencial. Consulte a [referência oficial do CacheService](https://developers.google.com/apps-script/reference/cache/cache-service).

## 3. Diagnóstico do código atual

A análise estática da branch `dev` encontrou os seguintes pontos. São fatos sobre o código consultado, não medições de duração em produção.

| Ponto observado | Comportamento atual | Efeito potencial |
|---|---|---|
| `toggleService()` em `src/pages/AuthDemoPage.jsx` | Aplica ao estado React o serviço confirmado devolvido por `service.setStatus`; consulta `service.listMine` somente como fallback quando a resposta não satisfaz o contrato. | O fluxo normal evita uma segunda chamada ao gateway/Apps Script. |
| Resposta de `service.setStatus` | O Apps Script devolve `{ updated: true, service }` depois de hidratar o serviço fora do lock. | O objeto devolvido é suficiente para atualizar o cartão sem reler a lista inteira. |
| `appGetServicesForUser_()` | Lê categorias, associações de cidades e a lista de serviços para montar os cartões. | A atualização de um único serviço pode provocar leituras e mapeamentos de vários registros. |
| `appSetServiceStatus_()` | Chama `appSetServiceImagesVisibility_()` dentro de `appWithLock_()`. | Operações no Google Drive mantêm o bloqueio global enquanto são processadas. |
| `appWithLock_()` | Usa `LockService.getScriptLock()` com espera de até 8 segundos. | Requisições diferentes do mesmo projeto podem disputar a mesma região crítica. |
| `appReserveNonce_()` | Usa novamente `getScriptLock()`, lê Script Properties, percorre as chaves de nonce, remove expiradas e grava a nova reserva. | Cada chamada autenticada também disputa o bloqueio usado pela proteção contra replay. |
| `appRequireProfessionalSession_()` | Valida a sessão, confirma o papel profissional e aplica o intervalo mínimo de 60 segundos antes de atualizar `SESSOES.ultima_atividade_em`. | Evita a escrita de atividade em operações profissionais muito próximas, sem renovar sessão de papel indevido. |
| `appRecords_()` | Lê o intervalo completo da aba solicitada e converte suas linhas em objetos. | Repetir `appFind_`/consultas de abas dentro do mesmo processamento pode repetir leituras. |
| Timeout do gateway | `REQUEST_TIMEOUT_MS = 15.000` e `AbortSignal.timeout()` na chamada ao Apps Script. | A Vercel pode encerrar a espera e devolver erro enquanto o processamento remoto já começou ou ainda está em andamento. |
| Interface após falha | `toggleService()` apenas apresenta aviso no `catch`; não reconcilia automaticamente. | A tela pode continuar exibindo o estado anterior mesmo quando a gravação já ocorreu. |

### 3.1. Caminho atual de pausar/publicar

1. O frontend envia `POST /api/app` com a ação `service.setStatus`.
2. A Function valida a requisição, sessão/CSRF e assina a comunicação server-to-server.
3. O Apps Script valida HMAC, timestamp e nonce. A reserva do nonce utiliza `ScriptLock` e Script Properties.
4. `appSetServiceStatus_()` adquire o bloqueio global de negócio.
5. O Apps Script revalida sessão e propriedade do serviço, atualizando a atividade da sessão.
6. A operação sincroniza permissões das imagens no Drive e altera o status em `SERVICOS`. A ordem é diferente entre pausa e publicação e existe compensação em caso de falha na publicação.
7. O Apps Script registra auditoria sob lock; depois libera a região crítica e monta a resposta do serviço com leituras de categorias, cidades, relações, serviços e imagens.
8. Depois da liberação do lock, o Apps Script hidrata e devolve o serviço atualizado. O React aplica esse objeto diretamente; `service.listMine` fica reservado ao fallback quando a resposta não satisfaz o contrato ou à reconciliação após resultado ambíguo.

O caminho de status não é apenas uma atualização de célula. Ele coordena sessão, nonce, bloqueios, Sheets, Drive, auditoria e montagem da resposta.

**Linha de base real na Preview (11/12/2026):** as execuções de pausa e retomada concluíram com HTTP 200, mas levaram 11.361 ms e 11.178 ms no Apps Script. Cada uma fez 27 leituras, leu 5.718 linhas, executou três escritas e duas chamadas de permissão no Drive. O lock ficou retido por 10.862 ms e 10.555 ms; as permissões do Drive consumiram 1.209 ms e 2.852 ms, respectivamente. A leitura de 5.718 linhas inclui a reconstrução de índices completos de `CIDADES` e `SERVICO_CIDADES` para hidratar uma resposta que contém somente o serviço alterado. São duas observações funcionais individuais, não média/p95.

**Medição posterior à otimização de hidratação no backend (11/12/2026, antes da retirada da chamada redundante do frontend):** duas alterações de status retornaram HTTP 200. O Apps Script levou 9.308 ms e 10.883 ms; o lock de negócio ficou retido por 5.698 ms e 6.191 ms. A retenção média observada dessas duas execuções foi 5.944,5 ms, cerca de 44,5% abaixo da linha de base de 10.708,5 ms. A amostra é pequena e não representa p50/p95 nem garante a mesma redução sob outra carga. A hidratação fora do lock levou 3.094 ms e 4.244 ms; portanto, continua relevante para o tempo total, mas não para a contenção do lock.

Na mesma janela, o frontend ainda fez uma chamada `service.listMine` após cada alteração: 18 leituras e 5.692 linhas por chamada, com 9.387 ms e 7.116 ms no gateway. A atualização local com o serviço retornado por `service.setStatus` elimina essa consulta no caminho normal. O fallback de listagem permanece somente para resposta incompleta/incompatível e para reconciliação de um resultado ambíguo.

### 3.2. Limites já identificados

- `APP_LOCK_TIMEOUT_MS = 8000`: tempo configurado para obter o ScriptLock no Apps Script.
- `REQUEST_TIMEOUT_MS = 15000`: timeout configurado pelo gateway para a comunicação com o Apps Script.
- `APP_NONCE_RETENTION_MS = 10 minutos e 30 segundos` e `APP_MAX_ACTIVE_NONCES = 2500`: proteção contra replay baseada em Script Properties.
- `APP_SESSION_IDLE_MS = 30 minutos`: limite de inatividade da sessão principal.
- O timeout de 15 segundos é o limite da chamada HTTP do gateway; não é prova de que o Apps Script parou de executar quando a espera da Vercel termina.

Não aumentar esses limites como primeira correção. Aumentar timeout sem remover trabalho desnecessário pode apenas prolongar a espera e a retenção de bloqueios.

## 4. Fonte da verdade e separação das responsabilidades

| Tipo de informação/operação | Fonte ou mecanismo proposto | Regra |
|---|---|---|
| Status do serviço (`published`/`paused`) | Aba `SERVICOS` | Persistir imediatamente no registro oficial, sob validação e proteção contra concorrência. |
| Sessão, expiração e revogação | Aba `SESSOES` e validação server-side | Criar, revogar e validar de forma durável. Não adiar a persistência da sessão para outra aba temporária. |
| Atividade da sessão | `SESSOES.ultima_atividade_em` | Avaliar redução de gravações repetidas com intervalo mínimo de atualização, sem enfraquecer o limite de inatividade. |
| Nonce HMAC / prevenção de replay | Mecanismo durável e atômico validado | Não substituir por cache volátil: perder uma entrada de replay pode permitir a aceitação de uma requisição repetida. |
| Categorias e municípios | `CacheService` e cache local quando apropriado | Dados relativamente estáveis, reconstruíveis a partir do Sheets e com invalidação definida. |
| Serviços públicos | Fonte oficial + eventual cache curto após prova de invalidação | Não permitir que um status pausado permaneça elegível por causa de cache desatualizado. |
| Lista privada do profissional | Fonte oficial e estado do frontend | Não compartilhar cache privado entre usuários; validar sessão e propriedade no backend. |
| Permissões de imagens no Drive | Google Drive, coordenado com o status oficial | Tratar como efeito externo não atômico; não declarar concluída uma operação que ainda dependa de confirmação obrigatória do Drive. |
| Apresentação e feedback | React | Pode atualizar a tela com dados retornados pelo backend, mas não substitui a confirmação do servidor. |

**Não usar uma aba de cache como estágio intermediário para depois transferir sessão ou status de negócio à aba oficial.** Isso criaria dois estados concorrentes e uma janela em que a aplicação poderia confirmar algo que ainda não está persistido na fonte de verdade.

## 5. Estratégia de cache a investigar

### 5.1. CacheService no Apps Script

Investigar `CacheService.getScriptCache()` primeiro para dados públicos compartilháveis entre as execuções do script. A leitura deve seguir o padrão *cache-aside*:

1. tentar ler a chave;
2. se houver valor válido, devolver o valor;
3. em caso de ausência, ler a fonte oficial;
4. reconstruir e armazenar o valor com TTL curto;
5. sempre aceitar cache miss/eviction e recuperar do Sheets.

As chaves devem ter namespace e versão, por exemplo `public:catalog:v1` e `public:cities:<query-normalizada>:v1`. O conteúdo precisa ser sanitizado e não pode carregar segredos, token de sessão, CSRF, credenciais, dados privados ou autorização já decidida.

**Candidatos iniciais:**

| Dado | Candidato | Condição para aceitar |
|---|---|---|
| Categorias públicas | Cache de script, TTL inicial a testar entre 5 e 10 minutos | Invalidar ao alterar categoria; cache miss deve ler Sheets. |
| Municípios ativos / pesquisa de cidade | Cache de script por consulta normalizada, TTL inicial a testar entre 1 e 5 minutos | Invalidar após sincronização/alteração de cidades; respeitar limite de resultados e não guardar CEP/endereço pessoal. |
| Catálogo público de baixa volatilidade | Avaliar depois dos anteriores | Separar dados estáveis do status de publicação; medir benefício e garantir invalidação. |
| Serviços e status | Não cachear inicialmente como fonte de decisão | Status de pausa/publicação precisa refletir a fonte oficial; só considerar cache curto se invalidação e elegibilidade forem comprovadas. |
| Sessões, papéis e autorizações | Não cachear inicialmente | Revogação, suspensão, expiração e propriedade devem continuar sendo verificadas no backend. |
| Nonces/replay HMAC | Não usar CacheService | A proteção contra replay exige retenção/coordenação confiável; eviction prematura seria uma falha de segurança. |

Os TTLs acima são hipóteses para a prova de conceito, não valores aprovados. Eviction antes do TTL é possível; o código precisa funcionar corretamente quando o valor não existir.

### 5.2. Não criar a aba `CACHE`

Uma aba chamada `CACHE` somente seria reavaliada se uma necessidade específica de fila/estado operacional durável fosse comprovada. Nesse caso, ela não seria chamada de cache: seria um registro de processamento, com estados, tentativas e reconciliação, seguindo uma arquitetura de *outbox*. Isso exigiria uma análise separada de atomicidade, retenção, concorrência, reprocessamento e limpeza.

O objetivo desta frente é reduzir operações de Sheets, portanto adicionar uma aba sem evidência de benefício contraria a intenção principal.

### 5.3. Cache no frontend

Já existe cache em memória compartilhado para o catálogo público em `src/services/public-catalog-store.js`, com TTL configurado em dois minutos e proteção contra tentativas repetidas após erro.

Aproveitar essa estrutura em vez de criar caches paralelos sem proprietário claro. Para a área profissional, atualizar o estado local com a resposta de uma mutação confirmada e consultar novamente o servidor somente quando necessário para reconciliação ou atualização externa.

## 6. Concorrência, bloqueios e gravações

### 6.1. Medir antes de redesenhar o LockService

O código atual usa `ScriptLock` tanto para reserva do nonce como para regiões críticas de negócio. O bloqueio de script é compartilhado por usuários/processos do mesmo script; não deve ser simplesmente removido ou trocado por um lock de escopo menor, pois as abas/recursos compartilhados ainda precisam de proteção.

A primeira etapa é instrumentar:
- tempo esperando o lock;
- tempo dentro do lock;
- função/ação que solicitou o lock;
- duração de leituras e gravações do Sheets;
- duração e quantidade de chamadas ao Drive;
- resultado e código lógico final.

Não registrar token de sessão, cookie, CSRF, nonce, assinatura HMAC, senha, payload integral ou dados pessoais.

### 6.2. Reduzir o tempo dentro das regiões críticas

Investigar, nesta ordem:

1. evitar leituras repetidas da mesma aba durante uma execução; carregar uma vez, reutilizar o conjunto em memória e invalidar essa cópia local após escrita;
2. agrupar leituras/gravações quando a regra permitir;
3. evitar montar todos os cartões para retornar somente o serviço que foi alterado;
4. mover a hidratação somente de leitura da resposta de `service.setStatus` para depois do lock, sem mover a sincronização de permissões do Drive nesta etapa;
5. limitar a escrita de `ultima_atividade_em` a no máximo uma vez a cada 60 segundos também em `appRequireProfessionalSession_()`, após confirmar o papel profissional; a alteração foi implementada e coberta por testes com atividade recente e exatamente no limite;
6. rever a reserva de nonces e a limpeza/varredura de Script Properties, sem enfraquecer o bloqueio anti-replay;
7. avaliar a separação entre transição de status e operações externas de permissão no Drive, com controle de estado intermediário e reconciliação.

O Apps Script recomenda minimizar chamadas a serviços e agrupar operações de leitura/gravação. Isso apoia a investigação de acesso repetido ao Sheets, mas cada mudança deve preservar a integridade das regras. Consulte [Práticas recomendadas do Apps Script](https://developers.google.com/apps-script/guides/support/best-practices).

### 6.3. Status e permissões do Drive

O Sheets e o Drive não formam uma transação distribuída. O código atual executa a mudança de visibilidade das imagens dentro da seção protegida pelo ScriptLock. A primeira otimização implementada em 11/12/2026 mantém esse comportamento: apenas a montagem de resposta somente de leitura foi movida para fora do lock. A duração da sincronização de permissões e a contenção restante serão medidas separadamente antes de qualquer redesenho.

Antes de mover permissões do Drive para fora do bloqueio ou executá-las em segundo plano, confirmar:
- se todas as formas de entrega de imagem revalidam a elegibilidade no backend;
- se uma imagem pausada fica inacessível mesmo antes da revogação efetiva no Drive;
- como representar uma operação parcialmente concluída;
- como reprocessar falhas e evitar que uma tarefa antiga reverta uma alteração mais nova;
- como impedir publicação/pausa concorrente do mesmo serviço.

Uma possível evolução é uma transição explícita com versão/estado esperado e uma tarefa durável de reconciliação (*outbox*). Não implementar sem provar a proteção do conteúdo e a recuperação após falha.

## 7. Sincronização automática e atualização da interface

### 7.1. Por que não adotar polling global de um segundo

No catálogo atual, cada ciclo do frontend consulta separadamente `public.services` e `public.catalog`. Um polling a cada segundo pode gerar até **120 requisições de gateway/Apps Script por minuto para cada aba aberta** (duas ações por ciclo); dez abas abertas podem chegar a 1.200 requisições por minuto, antes das ações normais do usuário.

Cada ação atravessa a Function Vercel, a assinatura HMAC e a reserva de nonce em `Script Properties` protegida por `ScriptLock`. Além disso, `public.services` reconstrói índices e lê registros de usuários, profissionais, categorias, cidades, serviços e imagens; `public.catalog` consulta categorias. Não é uma simples leitura de uma célula. O aumento de frequência pode elevar leituras, execuções e contenção do mesmo lock usado por outras operações.

A atualização de um segundo não será o padrão desta arquitetura. Também não será criado gatilho do Apps Script para executar/sincronizar a planilha a cada segundo. A fonte de dados continua sendo o Sheets; a aplicação consulta novamente a fonte quando precisa revalidar a interface.

### 7.2. Estratégia proposta

| Situação | Comportamento proposto |
|---|---|
| Usuário pausa/publica um serviço e o backend confirma | Aplicar imediatamente o objeto devolvido por `service.setStatus`; usar `service.listMine` apenas como fallback se a resposta estiver incompleta/incompatível. |
| Ação termina em timeout/502 | Não reenviar automaticamente a mutação. Fazer uma única consulta de reconciliação para descobrir o estado real. |
| Usuário volta à aba ou janela recebe foco | Atualizar a lista se o snapshot estiver desatualizado. |
| Catálogo público em uma aba visível | Revalidar o snapshot compartilhado a cada 15 segundos; o store mantém uma única consulta em andamento e publica o resultado para Home, catálogo, categorias e detalhes de serviços. |
| Aba em segundo plano/oculta | Suspender consultas periódicas; revalidar ao voltar para a aba. |
| Usuário retorna à janela (focus) | Solicitar revalidação, respeitando o TTL e evitando uma chamada redundante recém-concluída. |
| Falha na sincronização | Preservar o último snapshot válido e respeitar o intervalo de retry de 30 segundos. |
| Mutação confirmada no próprio fluxo | Continuar aplicando imediatamente a resposta do backend; o polling atende mudanças feitas por outra sessão/planilha. |
| Nenhuma necessidade de atualização entre usuários | Preferir atualizar por ação, foco e navegação; não manter polling contínuo. |

**Implementação inicial:** o `publicCatalogStore` usa TTL/polling de 15 segundos, um único timer compartilhado entre todos os componentes inscritos, suspensão em abas ocultas, revalidação ao recuperar visibilidade/foco e proteção single-flight contra consultas sobrepostas. O retry após erro permanece em 30 segundos. O intervalo é uma decisão conservadora inicial, não garantia de atualização em tempo real: a mudança aparece após a consulta e o tempo de resposta do Apps Script.

### 7.3. Opções para tempo real

Polling é uma consulta periódica, não um mecanismo de atualização instantânea da planilha. Atualizações por push (SSE/WebSocket/mensageria) exigiriam uma infraestrutura de eventos com identidade, entrega, reconexão e autorização. Isso não está presente na arquitetura atual e não deve ser adicionado antes de existir uma necessidade real que justifique o custo.

## 8. Feedback e recuperação no frontend

Os fluxos de edição e de pausar/publicar aplicam diretamente o serviço confirmado pelo backend e evitam uma segunda listagem no caminho normal. A edição usa a resposta unitária de `service.update`; o cadastro de um serviço ainda usa `service.listMine` após `service.create`, pois essa mutação não faz parte desta otimização. Em caso de timeout/502, a mutação não é repetida automaticamente: a execução remota pode continuar depois que o gateway encerra a espera. O usuário deve atualizar a lista oficial antes de tentar novamente. O fallback de listagem também protege contra uma resposta de sucesso que não corresponda ao contrato esperado.

| Estado | Feedback esperado |
|---|---|
| Ocioso | Botão Pausar/Publicar disponível conforme o status confirmado. |
| Enviando | Rótulo contextual como **Pausando...** ou **Publicando...**; impedir clique repetido no mesmo serviço. |
| Confirmado | Aplicar o objeto retornado pelo backend ao estado React e mostrar confirmação breve. |
| Resultado desconhecido | Mostrar **Verificando status...** e consultar o estado oficial uma única vez. |
| Reconciliação confirmou a alteração | Atualizar cartão e informar que o estado foi confirmado após a recuperação. |
| Reconciliação não conseguiu confirmar | Manter o estado como não confirmado, explicar que a operação pode ter sido processada e oferecer atualização posterior; não inventar sucesso ou falha. |
| Erro de regra/validação | Mostrar a mensagem específica e não executar reconciliação desnecessária. |

Regras:
- não marcar uma mutação como concluída antes da confirmação do backend;
- não repetir automaticamente uma operação de mudança de estado após timeout;
- considerar idempotência: solicitar novamente um estado já aplicado não deve repetir operações externas ou duplicar auditoria sem necessidade;
- avaliar um identificador de operação/versão esperada para rejeitar alterações concorrentes obsoletas;
- preferir estado ocupado por serviço, evitando bloquear toda a área profissional quando isso não for necessário;
- não expor mensagens internas, payloads ou segredos.

## 9. Plano de execução por etapas

### Etapa 0 — Observabilidade e linha de base

A instrumentação inicial foi integrada pela PR #83; a correlação das métricas Apps Script → Vercel foi integrada pela PR #84 e está ativa na Preview de `dev`. Em 11/12/2026, os eventos `conecta_request_metrics` já apresentavam `appsScriptCalls` preenchido, confirmando a correlação entre gateway e Apps Script.

- `api/app.js` injeta o logger do runtime Vercel. O gateway emite um evento JSON `conecta_request_metrics` por requisição válida, com `requestId`, ação do navegador, resultado HTTP, duração total, quantidade/duração das chamadas upstream e a lista `appsScriptCalls`.
- O Apps Script calcula duração/dispatch, espera e retenção dos locks de nonce e de negócio, quantidade/duração das leituras e gravações do Sheets, linhas processadas e chamadas/duração das permissões do Drive.
- Nesta melhoria, o Apps Script inclui essas métricas em um campo interno `internalMetrics` da resposta autenticada. O gateway valida `event`, camada, `requestId`, ação, resultado e uma allowlist fixa de campos numéricos; incorpora somente os campos permitidos ao log Vercel e remove `internalMetrics` antes de montar a resposta ao navegador.
- O transporte usa a própria resposta do Apps Script; não cria gravações no Sheets, não exige projeto GCP Standard e não depende da visualização detalhada do painel de Execuções. A instrumentação não registra o payload, cookie, token, hash de token, CSRF, assinatura HMAC, nonce, senha, e-mail, nome, IDs privados ou conteúdo da planilha.
- O gateway aceita ausência de `internalMetrics` para manter compatibilidade durante a atualização de versão do Apps Script. Nessa situação, o evento Vercel registra `appsScriptCalls: []`, permitindo identificar que a métrica upstream não foi recebida.
- Testes cobrem resposta com métricas, ausência do metadado na resposta pública, múltiplas chamadas Apps Script em uma única operação, erro lógico e ausência de logs de console do Apps Script.
- A correlação unificada foi validada em Preview: os eventos Vercel contêm as métricas internas permitidas do Apps Script, sem gravação adicional no Sheets e sem exposição do metadado ao navegador.
- A linha de base operacional foi coletada em amostras reais, mas ainda é pequena para p95 confiável; os resultados devem ser tratados como observações, não como SLA.

**Etapa concluída:** transporte, sanitização e correlação de telemetria estão integrados. A otimização passa a ser guiada pelos componentes observados nos logs.

### Etapa 1 — Eliminar a requisição redundante no frontend

Usar as respostas unitárias de `service.setStatus` e `service.update`, que já devolvem o serviço atualizado, para atualizar o estado local. Manter `service.listMine` somente como fallback quando a resposta não respeitar o contrato, para reconciliação após timeout/resultado ambíguo e após `service.create` (fora desta subetapa).

Adicionar os estados de feedback descritos na seção 8. Um timeout nunca deve disparar repetição automática da mutação: primeiro reconciliar com o estado persistido.

**Saída esperada:** uma chamada para cada edição/alteração de status concluída, sem listagem redundante; consulta adicional apenas quando necessária.

### Etapa 2 — Otimizar o caminho de dados do Apps Script

Reutilizar leituras dentro da mesma execução, evitar remontar a lista inteira para devolver um único serviço, agrupar operações elegíveis e avaliar a atualização de atividade de sessão com intervalo mínimo.

**Subetapa integrada à `dev` pela PR #85 — índice de imagens por execução:**

- `appBuildImageIndexes_()` lê `IMAGENS` uma vez por execução e separa os registros ativos por serviço e por profissional.
- `appGetServicesForUser_()`, `appGetPublicServices_()` e `appGetPublicProfessional_()` reutilizam o índice durante a montagem da resposta; não fazem nova leitura de `IMAGENS` para cada serviço.
- As regras de visibilidade são preservadas: somente imagens ativas entram nas listas; a foto de perfil do catálogo público continua exigindo uma única foto ativa na ordem 1; o perfil público mantém a regra anterior de exatamente uma foto ativa, independentemente da ordem.
- O índice existe somente na execução atual. Não é `CacheService`, não persiste entre requisições e não altera Sheets como fonte da verdade.
- A otimização foi confirmada nos logs da Preview: `public.services` passou de 28 para 18 leituras por chamada e `service.listMine` de 22 para 18. A contagem de linhas lidas permanece alta; o ganho comprovado é a eliminação de leituras repetidas da aba `IMAGENS`.
- O escopo do `ScriptLock`, a validação de sessão e as operações de escrita não foram modificados pela PR #85.
- Testes de regressão com vários serviços e imagens sintéticas fixam `sheetReadCalls` em 17 para `service.listMine`, 17 para `public.services` e 18 para a consulta paginada de perfil público, incluindo as leituras de cabeçalho medidas pelo harness. São contagens do harness determinístico, não uma promessa de latência no ambiente Google real.
- A redução de latência real ainda precisa ser medida na Preview após integrar a branch, sincronizar o Apps Script e publicar nova versão do Web App.

**Subetapa implementada diretamente na `dev` — reduzir contenção em consultas autenticadas e reserva de nonce:**

- `session.me`, `service.listMine` e `profile.publicSettings.get` mantêm a validação da sessão/papel e a gravação de atividade dentro do lock global, mas montam suas respostas somente de leitura após liberar o lock. Operações mutáveis continuam protegidas durante a leitura de propriedade, validação e escrita.
- `appRequireSession_()` persiste `ultima_atividade_em` no máximo uma vez a cada 60 segundos. O timeout ocioso de 30 minutos e a expiração absoluta de 8 horas permanecem inalterados; a janela reduz a frequência de escrita sem transformar sessão em cache.
- A reserva de nonce continua em `ScriptProperties` sob `ScriptLock`. O contador ativo é mantido incrementalmente e as chaves expiradas são varridas na inicialização/migração, a cada 60 segundos ou antes de atingir o limite de 2.500. O controle de replay permanece fechado e os nonces não migram para `CacheService`.
- Os testes verificam a rejeição de replay, a migração de chaves legadas, a limpeza periódica, o limite de atualização de atividade e a execução das leituras de hidratação fora do lock.

**Subetapa implementada diretamente na `dev` — hidratação de `service.setStatus` fora do lock:**

- A sessão/papel, propriedade, sincronização de permissões no Drive, status e auditoria permanecem protegidos pela mesma região crítica e na mesma ordem anterior.
- Após a auditoria e liberação, `appGetServicesForUser_()` monta o serviço retornado. As leituras de categorias, `CIDADES`, `SERVICO_CIDADES`, `SERVICOS` e `IMAGENS` não bloqueiam mais outras execuções enquanto compõem a resposta.
- Sete tempos medem autorização, perfil, serviço, permissões no Drive, atualização, auditoria e hidratação. O gateway só encaminha campos numéricos permitidos e remove `internalMetrics` da resposta pública.
- Os testes mantêm a resposta com o serviço atualizado, confirmam a gravação/auditoria e verificam que as leituras de hidratação ocorreram fora do lock.
- A sincronização Drive continua sob lock porque mover o efeito externo sem versionamento/reconciliação permitiria que uma pausa antiga terminasse depois de uma publicação mais recente e revertesse indevidamente a permissão. Não alterar essa ordem sem uma solução para concorrência e falha parcial.

**Subetapa atual — hidratação direcionada da resposta:** substituir a reconstrução de toda a lista por `appGetServiceForProfessional_()`, acionada depois do lock. A função localiza somente o serviço, a categoria, as relações de cidade daquele serviço, os registros das cidades referenciadas e as imagens ativas daquele serviço. Para isso, usa `Range.createTextFinder()` com correspondência da célula inteira e lê a linha completa apenas dos resultados encontrados. `appGetServicesForUser_()` permanece inalterada para a listagem normal do painel.

A busca usa métricas próprias `sheetFindCalls`, `sheetFindDurationMs` e `sheetFindMatches`; linhas recuperadas continuam contabilizadas em `sheetRowsRead`. O tempo total `serviceStatusResponseHydrationMs` é dividido em busca do serviço, categoria, relações, cidades e imagens. O uso de TextFinder evita transferir e transformar todos os registros dessas abas para a resposta unitária, mas o custo de pesquisa interna do Google deve ser confirmado na Preview após publicar o Apps Script.

**Regras de equivalência:** preservar a ordem das cidades associadas, remover IDs de cidade duplicados da mesma forma que o caminho completo, usar a cidade principal somente quando não houver relação explícita, descartar cidade inexistente, manter cidades inativas identificadas pelo status, expor somente imagens ativas e manter a ordenação de imagens. O helper foi testado por comparação profunda com o serviço extraído de `appGetServicesForUser_()`, usando vários municípios e imagens ativas/inativas.

A autorização, propriedade, gravação do status, sincronização de permissões no Drive e auditoria não foram movidas. O novo helper revalida o proprietário ao ler a linha do serviço fora do lock; se o registro não estiver mais ligado ao perfil esperado, a resposta não devolve o serviço.

**Próximos itens desta etapa:** sincronizar/publicar manualmente a nova versão de `Code.gs` e medir pausa/despausa na Preview; comparar a hidratação direcionada com a versão anterior em tempo, leituras, linhas e chamadas TextFinder. Não separar as permissões Drive sem desenho explícito de versão e reconciliação.

**Saída obrigatória:** testes de autorização, sessão, integridade e concorrência aprovados; comparação de duração e quantidade de operações com a linha de base.

**Subetapa implementada na `dev` — edição unitária de serviço (`service.update`):**

- A instrumentação real da Preview registrou duas tentativas de edição em 11/12/2026 com `502 UPSTREAM_TIMEOUT`, encerradas pelo gateway em 15.007 ms e 15.010 ms. Como `appsScriptCalls` veio vazio, não houve resposta do Apps Script para confirmar o resultado dessas tentativas.
- A análise do caminho antigo encontrou leituras completas repetidas de `CIDADES` e `SERVICO_CIDADES` para validar/substituir relações, seguidas da reconstrução de toda a lista de serviços ainda dentro do lock global. O problema não era apenas o segundo pedido do frontend: o próprio Apps Script mantinha trabalho excessivo na região crítica.
- `appPrepareServiceCityUpdate_()` agora busca somente as relações do serviço e as cidades selecionadas/necessárias, validando todos os IDs antes de qualquer mutação. `appApplyServiceCityUpdate_()` aplica inclusões/remoções sob o mesmo lock, preservando deduplicação e ordem.
- A validação de sessão/papel, propriedade, estado, categoria, cidades, preço, atualização de `SERVICOS`, alterações em `SERVICO_CIDADES` e auditoria permanecem sob `ScriptLock`. Nenhuma gravação de negócio foi deslocada para fora da região crítica.
- Depois da liberação, `appGetServiceForProfessional_()` hidrata somente o serviço editado usando as buscas direcionadas já exercitadas em `service.setStatus`. A resposta mantém o contrato `{ updated: true, service }`; a suíte compara a resposta com a listagem completa.
- O frontend aplica o objeto retornado e não chama `service.listMine` depois de uma edição confirmada. O fluxo de cadastro (`service.create`) continua com sua reconciliação existente.
- Em `UPSTREAM_TIMEOUT`, a interface informa que o resultado é desconhecido e orienta atualizar a lista antes de repetir; não repete a mutação automaticamente, pois o Apps Script pode concluir depois que a Vercel encerra a espera.

**Validação pendente após integração:** CI, Preview atualizada e sincronização/publicação manual do novo `Code.gs` no Web App Apps Script existente; somente então repetir a edição real e confirmar HTTP 200/métricas. A edição ainda não pode ser declarada resolvida em runtime até essa validação.

### Etapa 3 — Revisar bloqueios e nonce

A primeira redução de contenção foi implementada diretamente na `dev` e publicada no Web App Apps Script existente: `session.me`, `service.listMine` e `profile.publicSettings.get` autenticam/atualizam atividade sob lock, mas hidratam os dados de resposta depois de liberar a região crítica. A atividade da sessão é gravada no máximo a cada 60 segundos e a reserva de nonce usa contador conservador com limpeza periódica em Script Properties. O lock global continua compartilhado; não foi removido nem substituído por armazenamento volátil.

**Medição real após essa publicação (11/12/2026):** em uma amostra funcional pequena de 10 requisições concentradas em aproximadamente dois minutos, `session.me` concluiu com `businessLockHoldMs=943`; `service.listMine` ficou em 1.928 ms, ante a referência anterior de 5.610 ms; `profile.publicSettings.get` ficou em 1.512 ms. A mesma amostra ainda registrou espera de nonce de até 4.797 ms e uma resposta `auth.me` com `UPSTREAM_TIMEOUT` aos 15 s. `auth.login` continuou sendo um gargalo: `session.create` reteve o lock por 6.204 ms.

**Medição após a publicação dessa revisão (11/12/2026):** uma nova chamada real `auth.login` concluiu com HTTP 200. `session.create` levou 9.140 ms, com lock de negócio em 5.732 ms (contra 6.204 ms na medição anterior, redução observada de 7,6%), espera do lock em 121 ms, 12 leituras/5.595 linhas e três escritas/541 ms. `auth.login` totalizou 13.560 ms. Trata-se de uma observação isolada, não de uma média ou p95; o tempo total aumentou apesar da pequena redução na retenção do lock.

**Instrumentação já integrada à `dev`:** sete etapas de `appCreateSession_` e sete etapas de `appSetServiceStatus_` são medidas separadamente. Para status, o conjunto diferencia validação/autorização, consultas de perfil/serviço, permissões no Drive, atualização do registro, auditoria e hidratação pós-lock. O gateway faz allowlist numérica e mantém o metadado fora da resposta ao navegador. A próxima medição deve ocorrer após sincronizar/publicar manualmente o novo `Code.gs` na implantação Web App existente e executar uma pausa e uma retomada reais na Preview.

**Saída obrigatória:** CI aprovada; testes de replay, duplicidade, expiração, falha fechada do limite, sessão, autorização e propriedade aprovados; nova coleta de métricas reais para confirmar redução de espera/hold e ausência de novos `NONCE_STORE_UNAVAILABLE`.

### Etapa 4 — POC de CacheService

Começar por categorias e municípios, com cache miss, TTL curto, namespace versionado, invalidação após alteração e leitura de fallback no Sheets. Não incluir sessão, autorização, nonce ou status de serviço na primeira prova.

**Saída obrigatória:** cache hit reduz leituras, eviction não quebra funcionalidade, usuário não recebe dados privados de outro usuário e invalidação funciona após atualização.

### Etapa 5 — Sincronização adaptativa

Implementar atualização por resposta de mutação, foco/visibilidade e, se houver necessidade demonstrada, polling controlado com intervalo ajustável e backoff.

Comparar 1 s, 5 s, 10–15 s e 30 s somente em ambiente isolado e com métricas. O intervalo de um segundo só poderia ser escolhido se o ganho justificar claramente a carga adicional.

**Saída obrigatória:** número de requisições, latência, consistência visual e comportamento em abas ocultas documentados.

### Etapa 6 — Reconciliação de Drive (se necessária)

Somente depois de provar os caminhos de autorização e de entrega de imagens, decidir se existe benefício real em uma fila durável de tarefas para atualizar permissões. Definir idempotência, versionamento, tentativas, falhas permanentes, reconciliação e estado apresentado ao usuário.

**Saída obrigatória:** imagens pausadas/suspensas nunca ficam acessíveis por uma rota pública devido a estado antigo ou tarefa atrasada.

## 10. Plano de testes e critérios de aceitação

Executar em cópia isolada da planilha e pasta de Drive, com dados sintéticos. Não fazer teste de carga agressivo na integração compartilhada.

| Grupo | Cenário | Resultado esperado |
|---|---|---|
| Mutação | Pausar um serviço sem imagens | Estado confirmado e cartão atualizado sem segunda listagem redundante. |
| Mutação | Pausar/publicar com 1 e 5 imagens | Resultado e permissões consistentes; duração e chamadas ao Drive medidas. |
| Sequência | Alternar o mesmo serviço várias vezes em sequência | Estado final corresponde à última operação aceita; sem duplicidade indevida de auditoria. |
| Concorrência | Duas requisições para o mesmo serviço | Uma ordem de transição determinística; nenhuma resposta antiga sobrescreve estado mais recente. |
| Concorrência | Operações em serviços diferentes | Contenção e tempo de espera mensurados; integridade preservada. |
| Falha ambígua | Forçar timeout depois de iniciar a mutação | Frontend consulta o estado oficial; não repete a mutação automaticamente. |
| Sessão | Logout, revogação, expiração e conta suspensa | Operações protegidas continuam negadas mesmo com cache aquecido. |
| Cache | Cache frio, aquecido, expirado e removido antecipadamente | Cache miss recupera a fonte oficial; nenhum dado essencial fica indisponível. |
| Invalidação | Alterar/sincronizar cidade ou categoria | A próxima leitura não serve dado obsoleto além da regra aprovada. |
| Imagens | Falha durante sincronização de permissões | Estado parcial é detectado, conteúdo permanece protegido e reconciliação é possível. |
| Interface | Aba oculta, foco, retorno e queda de conexão | Sem polling desnecessário em segundo plano; atualização/reconciliação ao retornar. |
| Polling público | Abas visíveis/ocultas, vários componentes inscritos, requisição em andamento e erro | Um único timer compartilhado; sem requisições sobrepostas; atualização em 15 s e retry de 30 s. |

### Critérios mínimos antes de integrar

- Nenhum teste de autorização, CSRF, sessão, replay HMAC ou propriedade pode regredir.
- Nenhuma sessão ou mudança crítica de status depende exclusivamente de cache.
- Uma resposta de sucesso atualiza o painel sem uma segunda leitura completa e redundante no caminho normal; a consulta completa fica restrita a fallback/reconciliação.
- Um timeout não leva a repetição automática de uma mutação.
- O estado real depois de falha ambígua é consultado antes de a interface declarar sucesso/falha.
- Cache miss e eviction são comportamentos normais e cobertos por testes.
- Nenhum dado privado é compartilhado por chave de cache pública.
- p50/p95, contagem de chamadas e erros são comparados com a linha de base.
- A operação de pausa/publicação permanece consistente com a visibilidade e autorização das imagens.
- A homologação manual no Preview de `dev` é registrada pelo responsável.

Os alvos numéricos de latência serão definidos após medir a linha de base; não inventar metas sem conhecer o desempenho atual e a variação real dos serviços Google.

## 11. Riscos e decisões que permanecem abertas

1. O Apps Script pode continuar sendo o gargalo mesmo com cache, por causa de sessões, nonce, locks e operações externas.
2. Cache público mal invalidado pode exibir conteúdo antigo. Cache não pode decidir autorização ou elegibilidade.
3. Diminuir a espera do lock sem redesenhar as operações críticas pode provocar colisões e perda de integridade.
4. Fazer Drive em segundo plano pode melhorar resposta inicial, mas exige proteger todas as rotas de imagem e manter uma reconciliação durável.
5. Polling de um segundo pode aumentar tráfego, execuções e contenção sem produzir uma melhora percebida proporcional.
6. Sheets permanece adequado ao escopo didático atual, mas não é um Redis nem um banco operacional projetado para alto volume concorrente. Se o protótipo evoluir para uso real, requisitos de escala, disponibilidade e transação devem reabrir a decisão de persistência — em vez de acumular abas auxiliares.
7. Esta proposta não certifica segurança, capacidade ou escalabilidade e não autoriza dados pessoais reais.

## 12. Referências técnicas

- [Google Apps Script — CacheService](https://developers.google.com/apps-script/reference/cache/cache-service): escopo dos caches e comportamento best-effort.
- [Google Apps Script — Práticas recomendadas](https://developers.google.com/apps-script/guides/support/best-practices): minimizar chamadas a serviços, agrupar leituras e gravações e usar cache.
- [Google Apps Script — LockService](https://developers.google.com/apps-script/reference/lock/lock-service): escopos de bloqueio e exclusão mútua.
- [Google Apps Script — Cotas e limites](https://developers.google.com/apps-script/guides/services/quotas): limites que podem interromper execuções e necessidade de monitoramento.
- [Google Sheets API — spreadsheets.batchUpdate](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate): atomicidade de operações dentro de um lote do mesmo arquivo; não constitui transação distribuída com Drive.

## 13. Estado de implementação

- A instrumentação e a correlação Apps Script → Vercel estão integradas à `dev` pelas PRs #83 e #84; eventos reais da Preview já confirmaram `appsScriptCalls`.
- O polling adaptativo do catálogo público foi integrado à `dev` pela PR #88 (commit `7e2370e4cc0754af1220dd3b99efb26fbb99a0b8`): TTL/intervalo de 15 segundos, timer único compartilhado enquanto houver assinantes, suspensão em aba oculta, revalidação ao recuperar foco/visibilidade, proteção single-flight e retry de 30 segundos. A suíte de store cobre intervalo, deduplicação, aba oculta, retorno e limpeza do timer. A integração passou pela CI e possui Preview `READY`; homologação manual de consistência em uso contínuo permanece como verificação do responsável.
- O índice de imagens por execução foi integrado pela PR #85. A amostra observada reduziu `public.services` de 28 para 18 leituras e `service.listMine` de 22 para 18.
- A primeira redução de contenção em `session.me`, `service.listMine`, `profile.publicSettings.get` e a reserva de nonce foi publicada no Web App Apps Script existente. Na amostra real de 11/12/2026, os holds observados foram 943 ms, 1.928 ms e 1.512 ms, respectivamente; a espera de nonce ainda chegou a 4.797 ms em uma chamada.
- A revisão anterior manteve as validações e gravações críticas de `session.create` sob lock e transferiu a hidratação de cidade/foto para depois da liberação. Em uma medição real isolada, o hold caiu de 6.204 ms para 5.732 ms (-7,6%), enquanto o tempo total de `session.create` subiu para 9.140 ms.
- A instrumentação granular de `session.create` está integrada em `dev`; os logs reais de login já mostraram sete tempos de etapa.
- A hidratação direcionada de `service.setStatus` está validada na CI, Preview e em logs reais: duas mutações HTTP 200 reduziram as linhas completas lidas de uma média anterior de aproximadamente 5.719 para 124; o tempo médio do Apps Script caiu de 10.556 ms para 9.130 ms. Amostra pequena, sem valor de SLA.
- A edição unitária `service.update` foi otimizada na `dev` para eliminar leituras completas repetidas e hidratar a resposta após o lock. A validação da nova implementação depende da CI/Preview e da sincronização/publicação manual do novo `Code.gs`.
- O lock global ainda permanece. Essas mudanças reduzem a retenção em caminhos específicos; não afirmam eliminar contenção nem resolver, por si sós, timeouts upstream observados.
- Nenhuma aba `CACHE` foi criada; sessão, autorização, status e nonce continuam usando a fonte persistente, sem dependência de cache volátil.

A branch `main`/Production permanece fora do escopo. A validação funcional e a nova medição devem ocorrer na Preview da `dev`.
