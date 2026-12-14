# Arquitetura da integração Vercel Functions + Google Apps Script — Conecta Local

> **Versão:** 0.5  
> **Data da atualização:** 2026-12-14  
> **Snapshot de referência — 14/12/2026:** a branch `dev` contém o catálogo público, preços, perfil público individual, configuração de exibição do perfil, avatar nos cartões, diretório/recomendações de profissionais e atualização adaptativa do catálogo (PR #88). As rotas públicas incluem `/`, `/servicos`, `/categorias`, `/servicos/:serviceId`, `/profissionais` e `/profissionais/:professionalId`. A operação `public.services` fornece até 100 serviços para o catálogo e o diretório; `public.professional` pagina serviços do perfil individual em lotes de até 12. O backend continua usando Vercel Functions como gateway, Apps Script como autoridade de negócio, Google Sheets com dez abas operacionais e Google Drive para imagens. O catálogo nacional de municípios e a consulta de CEP permanecem integrados. `main`/Production possui um gate opt-in; a decisão vigente é conectá-la ao mesmo projeto Apps Script, à mesma planilha, à mesma pasta do Drive e à mesma chave HMAC de `dev`, mantendo os dados compartilhados. A ativação depende das variáveis Production corretas na Vercel. A POC-04 permanece independente e desabilitada; a integração não equivale a auditoria independente, certificação ou aprovação para produção.
> **Escopo:** integração React/Vite, Google Apps Script, Google Sheets e Google Drive para a demonstração acadêmica.  
> **Premissa:** manter Apps Script como autoridade de domínio e sessão; Vercel Functions atua apenas como gateway HTTP. Os fluxos principais de autenticação e sessão já estão integrados e foram validados no Preview com dados fictícios; mudanças futuras exigem testes proporcionais e revisão dos limites de segurança.

## 1. Objetivo e estado real

### Protótipo funcional integrado — branch `dev`

O protótipo acadêmico está integrado à branch `dev` e utiliza dados fictícios no Preview:

- `api/app.js` expõe a Function `POST /api/app`.
- `server/app-gateway.js` aplica controles de origem, contrato JSON, Argon2id no runtime Node, comparação com `timingSafeEqual`, cookie de sessão HttpOnly, CSRF e assinatura HMAC server-to-server.
- `apps-script/conecta-local/Code.gs` recebe ações assinadas, valida nonce/timestamp, aplica regras de negócio e coordena Google Sheets e Google Drive.
- O cliente React comunica-se pelas Functions same-origin. O navegador não recebe segredos HMAC nem tokens OAuth do Google.
- O fluxo principal inclui cadastro e confirmação demonstrativa, login, sessão, logout, autorização por papel e propriedade, edição de perfil, foto de perfil, alteração demonstrativa de e-mail, operações dos serviços e cobertura por cidades.
- A camada de imagens inclui upload retomável, gerenciamento de até cinco imagens por serviço, fluxo de foto de perfil e entrega pública pelo gateway same-origin `/api/public-images`. A elegibilidade é revalidada no Apps Script; OAuth permanece no servidor.
- O catálogo público inclui homepage, `/servicos`, `/categorias`, `/servicos/:serviceId`, `/profissionais` e `/profissionais/:professionalId`, com pesquisa lexical, filtros, detalhes, galeria, FAQ, diretório e perfis públicos.
- A busca textual é executada no frontend sobre a resposta `public.services` (até 100 registros), com pontuação por campo, sinônimos, prefixos e tolerância limitada a erros. O diretório geral deduplica perfis identificados nessa amostra; não é uma consulta ilimitada à aba `PROFISSIONAIS`. O perfil individual usa `public.professional` e pagina os serviços em lotes de até 12. Não há busca semântica ou serviço externo.
- A PR #69 integrou rolagem suave entre rotas com Lenis. PRs #62–#64 integraram skeletons e cache em memória compartilhado do catálogo.
- A alteração de e-mail utiliza reautenticação, código demonstrativo, unicidade, expiração, limite de tentativas e revogação das sessões antigas. **Não há envio real de e-mail.**
- A POC-04 é um experimento de sessão sintética independente, integrado ao repositório, mas permanece desabilitado e não faz parte do login principal.

**Estado de integração verificado em 14/12/2026:** a branch `dev` está no HEAD `ceab0420e9d2d6e46135962226bf94b33040c8eb` (último commit de código `03acb17`). O Preview Vercel `dpl_8HVFKuyWQ8zFD43qFDUjRktmyEd2` está `READY`: https://home-service-64091fhrv-kleber-goncalves-s-projects.vercel.app/. GitHub Actions `Validate Home Service #1782` e `AI Context — Synchronize #1152` passaram no commit de código; o status Vercel do HEAD também é `success`. A `main` permanece no commit `49354a46863d5a5eb36ce32e450b975d4087fe3b`, sem backend de negócio habilitado.

**Persistência operacional:** dez abas são utilizadas pelo backend: `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CATEGORIAS`, `CIDADES`, `SERVICOS`, `SERVICO_CIDADES`, `IMAGENS` e `AUDITORIA`. A modelagem estrutural prevê 12 abas; `CONTROLE_AUTENTICACAO` e `DENUNCIAS` ainda não têm fluxos operacionais integrados.

**Preço — integrado e validado na `dev` pela PR #72 (04/12/2026):** `appNormalizeServicePrice_` valida as cinco modalidades e recebe centavos inteiros; converte para decimal apenas ao gravar nas colunas existentes `modalidade_preco` e `valor_preco`. `appGetServicesForUser_` e `appGetPublicServices_` retornam `priceMode`/`priceCents`; o contrato público não expõe a coluna decimal diretamente. `service.update` preserva preço existente quando uma chamada antiga omite os campos. O responsável sincronizou/publicou o `Code.gs` na implantação Web App existente e confirmou os testes práticos de preço no Preview de `dev`.

**Validações registradas:** o responsável confirmou testes manuais de fluxos principais, cobertura por cidades, ciclo de vida dos serviços, upload/entrega de imagens, foto de perfil e alteração de e-mail no Preview em datas descritas em `docs/AI_CONTEXT.md` e nos planos específicos. PR #70 teve GitHub Actions PASS e Preview READY; isso não substitui validação manual adicional de todos os resultados. Essas evidências são específicas aos cenários executados; não comprovam auditoria independente, teste de carga ou aprovação para produção.

**Próxima frente em revisão:** a PR [#87 — arrastar imagens no painel](https://github.com/kleber-goncalves/home-service/pull/87) continua aberta e não integra a `dev`; o seletor atual permanece baseado no input de arquivos. A PR informa CI e Preview concluídos, mas a validação visual manual de arraste/soltura ainda está pendente. Manter o redesign/consolidação visual em paralelo, sem alterar a arquitetura de backend. Ver [Plano de redesign visual e de experiência da interface](./PLANO_REDESIGN_INTERFACE.md).

O projeto continua sendo uma demonstração acadêmica com dados sintéticos. Não inserir credenciais, cadastros ou dados pessoais reais.


## 2. Decisões arquiteturais aprovadas

1. O frontend permanece em React/Vite.
2. Google Apps Script continua sendo o único backend de negócio do MVP: é a autoridade para autenticação, autorização, regras, transições de estado, integridade e operações de dados.
3. Vercel Functions será utilizada como **gateway HTTP server-side** entre o navegador e o Web App do Apps Script.
4. A Function é um componente técnico de borda/transporte, não uma segunda camada de domínio. Ela não será responsável por regras de negócio, não acessará Sheets/Drive diretamente e não será fonte de verdade para usuários, sessões, papéis ou permissões.
5. Google Sheets armazena operacionalmente os dados em dez abas; a modelagem estrutural prevê 12. `CONTROLE_AUTENTICACAO` e `DENUNCIAS` ainda não têm fluxos operacionais. O Google Drive armazena imagens de serviços e fotos de perfil; uploads e entrega estão integrados ao Preview por rotas Vercel e autorização no Apps Script.
6. O navegador chamará somente rotas de mesma origem da aplicação, como `POST /api/app`, `POST /api/images` e `GET /api/public-images`. Não chamará o Web App Apps Script diretamente.
7. A Vercel Function chamará o Apps Script server-to-server, acompanhará os redirecionamentos do Content Service e converterá a resposta lógica em JSON/HTTP para o frontend.
8. Toda regra crítica e toda autorização continuarão sendo verificadas no Apps Script. A Function não poderá ser a única barreira contra chamadas diretas ao Web App.
9. URLs e segredos da integração serão configurados como variáveis server-side da Vercel e propriedades privadas do Apps Script. Nunca usar prefixo VITE_ para segredos.
10. Não adicionar Firebase, Supabase, Express, banco adicional ou provedor de autenticação sem reabrir formalmente a decisão.
11. A demonstração não será apresentada como serviço pronto para produção ou escala comercial.

**Precisão importante:** tecnicamente haverá código server-side na Vercel, mas restrito a gateway HTTP. O backend que detém as regras de domínio e os dados continua sendo o Apps Script.

## 3. Visão geral da arquitetura

Navegador do visitante/profissional  
↓ mesma origem: POST /api/app, POST /api/images ou GET /api/public-images  
Frontend React + Vite — hospedagem Vercel  
↓  
Vercel Functions — gateway HTTP server-side  
- valida método, formato, tamanho e contrato de entrada;
- aplica controles de borda e timeout;
- autentica a chamada servidor-servidor;
- encaminha a ação e o payload;
- acompanha o redirecionamento do Apps Script;
- normaliza a resposta para JSON/HTTP.
↓ POST server-to-server, application/x-www-form-urlencoded  
Google Apps Script — backend de negócio  
- valida a assinatura do gateway;
- valida dados e regras de negócio;
- verifica sessão, papel, propriedade e autorização;
- coordena Sheets, Drive, LockService e auditoria.
↙　　　　　　　　　　　　↘  
Google Sheets　　　　　　　 Google Drive  
12 abas　　　　　　　　　　 arquivos de imagem  
↓  
Auditoria no Google Sheets

A comunicação browser → Vercel Function é de mesma origem; por isso o navegador não precisa fazer uma chamada cross-origin ao Apps Script. A comunicação Vercel Function → Apps Script ocorre entre servidores e precisa seguir os redirecionamentos documentados do Content Service.

O fluxo de confiança é: React envia uma ação permitida; a Function valida o envelope e encaminha a solicitação autenticada; Apps Script verifica a origem lógica da chamada, a sessão do usuário quando aplicável e todas as permissões; somente então acessa Sheets ou Drive. A Function não decide se um profissional pode editar determinado serviço.

## 4. Limite de confiança e implantação do Web App

### 4.1. Identidade de execução

O Apps Script Web App pode executar como o usuário que implantou o aplicativo (USER_DEPLOYING) ou como o usuário que está acessando (USER_ACCESSING). O manifesto também define quem pode acessar o Web App.

Para uma interface pública hospedada na Vercel, visitantes sem login Google precisam conseguir alcançar as rotas públicas. A configuração ANYONE_ANONYMOUS é uma candidata para essa necessidade; ANYONE exige que a pessoa esteja conectada a uma conta Google.

**Configuração usada na demonstração:** o Web App de negócio opera com a identidade do implantador e é acessado pela camada server-side da Vercel; a chamada é autenticada por HMAC e todas as operações protegidas validam sessão e autorização no Apps Script. A configuração permanece limitada à demonstração com dados fictícios e ao Preview; conferir o manifesto e as propriedades do projeto Apps Script antes de qualquer mudança de implantação.

Quando executa como quem publicou, o script atua com a autoridade dessa pessoa, independentemente de quem chamou o endpoint. Isso significa que um endpoint público pode acionar operações privilegiadas. A interface, a URL difícil de adivinhar e o login do frontend não protegem a planilha. Toda operação deve validar no servidor o tipo de ação, a sessão, o papel, a propriedade e o estado dos registros.

### 4.2. Isolamento obrigatório para testes

- Usar projeto Apps Script e recursos de teste separados dos recursos pessoais ou de qualquer operação real.
- Conectar somente a planilha sintética do Conecta Local.
- Usar uma pasta raiz de teste privada no Drive.
- Não conceder acesso de editor do projeto Apps Script a quem não deva poder alterar código executado com a identidade do implantador.
- A implantação anônima usada na POC é isolada, aceita somente ações sintéticas `poc.*` e exige HMAC válido para executar essas ações. Não adicionar operações privilegiadas nem dados reais nessa implantação; qualquer expansão de superfície exige nova revisão de segurança.
- Não transmitir ScriptApp.getOAuthToken() ou credenciais Google ao navegador.
- Manter configurações e segredos fora do bundle Vite e do repositório.

O modo de execução e o nível de acesso efetivamente utilizados deverão ser registrados na documentação de implantação depois do teste.


### 4.3. Autenticação da chamada Vercel → Apps Script

O Web App poderá precisar aceitar acesso anônimo para que visitantes sem conta Google alcancem as operações públicas. Se executar como o implantador, cada chamada usa a autoridade desse responsável. A URL do Web App não é segredo suficiente.

Portanto, a proposta exige autenticação própria da comunicação entre a Function e o Apps Script:

- A Function assina cada chamada no servidor com um segredo compartilhado, nunca enviado ao navegador.
- O Apps Script valida a assinatura antes de executar qualquer ação.
- A assinatura deverá vincular pelo menos o método lógico/ação, timestamp, requestId e conteúdo encaminhado.
- A POC-02 foi validada manualmente em 2026-11-11: chamada sem assinatura recusada, timestamp expirado recusado, chamada assinada aceita, repetição de nonce recusada, payload adulterado recusado e duas chamadas concorrentes idênticas resultando em uma aceitação e uma recusa por replay. O ensaio concorrente cobriu duas chamadas, não carga ou escala.
- Um segredo fixo enviado como parâmetro sem assinatura, timestamp ou controle de replay não será considerado solução final.
- A chave fica em variável de ambiente server-side da Vercel e em Script Properties do projeto Apps Script. Não deve aparecer no repositório, no frontend, em logs ou em respostas.

A POC-02 implementa HMAC-SHA-256 com mensagem canônica versionada, timestamp em milissegundos, nonce aleatório de 256 bits, hash SHA-256 do payload e segredo compartilhado de 32 bytes. O contrato, os limites e os resultados manuais estão em `docs/POC_02_ASSINATURA_GATEWAY.md`. O PR #11 foi integrado à `dev` em 2026-11-11 e os testes manuais foram aprovados. A assinatura autentica a comunicação entre servidores, não os usuários finais, e não substitui autorização. A integração continua restrita a ações sintéticas `poc.*` e não está aprovada para produção.

### 4.4. Sessão do usuário e cookie do navegador

A Vercel Function pode emitir uma resposta HTTP própria para o navegador, separada do TextOutput produzido pelo Apps Script. Isso permite testar um cookie de sessão HttpOnly no domínio da aplicação Vercel sem exigir que o Apps Script configure Set-Cookie.

**Implementação atual — sessão principal do protótipo:** o PR #15 integrou o fluxo de sessão por cookie HttpOnly emitido pela Vercel, com validação server-side/Apps Script, CSRF, Origin, revogação e persistência em Sheets. O Apps Script permanece autoridade para sessão, estado da conta e autorização.

1. O login chega à rota da Vercel.
2. A Function valida a entrada, deriva o verificador Argon2id e encaminha somente os dados necessários ao Apps Script por chamada server-to-server autenticada.
3. O Apps Script valida a assinatura, os dados e as regras de negócio, cria/registra a sessão e confirma o resultado.
4. A Function define o cookie `__Host-conecta_local_session` com `HttpOnly; Secure; SameSite=Strict; Path=/`, sem `Domain`.
5. Nas próximas requisições, o navegador envia o cookie à mesma origem; a Function encaminha a operação ao Apps Script.
6. O Apps Script consulta `SESSOES`, valida o hash do token, expiração, revogação, estado da conta e permissões.

O responsável confirmou a revalidação do fluxo principal no Preview atualizado de `dev` em 20/11/2026. A POC-04 é um experimento separado de sessão sintética; foi mesclada em `dev`, mas continua desabilitada e não faz parte desta autenticação.
## 5. Comunicação React/Vite ↔ Vercel Function ↔ Apps Script

> **Nota de histórico:** as subseções 5.6–5.8 descrevem o desenho das POCs iniciais e podem citar a rota candidata `/api/backend`. Elas são referência histórica do transporte; a aplicação integrada atual usa `POST /api/app` para operações de negócio e rotas separadas para upload/entrega de imagens, conforme a seção 1. Não implementar novas chamadas usando a rota antiga sem verificar o código atual.

### 5.1. Navegador → Vercel Function

O React deverá utilizar uma rota relativa de mesma origem, inicialmente uma entrada como POST /api/backend.

O contrato público da rota deverá:

- aceitar somente métodos explicitamente previstos;
- limitar o tamanho do corpo antes de processar JSON;
- validar estrutura, tipos e formato dos campos;
- aceitar somente ações registradas em uma allowlist;
- nunca permitir que o cliente escolha nome de aba, intervalo A1, função interna ou operação arbitrária;
- usar Zod ou validação equivalente na Function para rejeitar envelopes inválidos;
- devolver JSON com cabeçalhos de não cache e mensagens seguras;
- aplicar timeout e tratamento de falhas;
- não expor URL do Web App, segredo compartilhado, credenciais Google ou detalhes internos.

A validação feita na Vercel é uma primeira barreira e melhora a experiência, mas não substitui a validação de negócio no Apps Script.

Como navegador e API estarão na mesma origem de cada implantação Vercel, o frontend não precisará de CORS para chamar /api/backend. A origem do Preview será a própria origem do Preview. Isso não protege o endpoint contra clientes HTTP externos: Origin ausente ou falsificado não é autenticação.

### 5.2. Vercel Function → Google Apps Script

A Function faz uma chamada server-to-server ao URL armazenado em variável de ambiente, usando POST.

Formato inicial recomendado para a POC:

- Content-Type: application/x-www-form-urlencoded;charset=UTF-8.
- Parâmetros da chamada autenticada: `signatureVersion`, `timestamp`, `nonce`, `signature`, `action`, `requestId` e `payload`.
- payload: JSON serializado com os campos da operação.
- redirect: follow, pois o Content Service redireciona a resposta.
- AbortController: interromper a chamada antes de exceder o limite de execução definido para a Function.
- Resposta: ler o conteúdo, validar o envelope lógico e converter a falha/sucesso para a resposta HTTP da rota Vercel.

A canonicalização, o HMAC e a proteção contra replay estão especificados em `docs/POC_02_ASSINATURA_GATEWAY.md`. Não enviar segredos de sessão, senha ou a chave compartilhada em query string.

### 5.3. Content Service, redirecionamento e CORS

O Content Service redireciona a resposta para uma URL temporária em script.googleusercontent.com. O cliente server-side deve acompanhar o redirecionamento. A Vercel Function será esse cliente; o navegador não acessará o Apps Script diretamente.

A classe TextOutput documenta métodos para conteúdo e MIME type, mas não um método para configurar cabeçalhos HTTP arbitrários, como Set-Cookie ou Access-Control-Allow-Origin. Assim:

- Apps Script não será responsável por configurar cookies do navegador.
- A Function devolverá sua própria resposta JSON ao React.
- A Function poderá emitir Set-Cookie quando a estratégia de sessão for aprovada.
- A Function mapeará códigos lógicos de erro recebidos do Apps Script para status HTTP adequados.
- O comportamento de redirects, resposta vazia, HTML inesperado, JSON inválido e timeout será coberto pela POC.

O fato de a Function seguir redirecionamentos não elimina a necessidade de validar o envelope recebido. Não tratar qualquer HTTP 200 do Apps Script como sucesso de negócio.

### 5.4. Contrato lógico de mensagem

Formato ilustrativo de requisição do navegador para a Vercel:

    {
      "action": "catalog.search",
      "requestId": "identificador-da-requisicao",
      "payload": {
        "term": "eletricista",
        "cityId": "uuid-da-cidade"
      }
    }

Envelope de resposta da Function para o navegador:

    {
      "ok": true,
      "requestId": "identificador-da-requisicao",
      "data": {},
      "error": null
    }

Em falhas:

    {
      "ok": false,
      "requestId": "identificador-da-requisicao",
      "data": null,
      "error": {
        "code": "VALIDATION_ERROR",
        "message": "Confira os dados enviados."
      }
    }

Os exemplos são contratos lógicos, não código implementado. A Function converterá erros de validação, autenticação, autorização, conflito, limite, falha upstream e timeout em status HTTP coerentes. O Apps Script continuará retornando um envelope lógico no corpo, pois TextOutput não oferece configuração documentada de status HTTP arbitrário.

Nunca retornar stack trace, dados privados, hash de senha, salt, código, token, assinatura ou chave.

### 5.5. Proteções e limitações do gateway

A Function poderá aplicar:

- allowlist de métodos e ações;
- limite de bytes e validação de estrutura;
- verificação de Origin para reduzir chamadas cross-origin de navegador;
- rate limit de melhor esforço na borda;
- timeout, requestId e logs sanitizados;
- normalização de respostas do Apps Script.

Limitações e regras:

- Origin não autentica chamadas server-to-server nem clientes HTTP arbitrários.
- Rate limit em memória (Map) é best-effort em ambiente serverless; instâncias podem escalar, reiniciar ou não compartilhar estado.
- Não usar Map da Function como controle definitivo de tentativas de login, consumo de códigos ou bloqueio de conta.
- Os controles de autenticação, autorização e abuso que afetam a integridade da conta devem ser aplicados no Apps Script e testados sob concorrência.
- A chamada direta ao Web App deverá falhar sem a assinatura válida do gateway; a Function não pode ser a única barreira.

### 5.6. Organização inicial da Function no repositório

A POC deverá avaliar uma Function mínima na raiz do repositório, no diretório api/, com uma rota inicial como /api/backend.

A documentação atual da Vercel descreve arquivos nesse diretório como Vercel Functions executadas no runtime Node.js. O projeto já utiliza JavaScript ES Modules (type: module), mas ainda não possui api/ nem vercel.json. A convenção de exportação e a descoberta da Function no projeto Vite atual deverão ser comprovadas com um Preview antes de qualquer implementação funcional.

Diretrizes para o primeiro protótipo:

- uma única Function de entrada, com POST e allowlist explícita de ações;
- sem Express, Next.js, banco, fila ou dependência externa;
- sem leitura/escrita direta em Google Sheets ou Drive;
- configuração e segredo somente em variáveis server-side;
- resposta JSON padronizada;
- timeout e limite de corpo;
- código pequeno e separado de componentes React.

A execução local com Vite não deve ser confundida com a execução de Vercel Functions. A POC precisa documentar como testar a Function localmente ou em Preview usando a ferramenta oficial da Vercel, sem presumir que npm run dev sozinho execute a pasta api/.

### 5.7. POC-01 — transporte básico

A POC-01 foi integrada à branch `dev` pelo PR #10 e teve os cinco cenários reais confirmados manualmente em Preview em 2026-11-11. Ela comprovou o transporte React → Vercel Function → Apps Script, o redirecionamento do Content Service, o eco e o mapeamento de erros.

- `api/backend.js` recebe POST same-origin, valida método, Content-Type, tamanho, JSON, requestId, payload e allowlist.
- `src/services/poc-01-api.js` chama somente `/api/backend`; `src/pages/Poc01Page.jsx` mantém os cenários temporários em `?poc=01`.
- `apps-script/poc-01/Code.gs` registra a versão original, sem autenticação HMAC, e deve ser tratado como código histórico da POC-01.
- `tests/poc01/backend.test.js` complementa a validação manual usando respostas upstream simuladas.

A POC-01, isoladamente, não protegia o Web App contra chamadas diretas. A versão de teste sem assinatura não deve executar ações privilegiadas, acessar Sheets/Drive, e-mail ou dados reais. Se uma implantação antiga dessa versão ainda estiver ativa, atualize-a para o código protegido da POC-02 ou desative-a.

### 5.8. POC-02 — assinatura HMAC e proteção contra replay

A implementação está na branch `feat/poc-02-hmac-replay` e ainda não foi integrada à `dev`.

- `api/backend.js` gera timestamp, nonce aleatório de 32 bytes, hash SHA-256 do payload e HMAC-SHA-256 usando `APPS_SCRIPT_HMAC_SECRET` no servidor da Vercel.
- A mensagem canônica usa domínio `CONECTA_LOCAL_GATEWAY`, versão `v1`, método lógico POST, timestamp, nonce, ação, requestId e hash do payload, separados por newline UTF-8.
- `apps-script/poc-02/Code.gs` valida os campos e a janela temporal de cinco minutos, recalcula hash/HMAC e reserva o nonce em Script Properties sob `LockService.getScriptLock()` antes de executar a ação.
- O registro de nonce tem retenção de 10 minutos e 30 segundos e limite explícito de 2.500 itens ativos. Falha de lock, armazenamento ou capacidade recusa a chamada (fail closed).
- `APPS_SCRIPT_HMAC_SECRET` é configurada somente no ambiente Preview; `POC02_HMAC_SECRET` é configurada em Script Properties. Os valores devem ser idênticos, gerados fora do repositório e nunca enviados pelo chat.
- `tests/poc02/` executa testes Node contra o gateway e um harness local da lógica Apps Script. Isso não substitui a validação de rede real no Google.
- `scripts/poc02-replay-check.mjs` executa os testes manuais diretos de assinatura ausente, timestamp expirado, chamada assinada, repetição do mesmo nonce e payload adulterado sem imprimir o segredo.

A implementação continua limitada a ações sintéticas e não está aprovada para produção. A aceitação exige configurar os dois segredos, atualizar/reimplantar o Web App protegido e validar um Preview real.
## 6. Organização proposta do projeto Apps Script

O código deverá ficar versionado no repositório, separado do frontend, em uma pasta futura apps-script/. A ferramenta e o fluxo de publicação (editor Apps Script ou clasp) serão definidos antes da primeira implementação e documentados; credenciais de desenvolvedor e tokens de publicação nunca serão commitados.

Divisão inicial sugerida, sem abstrações desnecessárias:

| Arquivo futuro | Responsabilidade |
|---|---|
| Entrypoints.gs | doGet e doPost; sem regras de negócio complexas |
| ApiRouter.gs | interpretar a ação permitida e encaminhar ao serviço correto |
| Config.gs | ler configuração privada e validar dependências |
| Response.gs | padronizar envelopes e erros seguros |
| Validation.gs | validar e normalizar entradas no backend |
| SheetsRepository.gs | leitura/gravação controlada nas abas |
| DriveRepository.gs | upload e gerenciamento de arquivos |
| AuthService.gs | cadastro, login, códigos e sessões; fluxo principal implementado em `apps-script/conecta-local/Code.gs` |
| Authorization.gs | papel, propriedade, sessão e permissões |
| AuditService.gs | registrar eventos e resultados sem segredos |

Os arquivos .gs compartilham o contexto global do projeto. Nomes de funções e constantes deverão ser claros e consistentes. Não introduzir classes, camadas ou bibliotecas somente por padrão arquitetural.

## 7. Responsabilidades dos componentes

### 7.1. Frontend React/Vite

- Exibir telas, formulários, feedback e navegação.
- Fazer validação de experiência do usuário, sem substituir validação no servidor.
- Enviar somente campos necessários para a ação, por rota de mesma origem da Vercel.
- Nunca armazenar chaves Google, segredos HMAC, hashes de senha, salts ou credenciais.
- Não confiar em role, userId, ownerId, preço, status ou autorização recebidos do cliente.
- Não considerar a sessão válida apenas porque existe estado local no React.
- Não afirmar sucesso antes da confirmação da Function.

### 7.2. Vercel Function — gateway HTTP

- Receber chamadas HTTP do frontend pela mesma origem.
- Validar método, tamanho, estrutura e allowlist de ações.
- Executar validações iniciais de payload e controles de borda.
- Assinar requisições servidor-servidor com o mecanismo aprovado.
- Encaminhar somente os campos necessários ao Apps Script.
- Acompanhar redirecionamentos, impor timeout e validar resposta.
- Normalizar respostas e códigos de erro para JSON/HTTP.
- Emitir e limpar cookie do navegador caso a estratégia de sessão seja aprovada.
- Não implementar regras de negócio, consultas diretas ao Sheets/Drive, decisão de papel ou autorização final.
- Não guardar usuários, senhas, sessões ou dados de domínio em memória ou armazenamento próprio.

**A Function não é a autoridade final:** payloads manipulados ou chamadas diretas ao Apps Script devem ser recusados pelo backend de negócio.

### 7.3. Google Apps Script

- Receber requisições da Function e validar a assinatura servidor-servidor.
- Controlar a lista de ações permitidas.
- Verificar autenticação e autorização em todas as rotas protegidas.
- Aplicar regras, integridade, transições de estado e limites.
- Coordenar Sheets, Drive, lock e auditoria.
- Sanitizar mensagens e logs.
- Tratar falhas parciais e confirmar operação somente quando concluída.

### 7.4. Google Sheets

- Continuar como armazenamento simplificado da demonstração.
- Conservar as 12 abas e os 102 cabeçalhos aprovados.
- Usar UUID como identificador; número da linha não é chave de negócio.
- Ler apenas intervalos necessários, evitando transferir a planilha inteira em toda requisição.
- Transformar linhas em objetos por cabeçalho, sem depender da ordem de inserção dos registros.
- Não retornar abas internas ou campos privados em consultas públicas.
- Usar RAW nas gravações pela Sheets API para evitar que conteúdo textual seja interpretado como fórmula.
- Não permitir escrita pelo frontend nem distribuir credenciais de edição.

### 7.5. Google Drive

- Manter a pasta raiz privada.
- Guardar metadados e relacionamentos na aba IMAGENS.
- Validar no backend limite de 5.000.000 bytes, tipo permitido e conteúdo efetivo do arquivo; não confiar só na extensão ou no MIME informado pelo navegador.
- Respeitar o limite de uma imagem ativa por perfil e cinco por serviço.
- Aplicar permissão pública por link somente quando a imagem for elegível e a conta/serviço permitirem exposição.
- Restringir o arquivo quando deixar de ser elegível, confirmar a mudança e registrar falhas.
- Considerar que revogar acesso não apaga cópias previamente baixadas ou capturadas.

## 8. Configuração e segredos

A proposta é utilizar PropertiesService.getScriptProperties() para configurações comuns do Apps Script, como:

- SPREADSHEET_ID;
- DRIVE_ROOT_FOLDER_ID;
- segredo HMAC necessário à verificação das chamadas assinadas pela Vercel;
- segredos HMAC necessários às operações de códigos e identificadores;
- versão/configuração do ambiente, se necessário.

Na Vercel, variáveis server-side candidatas:

- APPS_SCRIPT_WEB_APP_URL;
- APPS_SCRIPT_GATEWAY_SECRET;
- configurações de ambiente estritamente necessárias.

As variáveis Vercel deverão ser configuradas por ambiente (Development, Preview e Production) conforme a necessidade. Não utilizar prefixo VITE_ em qualquer segredo. Não incluir valores no repositório ou em logs.

Regras:

- Nunca colocar esses valores no React, em variáveis VITE_*, no GitHub ou em logs.
- Não confundir Script Properties com cofre de segredos dedicado.
- Pessoas com acesso de edição ao projeto Apps Script são privilegiadas: podem alterar código e afetar operações executadas com a identidade do implantador. Controlar rigorosamente esses acessos.
- Não armazenar senhas de usuários em Properties Service; os registros de conta pertencem à aba USUARIOS.
- Não usar Properties Service como banco de registros ou cache de sessões.
- Não guardar chaves privadas ou tokens em arquivos do projeto.

A configuração real será inserida manualmente no projeto de teste durante a implantação. Valores não serão copiados para a documentação.

## 9. Consistência, concorrência e auditoria

### 9.1. LockService

Operações críticas de leitura → validação → gravação devem obter LockService.getScriptLock() antes da seção protegida e liberar o lock em finally.

O lock:

- serializa trechos concorrentes executados pelo mesmo projeto Apps Script;
- não substitui validações nem atomicidade de gravação;
- não bloqueia edições manuais feitas diretamente por editores na planilha;
- não coordena automaticamente outro projeto Apps Script que acesse a mesma planilha.

A duração do trecho protegido deve ser curta. Não manter lock durante upload de arquivo ou outras operações demoradas do Drive sem justificativa. Testar timeout e resposta de concorrência.

### 9.2. Gravação de dados e auditoria

Para alterações de negócio que exigem evento de auditoria, a atualização de dados e a inclusão do evento deverão ser enviadas em uma única chamada spreadsheets.batchUpdate da Google Sheets API para o mesmo arquivo, mantendo a atomicidade do lote.

Isso exige habilitar e testar o serviço avançado da Google Sheets API no projeto Apps Script. Não substituir o lote por duas chamadas independentes de escrita e afirmar que são atômicas. SpreadsheetApp.flush() e LockService não transformam múltiplas gravações separadas em uma transação.

A aba AUDITORIA será append-only pela aplicação. Isso não a torna inviolável contra editores que tenham acesso direto ao arquivo.

### 9.3. Operações no Drive

Sheets e Drive não compartilham transação distribuída. Uma operação que atualize dados e permissões de arquivos terá etapas separadas:

1. validar a ação e o estado;
2. executar a alteração de dados e auditoria aplicável no Sheets;
3. solicitar a alteração de permissão no Drive;
4. consultar/confirmar a permissão efetiva;
5. registrar falha e reconciliar o estado quando necessário.

Não apresentar sucesso integral quando a atualização de permissões falhar. Os procedimentos devem ser idempotentes e testados com falhas parciais.

## 10. Autenticação e segurança — implementação e limites atuais

### 10.1. Senhas

A aba `USUARIOS` já prevê `senha_hash`, `senha_salt` e `senha_algoritmo`, mas o formato candidato da POC-03 ainda não foi aprovado para autenticação.

**Resultado da POC-03 — pesquisa experimental incorporada à dev pelo PR #12:**
- **PBKDF2-HMAC-SHA-256 sobre `Utilities.computeHmacSha256Signature`: reprovado** neste runtime. O vetor de 80.000 iterações/64 bytes levou 84.443 ms; o benchmark de 600.000 iterações foi interrompido preventivamente após 149.247 iterações/180.229 ms, com projeções que poderiam exceder a quota de seis minutos.
- **Argon2id via `hash-wasm@4.13.0`: candidato funcional, não aprovado.** Dois vetores independentes passaram em cinco baterias manuais. No perfil `m=19456 KiB,t=2,p=1`, os tempos foram 142, 130, 86, 280 e 61 ms (mediana 130 ms). Isso não é teste de carga, SLA, medição de pico de memória nem comprovação de capacidade de produção.
- **Salt:** 256 UUIDv4 foram validados no Apps Script real, sem colisões observadas na amostra. Isso não constitui prova estatística da fonte CSPRNG nem unicidade global; o formato continua candidato.
- **Política de entrada:** 14/14 testes manuais passaram para 15–128 code points Unicode, NFC, até 512 bytes UTF-8, preservação de espaços/case e rejeição de controles/malformed UTF-16.
- **Blocklist:** 10/10 cenários simulados passaram e a consulta HTTPS real ao Pwned Passwords foi validada uma vez com o vetor público fixo `password`, enviando somente o prefixo de cinco caracteres SHA-1 e usando `Add-Padding: true`. A lista local é didática, não abrangente, e o avaliador não está integrado ao cadastro/login.
- **Throttling:** testes lógicos e ensaios sintéticos de concorrência foram concluídos em Script Properties/ScriptLock e numa planilha temporária isolada. As estruturas temporárias foram limpas. Isso não é rate limiter operacional do endpoint; lockout por conta ainda traz risco de DoS e exige mitigação.

**Decisão histórica da POC-03C — 13/11/2026:** naquele estágio, o comparador XOR do Apps Script não foi aprovado por ausência de garantia formal de tempo constante, e o helper Node ainda não estava integrado. Essa decisão descrevia o estado da investigação isolada; não deve ser lida como o estado atual do protótipo principal.

**Estado posterior do protótipo:** o gateway do projeto integrou Argon2id via `hash-wasm@4.13.0` e comparação Node com `node:crypto.timingSafeEqual`, conforme registrado em `docs/AI_CONTEXT.md` e `docs/POC_03_ARMAZENAMENTO_SENHAS.md` seção 8.21. A integração é restrita ao protótipo acadêmico no Preview, com credenciais fictícias; não representa auditoria independente ou aprovação para Production. A blocklist didática/Pwned Passwords continua como pesquisa isolada, sem integração afirmada ao cadastro/login.
### 10.2. Sessões

A modelagem prevê persistir somente o hash do token na aba `SESSOES`, com 30 minutos de inatividade e duração absoluta de 8 horas. O token em claro não deve ser gravado na planilha nem em logs.

**Sessão do protótipo principal:** o PR #15 integrou à demonstração o fluxo de sessão por cookie HttpOnly emitido pela Vercel, validação server-side/Apps Script, CSRF, Origin, revogação e persistência em Sheets. Em 20/11/2026, o responsável confirmou que repetiu o percurso funcional no Preview atualizado de `dev` após as integrações posteriores. Essa sessão pertence ao protótipo principal e não depende da POC-04.

**POC-04 — sessão sintética independente:** foi integrada à branch `dev` pela PR #14 em 20/11/2026, sem conexão com `AuthDemoPage.jsx` ou com o fluxo principal. Os ensaios sintéticos confirmaram cookie (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, sem `Domain`), CSRF, rejeição de Origin ausente/externa e Fetch Metadata cross-site, expiração por timestamps controlados, replay, concorrência, logout e revogação. A planilha temporária, nonces, segredo `POC04_HMAC_SECRET` e quatro variáveis Vercel exclusivas foram limpos. A rota permanece desabilitada. Os dois pontos de hardening registrados no documento específico impedem qualquer reativação.

A cópia atualizada de `Code.gs` apresentada pelo responsável não contém as cinco funções auxiliares de ensaio; a conferência não substitui a responsabilidade do editor em manter a versão salva. A revisão estática final registrou dois bloqueios para reativação: os limites de corpo/resposta são verificados após leitura integral e não existe rate limiting/limite de emissão. Falhas reais de armazenamento, timeout/upstream e testes de carga não foram executados. Esses itens não foram corrigidos nesta etapa; a rota deve permanecer desabilitada. Evidências e limites em [`docs/POC_04_SESSOES.md`](./POC_04_SESSOES.md).

A limitação de TextOutput continua relevante para respostas diretas do Apps Script; o cookie é emitido pela Function, não pelo Apps Script.

Para token realmente aleatório e de alta entropia, o hash de validação armazenado no Sheets pode ser rápido; isso é diferente de hash de senha, que exige KDF lento.

### 10.3. Códigos e bloqueio de tentativas

- Códigos de verificação: seis dígitos, HMAC com segredo privado, validade de 10 minutos, até cinco tentativas, uso único e intervalo mínimo de 60 segundos.
- Senhas e códigos nunca entram em logs.
- O segredo HMAC não fica na planilha nem no frontend.
- Contadores e consumo de código são atualizados no backend sob controle de concorrência.
- Testar se a regra de cinco falhas em 15 minutos permite que terceiros bloqueiem contas de forma abusiva.
- Respostas de login e recuperação devem ser genéricas para evitar enumeração de e-mails.

### 10.4. Autorização

Em toda operação protegida:

1. obter a sessão pelo mecanismo que for aprovado;
2. localizar a conta no backend;
3. validar estado active e expiração/revogação da sessão;
4. obter papel do registro confiável, nunca do payload;
5. verificar propriedade do recurso ou permissão administrativa;
6. validar novamente os campos e as transições;
7. executar a operação e auditar o resultado.

**Implementação observada no protótipo atual:**
- `appRequireSession_` resolve a sessão pelo hash do token e retorna o registro de usuário confiável; operações de perfil/serviço não usam um `id_usuario` escolhido pelo navegador como identidade.
- `appRequireProfessionalSession_` exige que o papel armazenado no registro confiável da conta seja exatamente `professional`; papel enviado pelo navegador não é consultado. O gate é usado em atualização de perfil, listagem, criação e alteração de estado de serviços. Falha retorna `ROLE_FORBIDDEN` (HTTP 403 no gateway).
- Quando a operação solicita atualização de atividade, o gate profissional só grava `SESSOES.ultima_atividade_em` se já decorreram pelo menos 60 segundos desde a última gravação. A checagem do papel acontece antes dessa escrita; contas com outro papel são recusadas sem renovar a atividade. Os limites de 30 minutos de inatividade e 8 horas de expiração absoluta permanecem inalterados.
- `appUpdateProfile_` encontra o perfil por `state.user.id_usuario` e atualiza somente nome público, apresentação, cidade principal, WhatsApp e data de atualização.
- `appListMyServices_` obtém a lista através do perfil ligado ao usuário da sessão.
- `appCreateService_` deriva `id_profissional` do perfil ligado à sessão; não aceita o proprietário do payload como fonte de verdade.
- `appSetServiceStatus_` localiza o serviço pelo ID solicitado e compara seu `id_profissional` ao perfil obtido da sessão; divergência retorna `SERVICE_NOT_FOUND`. Somente serviços atualmente `published` ou `paused` podem alternar entre esses dois estados; `suspended` e `removed` não podem ser reativados pelo profissional. Após liberar o lock, a resposta é montada por `appGetServiceForProfessional_()`, que pesquisa somente o serviço, categoria, relações de cidades, cidades vinculadas e imagens ativas necessárias ao objeto unitário; não reconstrói a lista inteira nem altera `appGetServicesForUser_()`.
- `appUpdateService_` permite alterar nome, categoria e descrição de serviço próprio, preservando proprietário, estado, preço, datas de criação e primeira publicação. Não permite editar serviços `suspended` ou `removed`; uma categoria existente que tenha sido inativada pode ser mantida, mas não selecionada para outro serviço.
- `appRemoveService_` executa remoção lógica: muda o estado para `removed`, atualiza `atualizado_em`, mantém a linha original em `SERVICOS` e registra `service.remove` na auditoria. Serviços suspensos ou já removidos não podem ser removidos pelo profissional.
- No gateway, `profile.update`, `service.listMine`, `service.setStatus`, `service.update` e `service.remove` encaminham somente campos permitidos e o hash do token derivado do cookie. As novas ações permanecem protegidas por sessão e CSRF; `session.create` não faz parte da allowlist do navegador.

A suíte `tests/authorization/` executa o `Code.gs` real em um harness Node/VM com duas contas, dois perfis e dois serviços sintéticos. Além da autorização original, cobre edição própria, tentativa de edição/remoção cruzada, remoção lógica, bloqueio de estados `suspended`/`removed`, não reativação de serviço removido e sanitização dos novos payloads no gateway. O harness usa mocks de Sheets/LockService/Properties; não é uma validação da infraestrutura Google real. A validação manual das novas operações no Preview com Apps Script implantado continuará necessária após a integração.

**Limite de integridade conhecido:** atualização de serviço/perfil e inclusão do evento de auditoria ainda são escritas separadas no Apps Script. Portanto, os testes desta etapa comprovam que operações recusadas não alteram o recurso alheio nem geram evento de sucesso; não comprovam atomicidade diante de uma falha entre a escrita de negócio e a escrita de auditoria. Avaliar esse cenário na POC-05 somente se o esforço for proporcional ao objetivo acadêmico.

Testar também elevação de papel, alteração de proprietário e manipulação de status.

## 11. Catálogo inicial de operações da API

A lista abaixo é um agrupamento lógico, não um conjunto de endpoints já implementados.

| Grupo | Operações previstas | Camada de entrada | Autoridade final |
|---|---|---|---|
| Saúde | verificação mínima de disponibilidade | Vercel Function | Function e disponibilidade do Apps Script |
| Catálogo público | pesquisar, filtrar e consultar serviço/perfil elegível | Vercel Function | Apps Script |
| Conta | cadastro, confirmação, login, logout, recuperação e alteração de senha/e-mail | Vercel Function | Apps Script |
| Profissional | consultar/alterar próprio perfil e próprios serviços | Vercel Function | Apps Script |
| Imagens | upload, remoção e consulta de estado dos próprios arquivos | Vercel Function | Apps Script + Drive |
| Administração | gerir contas, categorias, cidades, serviços e denúncias; consultar auditoria | Vercel Function | Apps Script |

O gateway encaminha somente ações explicitamente permitidas. Não criar método genérico que receba nome de aba, intervalo A1 ou nome de função a executar diretamente do navegador. A autorização será refeita no Apps Script em toda operação protegida.

## 12. Erros, observabilidade e proteção de informações

- Cada requisição terá requestId não secreto para correlação entre React, Vercel Function e Apps Script.
- A instrumentação inicial foi integrada à `dev` pela PR #83 e registra eventos JSON `conecta_request_metrics` no gateway Vercel e no Apps Script.
- A Vercel mede duração total e chamadas upstream. O Apps Script calcula duração de execução/dispatch, espera/retenção dos locks, leituras/gravações do Sheets e permissões no Drive.
- A correlação Apps Script → Vercel está integrada à `dev` pela PR #84. O Apps Script transporta `internalMetrics` na resposta autenticada; o gateway valida uma allowlist, registra `appsScriptCalls` e remove o metadado antes da resposta ao navegador. Não há gravação adicional no Sheets nem dependência de um projeto GCP Standard.
- A hidratação unitária de `service.setStatus` usa `Range.createTextFinder()` para buscar chaves exatas nas colunas relevantes e recuperar as linhas completas encontradas. `sheetFindCalls`, `sheetFindDurationMs` e `sheetFindMatches` medem a pesquisa; `sheetRowsRead` conta somente as linhas completas recuperadas. Cinco tempos adicionais separam busca do serviço, categoria, relações, cidades e imagens. O texto de pesquisa e os valores encontrados não são registrados.
- A edição `service.update` prepara a alteração de cidades com buscas exatas em `SERVICO_CIDADES` e `CIDADES`, validando todos os IDs antes de alterar o serviço. Autorização, propriedade, validações, atualização do registro, reconciliação das relações e auditoria continuam sob o lock global. A resposta unitária é hidratada depois da liberação, sem reconstruir a lista inteira; o frontend consome esse objeto e só recorre a `service.listMine` se o contrato vier inválido. O timeout do gateway é tratado como resultado ambíguo, não como prova de rollback.
- A PR #85 integrou `appBuildImageIndexes_()`, que mantém índices de imagens somente em memória por execução e evita reler `IMAGENS` para cada serviço. Sheets permanece como fonte da verdade.
- Na otimização de concorrência, `session.me`, `service.listMine` e `profile.publicSettings.get` mantêm autenticação/atualização de atividade dentro do `ScriptLock`, mas fazem a hidratação somente de leitura após liberar o lock. As mutações continuam protegidas durante suas operações críticas.
- `appRequireSession_()` grava `ultima_atividade_em` no máximo a cada 60 segundos; os limites de 30 minutos de inatividade e 8 horas de expiração absoluta permanecem. O nonce continua em `ScriptProperties` com reserva atômica sob `ScriptLock`; um contador conservador e limpeza periódica evitam varrer todas as propriedades em cada requisição. Nenhum segredo, sessão ou nonce usa `CacheService`.
- **Atualização de `session.create` (11/12/2026, branch `dev`):** usuário e perfil são validados dentro do lock; a inclusão em `SESSOES`, atualização de `USUARIOS` e auditoria permanecem na mesma região crítica. Depois da liberação, `appBuildImageIndexes_()` lê `IMAGENS` uma vez para obter a foto do perfil e `appSafeUser_()` consulta `CIDADES` para compor a resposta. A mudança desloca somente leituras de apresentação, sem cache e sem mudar o contrato da sessão. O teste automatizado verifica a persistência da sessão, o último login, a auditoria, os campos de foto/cidade e quatro leituras fora do lock.
- **Instrumentação granular de `session.create` (11/12/2026):** sete tempos numéricos são medidos separadamente: busca de usuário, busca de perfil, inclusão da sessão, atualização do usuário, auditoria, construção do índice de imagens e montagem do usuário para a resposta. Os cinco primeiros ocorrem dentro da região crítica; os dois últimos, depois da liberação. O gateway aceita esses campos por allowlist numérica e os mantém apenas nos logs internos; `internalMetrics` continua sendo removido antes da resposta ao navegador. Nenhum dado de usuário, identificador, conteúdo de planilha ou segredo é incluído nos novos campos.
- **Otimização inicial de `service.setStatus` (11/12/2026, branch `dev`):** validação de sessão/papel, busca do perfil/serviço, sincronização de permissões no Drive, atualização do status e auditoria continuam dentro do `ScriptLock`. A leitura para montar o serviço retornado (`appGetServicesForUser_()`), incluindo categorias, cidades, relações de cidades, demais serviços e imagens, foi movida para depois da liberação. Isso reduz trabalho de leitura na região crítica sem alterar a ordem da transição nem o contrato da resposta. Sete métricas separam autorização, perfil, serviço, visibilidade no Drive, atualização do registro, auditoria e hidratação final. A sincronização no Drive permanece no lock até existir transição versionada/outbox que trate falhas parciais e concorrência entre pausa/publicação.
- Os sete tempos granulares de `service.setStatus` passam pela allowlist numérica do gateway e permanecem somente nos logs internos. O teste verifica que a mutação e a auditoria continuam sob lock, que a hidratação ocorre depois e que a resposta mantém o serviço atualizado. CI e sincronização manual do novo `Code.gs` ainda são necessárias antes da validação real.
- O lock continua global e compartilhado; a mudança reduz o trabalho que o mantém ocupado, mas depende de nova medição real para confirmar o resultado. Após a alteração de `Code.gs` no GitHub, sincronizar o projeto Apps Script existente e publicar uma nova versão da implantação Web App existente. Ver `docs/PLANO_DESEMPENHO_CACHE_E_SINCRONIZACAO.md`.
- Os logs são minimizados e não incluem payload, cookie, token/hash de token, CSRF, nonce, assinatura HMAC, senha, código, conteúdo de upload, e-mail ou IDs privados de registros.
- Não registrar senha, hash/salt de senha, código, token, hash de token, segredo HMAC, conteúdo integral de upload ou dados pessoais desnecessários.
- Erros internos serão registrados de forma sanitizada; o cliente recebe mensagem genérica e código lógico estável.
- Limites de entrada, tamanho de texto, quantidade de itens e tamanho de upload devem ser verificados no backend.
- Não expor mensagens de exceção, stack trace, nomes de abas privadas ou detalhes da infraestrutura ao visitante.
- Falhas de quota, lock, Sheets ou Drive devem resultar em erro controlado; não retornar sucesso antes da confirmação da operação.
- Evitar registrar conteúdo enviado em query string e não usar query string para segredos.

## 13. Quotas, desempenho e limites do modelo

Google Apps Script possui cotas e limites de execução que variam conforme tipo de conta e podem mudar. O MVP deve reduzir chamadas desnecessárias e trabalhar com poucos dados sintéticos, sem alegar escalabilidade de produção.

Diretrizes:

- agrupar leituras por aba/intervalo e evitar chamadas célula a célula;
- não ler todas as linhas e colunas em cada consulta pública;
- limitar paginação, tamanho de payload e uploads;
- medir tempo de execução de operações de autenticação e de leitura/gravação;
- tratar limites e exceções de quota;
- usar cache somente para dados públicos não sensíveis e nunca como fonte de verdade de autorização ou sessão;
- reavaliar o desenho se volume de requisições ou registros ultrapassar a finalidade acadêmica.

### Plano complementar — desempenho, cache, concorrência e sincronização

O plano específico de 10/12/2026 está em [PLANO_DESEMPENHO_CACHE_E_SINCRONIZACAO.md](./PLANO_DESEMPENHO_CACHE_E_SINCRONIZACAO.md). Ele detalha a linha de base e a investigação da POC-09, inclusive o uso de `CacheService`, leituras redundantes, bloqueios globais, persistência de sessão, mutações de serviço e atualização da interface.

A proposta não substitui esta arquitetura nem altera as decisões vigentes: Google Sheets continua sendo a fonte oficial; cache é temporário e reconstruível; sessão, autorização, status e proteção anti-replay não dependem de cache volátil. A proposta rejeita uma aba `CACHE` como imitação de Redis e polling de um segundo como padrão antes de medir a carga.

## 14. Provas de conceito obrigatórias e critérios de aceite

Nenhuma implementação de autenticação, publicação anônima ou escrita operacional será liberada apenas porque a arquitetura parece viável. As PoCs devem ser isoladas, usar dados sintéticos e registrar evidências reproduzíveis.

| ID | Prova de conceito | Critério mínimo para avançar |
|---|---|---|
| POC-01 | React → Vercel Function → Apps Script | a chamada same-origin funciona; a Function chama o Web App com POST form-urlencoded, segue redirect, valida a resposta, mapeia sucesso/erro e trata timeout; nenhum acesso direto do navegador ao Apps Script |
| POC-02 | Autenticidade Vercel → Apps Script | chamadas assinadas são aceitas; chamadas diretas sem assinatura, assinatura inválida, timestamp expirado e replay são recusados; segredo não aparece no cliente ou logs |
| POC-03 | KDF e aleatoriedade | algoritmo apropriado, implementação mantida/revisada, salt por senha, parâmetros versionados, geração segura de token e desempenho medido |
| POC-04 | Sessão com cookie via gateway | cookie HttpOnly/Secure/SameSite testado; CSRF e Origin avaliados; token não aparece em JavaScript/URL/logs; expiração por inatividade e absoluta, logout e revogação comprovados |
| POC-05 | Concorrência e auditoria | chamadas simultâneas não duplicam unicidade/contadores; LockService e spreadsheets.batchUpdate demonstram o comportamento esperado |
| POC-06 | Permissões do Drive | arquivos privados por padrão; mudança público/privado confirmada; falhas parciais detectadas e reconciliáveis |
| POC-07 | Integração de arquivos | validação de tamanho e conteúdo; upload de até 5.000.000 bytes testado sem exceder limites práticos de execução/memória |
| POC-08 | Implantação e abuso | configuração de acesso/identidade documentada; variáveis separadas por ambiente; endpoints protegidos contra manipulação de papel/proprietário e bypass do gateway |
| POC-09 | Quotas e desempenho | tempos, limites, timeout e falhas medidos para Vercel Functions, Apps Script e conjunto de dados sintético |

**Critério de interrupção:** se qualquer requisito crítico de assinatura, senha, sessão, transporte ou autorização não puder ser atendido sem improviso inseguro, interromper a implementação correspondente e reabrir a decisão arquitetural com o responsável.

## 15. Estado das POCs e evolução atual

1. **POC-01 — comunicação:** concluída e integrada; o gateway de negócio utiliza a comunicação Vercel Functions → Apps Script.
2. **POC-02 — assinatura do gateway:** concluída e integrada; HMAC, timestamp e nonce continuam utilizados na comunicação interna.
3. **POC-03 — senha e política de entrada:** investigação concluída; Argon2id e comparação Node com `timingSafeEqual` integrados ao gateway do protótipo principal. A blocklist didática/Pwned Passwords permanece pesquisa isolada, sem afirmar integração ao cadastro/login.
4. **POC-04 — sessão sintética independente:** PR #14 integrada à `dev`; ensaios concluídos, rota desabilitada e dois bloqueios de hardening registrados para qualquer reativação. Não conectar ao login principal.
5. **Autorização e integridade:** PR #22 integrada; propriedade e papel confiável são verificados no Apps Script.
6. **Ciclo de vida dos serviços:** PR #23 integrada; edição e remoção lógica dos próprios serviços.
7. **Cobertura por cidades:** PR #25 integrada; relação `SERVICO_CIDADES` sustenta atendimento em múltiplas localidades.
8. **Imagens no Drive:** PR #26 integrada; upload retomável, gerenciamento e permissões por estado.
9. **Catálogo e entrega de imagens:** PRs #28 e #29 integradas; rotas públicas, galeria e gateway same-origin validados no Preview.
10. **Conta e perfil:** PRs #30–#34 integradas; navegação de sessão, dados de perfil, foto e alteração demonstrativa de e-mail.
11. **Catálogo nacional de municípios e CEP:** código integrado à `dev`; Apps Script Web App atualizado, sincronização IBGE concluída com 5.571 municípios, segunda execução idempotente e fluxos de busca, CEP, cadastro, perfil, cobertura e filtro público confirmados no Preview. Detalhes e contagens em `docs/PLANO_CIDADES_E_CONSULTA_CEP.md`.

**Próxima prioridade do produto:** redesign visual/UX, sem mudança da arquitetura de backend. Ver `docs/PLANO_REDESIGN_INTERFACE.md`. O redesign deverá preservar rotas, contratos, autenticação, autorização, sessões, serviços e uploads.

A POC-04 permanece desabilitada. O backend de Production pode ser habilitado para a demonstração acadêmica somente com dados sintéticos, variáveis completas e o gate opt-in; isso não representa aprovação para dados reais, operação comercial ou uso em escala. As integrações não equivalem a auditoria independente.

## 16. Limites e decisões futuras

As decisões estruturais principais do protótipo foram implementadas no ambiente de demonstração. Permanecem como limites ou decisões futuras:

- **Atomicidade e consistência:** confirmar em cada operação crítica se os dados de negócio e a auditoria estão gravados no mesmo lote. Não presumir transação atômica entre Google Sheets e Google Drive.
- **Controles operacionais:** quotas, concorrência, latência, testes de carga, backup, monitoramento e recuperação de falhas precisam de avaliação antes de qualquer uso fora do Preview acadêmico.
- **Abas ainda sem fluxo:** `CONTROLE_AUTENTICACAO` e `DENUNCIAS` existem no modelo de referência, mas não possuem fluxos operacionais integrados.
- **Autenticação futura:** recuperação de senha e envio real de e-mail continuam fora do escopo. A alteração de e-mail existente é demonstrativa e não envia mensagens.
- **POC-04:** permanece independente, desabilitada e sem segredos; seus bloqueios de leitura limitada por stream e rate limiting impedem reativação.
- **Publicação:** Production/`main` continua bloqueada por padrão pelo gate `CONECTA_LOCAL_PRODUCTION_ENABLED`. A decisão aprovada para a demonstração acadêmica é compartilhar o Apps Script, a planilha, a pasta do Drive e a chave HMAC já utilizados por Preview/`dev`; a `main` usa variáveis próprias no alvo Production, com origem `https://agiperto.vercel.app`. A ativação ocorre somente depois de configurar as quatro variáveis e fazer redeploy.
- **Sincronização do Apps Script:** alterações em `apps-script/conecta-local/Code.gs` no GitHub não atualizam automaticamente o Web App. Após alterações necessárias, sincronizar o projeto Apps Script existente e publicar nova versão da implantação Web App existente, sem criar endpoint novo.
- **Design da interface:** o próximo trabalho é o redesign visual/UX, documentado em `docs/PLANO_REDESIGN_INTERFACE.md`. Ele deve preservar arquitetura, contratos, autenticação, autorização e persistência existentes; não exige mudanças no modelo de dados.

As provas de conceito anteriores e seus resultados estão registrados nos documentos específicos. Não descrever como pendentes testes ou integrações que já foram realizados; também não converter validações de demonstração em garantia de segurança ou prontidão para produção.

## 17. Referências técnicas consultadas

- [Vercel — Functions](https://vercel.com/docs/functions)
- [Vercel — Node.js Runtime](https://vercel.com/docs/functions/runtimes/node-js)
- [Vercel — Functions API Reference](https://vercel.com/docs/functions/functions-api-reference)
- [Vercel — Environment Variables](https://vercel.com/docs/environment-variables)
- [Google Apps Script — Web Apps](https://developers.google.com/apps-script/guides/web)
- [Google Apps Script — Content Service](https://developers.google.com/apps-script/guides/content)
- [Google Apps Script — TextOutput](https://developers.google.com/apps-script/reference/content/text-output)
- [Google Apps Script — Manifesto de Web App e API executável](https://developers.google.com/apps-script/manifest/web-app-api-executable)
- [Google Apps Script — Utilities](https://developers.google.com/apps-script/reference/utilities/utilities)
- [Google Apps Script — Lock Service](https://developers.google.com/apps-script/reference/lock)
- [Google Apps Script — Properties Service](https://developers.google.com/apps-script/guides/properties)
- [Google Apps Script — Quotas e limites](https://developers.google.com/apps-script/guides/services/quotas)
- [Google Sheets API — Batch requests e atomicidade](https://developers.google.com/workspace/sheets/api/guides/batch)
- [OWASP — Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

---

**Conclusão:** esta arquitetura organiza a implementação futura, mas não certifica Apps Script como backend seguro para produção. A primeira entrega técnica deve ser uma prova de conceito de transporte; senha e sessão permanecem bloqueadas até demonstração verificável.


## Gate de Production e compartilhamento de infraestrutura

A integração da `main` com o Apps Script é opt-in e permanece desativada enquanto `CONECTA_LOCAL_PRODUCTION_ENABLED` não estiver definido como `true` no ambiente Production da Vercel. Os gateways server-side usam `isApplicationRuntimeEnabled()` para manter Preview habilitado e bloquear Production por padrão.

**Decisão vigente para o protótipo acadêmico:** Preview/`dev` e Production/`main` utilizam o mesmo projeto Apps Script e a mesma implantação Web App. Como `apps-script/conecta-local/Code.gs` possui o mesmo SHA nas duas branches, não é necessário criar outro projeto, outra implantação ou sincronizar um segundo código Apps Script para conectar a `main`.

A Vercel mantém variáveis por ambiente:
- Preview/`dev`: URL do Web App e chave HMAC existentes, com a origem correspondente ao Preview.
- Production/`main`: a mesma URL `/exec` e a mesma chave HMAC, com `CONECTA_LOCAL_ALLOWED_ORIGIN=https://agiperto.vercel.app` e `CONECTA_LOCAL_PRODUCTION_ENABLED=true`.

O Apps Script permanece com uma única configuração de `CONECTA_LOCAL_HMAC_SECRET`, `CONECTA_LOCAL_SPREADSHEET_ID` e `CONECTA_LOCAL_DRIVE_FOLDER_ID`. Não altere essas propriedades para adicionar a `main`. O gateway verifica a origem do navegador na camada Vercel; o Apps Script continua validando a assinatura HMAC da chamada server-to-server.

**Efeito do compartilhamento:** usuários, profissionais, serviços, sessões, códigos demonstrativos, imagens e auditoria são os mesmos nos dois ambientes. Ações em um ambiente alteram a mesma base vista pelo outro. A planilha e a pasta do Drive permanecem privadas.

As variáveis sensíveis de Preview não podem ser recuperadas pela integração Vercel disponível. Portanto, a URL e a chave devem ser replicadas no alvo Production diretamente pelo painel da Vercel, sem enviá-las pelo chat. A configuração das quatro variáveis, o redeploy e a validação estão descritos em `ATIVAR-PROTOTIPO-GOOGLE-SHEETS.md`.
