# Conecta Local — Contexto técnico para IAs

## Estado consolidado do projeto — 14/12/2026

**Referência atual:** branch `dev`, HEAD `ceab0420e9d2d6e46135962226bf94b33040c8eb`. O commit de código mais recente é `03acb17e215807fc8d1063d3c91196dfe44090de`; `ceab042` atualiza automaticamente o snapshot deste documento. A branch `main` permanece no commit `49354a46863d5a5eb36ce32e450b975d4087fe3b`, sem alterações nesta rodada.

**Preview atual:** deployment `dpl_8HVFKuyWQ8zFD43qFDUjRktmyEd2`, `READY`, branch `dev`, commit `ceab042`: https://home-service-64091fhrv-kleber-goncalves-s-projects.vercel.app/.

### Funcionalidades públicas presentes em dev

- Rotas: `/`, `/servicos`, `/categorias`, `/servicos/:serviceId`, `/profissionais` e `/profissionais/:professionalId`.
- O perfil público individual usa `public.professional`, retorna uma projeção sanitizada do perfil e pagina os serviços publicados em lotes de até 12 por chamada.
- O diretório `/profissionais` agrupa e deduplica perfis a partir dos serviços reais de `usePublicCatalog().realServices`. A operação `public.services` retorna no máximo 100 serviços; portanto, o diretório não é uma consulta completa à aba `PROFISSIONAIS` e não inclui perfis sem serviço publicado identificado nessa amostra.
- O perfil individual exibe a seção **Outros profissionais** depois dos serviços e antes do FAQ, limitada a três recomendações. O diretório e as recomendações reutilizam a agregação de `src/lib/public-professionals.js`.
- Os cartões compartilhados podem exibir o avatar público elegível do profissional via `professionalPhoto`; a entrega continua usando `/api/public-images`, sem expor URL ou ID de arquivo do Drive.
- Não existem avaliações/notas/reviews no modelo atual. Não adicionar estrelas ou contagens de avaliação fictícias.
- O catálogo usa revalidação adaptativa integrada pela PR #88 (commit `7e2370e`): polling compartilhado de 15 s enquanto há assinantes e a aba está visível, suspensão em segundo plano, revalidação em foco/visibilidade, single-flight e retry de 30 s. A planilha permanece como fonte oficial.

### Estado de CI e itens não integrados

- GitHub Actions **Validate Home Service #1782** e **AI Context — Synchronize #1152** passaram no commit de código `03acb17`.
- O status Vercel do HEAD `ceab042` é `success`; o Preview acima está `READY`.
- A PR [#87 — arrastar imagens no painel](https://github.com/kleber-goncalves/home-service/pull/87) continua aberta e não está incorporada à `dev`. O seletor atual em `src/components/professional/service-images/service-image-picker.jsx` ainda usa o input tradicional. O branch da PR e seu Preview não devem ser descritos como comportamento disponível no Preview integrado de `dev`; a validação visual manual de drag-and-drop ainda está pendente.
- O projeto permanece uma demonstração acadêmica com dados fictícios. Não há aprovação para produção, teste de carga ou auditoria independente.


## Frente — desempenho, cache, concorrência e sincronização (2026-12-11)

**Status:** a instrumentação geral, a correlação Apps Script → Vercel, o índice de imagens por execução e as otimizações de sessão/nonce estão integrados à `dev`. `session.create` hidrata dados de apresentação após liberar o lock. Em `service.setStatus`, autorização, atualização do status, auditoria e sincronização de permissões do Drive permanecem protegidas; somente a hidratação da resposta ocorre fora do lock. Duas medições na Preview após essa mudança reduziram o hold observado de 10.862/10.555 ms para 5.698/6.191 ms (redução observada de aproximadamente 44,5% entre as médias de duas amostras, sem significância estatística). A nova subetapa usa o objeto retornado por `service.setStatus` para atualizar o React sem chamar `service.listMine` no caminho normal e limita a atualização de atividade da sessão profissional a uma gravação por intervalo de 60 segundos. GitHub Actions **Validate Home Service #1732** (run 48855116992) e **AI Context — Synchronize #1112** passaram; a Preview da branch `dev` está `READY`. A regra de atividade profissional a cada 60 segundos foi publicada pelo responsável no Apps Script e os logs subsequentes confirmaram duas gravações em operações próximas, em vez de três. A hidratação direcionada de `service.setStatus` usa `appGetServiceForProfessional_()` e `Range.createTextFinder()` para localizar apenas o serviço, sua categoria, relações/cidades e imagens ativas, sem reconstruir a lista inteira do profissional. Métricas novas medem as pesquisas e cada etapa da hidratação. O teste de regressão compara profundamente o objeto direcionado com o item equivalente da listagem completa, incluindo duas cidades, relação duplicada e imagens ativas/inativas. GitHub Actions **Validate Home Service #1736** (run 48859942567) passou, assim como **AI Context — Synchronize #1116** (run 48859942510); a Preview está `READY` no deployment `dpl_EqMZ4WmefAcTfxFpkdEnkk4R2twz`. A sincronização/publicação manual do novo `Code.gs` e a medição real após publicação ainda estão pendentes; portanto, não há resultado de latência runtime para esta subetapa.

- O plano detalhado está em [PLANO_DESEMPENHO_CACHE_E_SINCRONIZACAO.md](./PLANO_DESEMPENHO_CACHE_E_SINCRONIZACAO.md).
- A instrumentação correlaciona `requestId`, duração do gateway/Apps Script, locks, leituras/gravações do Sheets e operações de permissão no Drive. `internalMetrics` é validado por allowlist e removido antes da resposta ao navegador.
- Os logs nunca devem registrar payload, cookie, token, hash de token, CSRF, nonce, assinatura HMAC, senha, e-mail, nome ou identificadores privados.
- A PR #85 integrou `appBuildImageIndexes_()`. A amostra real após sua publicação reduziu `public.services` de 28 para 18 leituras e `service.listMine` de 22 para 18.
- A primeira redução de lock/nonce baixou holds observados em `session.me`, `service.listMine` e `profile.publicSettings.get` para 943 ms, 1.928 ms e 1.512 ms em amostra pequena. Ainda foram observados espera de nonce de até 4.797 ms e timeout isolado de 15 s em `auth.me`.
- O primeiro login medido após a otimização de `session.create` levou 13.560 ms no gateway; `session.create` levou 9.140 ms e reteve o lock por 5.732 ms (antes: 6.204 ms). O resultado indica pequena redução de lock, mas não redução do tempo total.
- A instrumentação de `session.create` mede as sete etapas de gravação e hidratação com allowlist numérica no gateway.
- A linha de base de `service.setStatus` (pausar e despausar) registrou 11.361 ms/11.178 ms no Apps Script, 10.862 ms/10.555 ms de lock, 27 leituras/5.718 linhas e duas chamadas de permissão no Drive por ação. Foram execuções individuais, sem inferir média.
- A nova revisão move a hidratação de `appGetServicesForUser_()` para depois do lock e mede sete etapas de `service.setStatus`. A sincronização de permissões no Drive permanece protegida até existir transição versionada/reconciliação que resolva falhas parciais e chamadas concorrentes. CI e publicação manual do novo `Code.gs` ainda são necessárias.
- Não criar uma aba `CACHE` para imitar Redis. Avaliar `CacheService` somente para leituras reconstruíveis com TTL/invalidação. Sessão, autorização, status e nonce continuam na fonte persistente; nonce segue sob reserva atômica.
- `toggleService()` agora aplica diretamente o serviço validado retornado por `service.setStatus`; `service.listMine` só é chamado como fallback se a resposta não satisfizer o contrato esperado. Em timeout/502, reconciliar o estado oficial uma única vez, sem repetir automaticamente a mutação.
- `appRequireProfessionalSession_()` mantém a checagem de papel antes da atualização de atividade e grava `ultima_atividade_em` somente quando decorrerem pelo menos 60 segundos desde a última gravação. Os testes cobrem atividade aos 30 segundos, no limite de 60 segundos e recusa de papel diferente de professional. A alteração do Apps Script ainda depende de sincronização/publicação manual no Web App de Preview.
- Polling global a cada segundo continua rejeitado: o catálogo consome as ações Apps Script `public.services` e `public.catalog`, portanto um ciclo por segundo multiplicaria chamadas sem benefício proporcional. A implementação adaptativa foi integrada à `dev` pela PR #88 (commit `7e2370e`): polling compartilhado a cada 15 segundos enquanto a aba está visível, timer único, single-flight, suspensão em segundo plano, revalidação ao recuperar foco/visibilidade e retry de 30 segundos. O store preserva o último snapshot válido em caso de falha. A CI da implementação passou e o Preview de `dev` está `READY`; isso não equivale a atualização em tempo real nem substitui a homologação manual contínua.

## Frente concluída — catálogo nacional de municípios e consulta por CEP (2026-12-10)

**Status: concluído e homologado na branch `dev`.** O código, a implantação Web App do Apps Script, a sincronização nacional da planilha, a busca remota, a consulta por CEP e os fluxos de interface foram validados no Preview. A especificação e o registro operacional detalhado estão em [PLANO_CIDADES_E_CONSULTA_CEP.md](./PLANO_CIDADES_E_CONSULTA_CEP.md).

### Implementação consolidada

- `apps-script/conecta-local/Code.gs` contém `adminSyncCitiesFromIbge()`, função manual do editor Apps Script. Não pertence à `APP_ALLOWED_ACTIONS`, não é despachada por `doPost` e não pode ser chamada pelo navegador.
- A rotina consulta a API de Localidades do IBGE, valida HTTP/JSON, exige ao menos 5.000 municípios e valida código de sete dígitos, nome, UF e duplicidades. A reconciliação é calculada antes da gravação, sob `LockService`, e gravada em lote.
- A conciliação preserva UUIDs internos, `status`, `criado_em` e vínculos existentes. Associa primeiro por código IBGE e, para legado sem código, por nome normalizado + UF. Registros locais ausentes na fonte são preservados; conflitos, ambiguidades e duplicidades interrompem a execução antes da escrita.
- O seed de Capelinha/MG inclui `codigo_ibge = 3112307`. O código IBGE é identidade externa; relacionamentos continuam usando `CIDADES.id_cidade`.
- A ação `public.cities.search` está implementada no Apps Script e no gateway Vercel. Aceita nome/UF ou código IBGE exato, normaliza acentos/pontuação, retorna somente cidades ativas e limita a resposta a 20 resultados.
- `public.catalog` mantém as categorias e devolve `cities: []`; a interface consulta municípios sob demanda para respeitar o limite de resposta de 32 KiB.
- `src/services/city-api.js` contém a busca municipal, cache curto e `resolveCityByCep()`. A consulta ViaCEP ocorre após oito dígitos; a resolução usa o código IBGE e retorna o UUID interno, com fallback restrito a correspondência exata e única por nome + UF. CEP, logradouro e bairro não são persistidos.
- `src/components/public/city-picker.jsx` oferece pesquisa com debounce de 300 ms, seleção única/múltipla, navegação por teclado e estados de carregamento/erro/vazio.
- Cadastro profissional, edição de perfil, cobertura de serviços, busca da homepage e filtro do catálogo usam o seletor remoto.

### Sincronização real da planilha — concluída em 10/12/2026

O responsável confirmou a atualização/publicação do Web App do Apps Script e a busca remota no Preview.

**Primeira execução de `adminSyncCitiesFromIbge()`:**

| Campo | Resultado |
|---|---:|
| `sourceCount` | 5.571 |
| `totalRows` | 5.571 |
| `inserted` | 5.570 |
| `updated` | 1 |
| `unchanged` | 0 |
| `preserved` | 0 |

**Segunda execução — validação de idempotência:**

| Campo | Resultado |
|---|---:|
| `sourceCount` | 5.571 |
| `totalRows` | 5.571 |
| `inserted` | 0 |
| `updated` | 0 |
| `unchanged` | 5.571 |
| `preserved` | 0 |

A segunda execução não inseriu nem atualizou registros e reconheceu os 5.571 municípios sem alteração. O total permaneceu estável, comprovando o comportamento idempotente da rotina nas execuções realizadas.

### Homologação funcional manual — aprovada

O responsável confirmou que passaram no Preview os cenários de:

- busca de municípios de diferentes estados;
- seleção de cidade no cadastro profissional;
- alteração da cidade no perfil;
- inclusão e remoção de municípios na cobertura dos serviços;
- filtro público de serviços por cidade;
- consulta de CEP e resolução do município.

A busca remota de Capelinha/MG também foi confirmada após a atualização do Web App.

### Validação automatizada e implantação

- GitHub Actions **Validate Home Service #1661** concluiu com sucesso no commit de código `d8342042356e03f808865dddb354fb4b2aa100a1`.
- As suítes registradas nesse workflow passaram: POC-01 (12), POC-02 (20), POC-03 (26), POC-04 (33), autorização (100), cidades/CEP (10), imagens (30), LOO (8), catálogo público (27), serviços profissionais (17), orçamento via WhatsApp (10) e efeitos/interações de UI (30).
- ESLint e build de produção Vite passaram no mesmo workflow. O commit posterior de referência da implementação é `4333b5eeeae2d02e93de84a4349f037e0314e388`; os commits subsequentes registrados nesta atualização são documentais.
- Preview validado: [abrir ambiente dev](https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app/). Deployment `dpl_z25r1DAyaDQs1wAMuy2TiWDrK5Eo`, estado `READY`, criado a partir do commit `4333b5eeeae2d02e93de84a4349f037e0314e388`.
- A branch `main` permanece fora do escopo e não foi alterada. Não habilitar backend em Production.

### Limites e cuidados de continuidade

- O catálogo contém municípios nacionais, mas isso não significa que existam profissionais ou serviços disponíveis em todos eles. A disponibilidade pública depende de serviços publicados e associações válidas em `SERVICO_CIDADES`.
- A inclusão ou atualização futura do catálogo continua sendo uma operação administrativa manual pelo editor Apps Script; não deve ser exposta como ação pública do navegador.
- O ViaCEP deve ser consultado pontualmente por iniciativa do usuário, nunca para importação ou varredura em massa.
- Não implementar geolocalização, GPS, endereço residencial, armazenamento de CEP ou busca em massa pelo ViaCEP.
- Manter a integração real restrita ao Preview conectado à branch `dev`; não ampliar segredos para branches de feature nem habilitar backend em Production.

## Atualização — feedback progressivo no botão de login profissional (2026-12-10)

- O botão `.auth-demo-submit` do formulário de login apresenta três etapas vinculadas ao fluxo real: **Entrando...** enquanto `auth.login` é processado, **Quase lá...** enquanto `service.listMine` carrega os serviços do profissional e **Pronto!** somente depois de a sessão e os serviços terem sido estabelecidos no contexto.
- O estado final permanece visível por 700 ms antes da transição para `ProfessionalDashboardPage`, evitando que a confirmação desapareça no mesmo instante em que o contexto de autenticação é atualizado.
- A seta `ArrowRight` aparece somente no estado ocioso do botão (`Entrar na área profissional`). Durante **Entrando...**, **Quase lá...** e **Pronto!**, o botão mostra apenas o texto de feedback, sem a seta. A regra fica em `shouldShowLoginSubmitArrow()` e possui teste dedicado.
- A regra de rótulos e a duração mínima ficam em `src/lib/auth-login-progress.js`; a UI mantém anúncio acessível por `aria-live="polite"`. Em caso de falha, o estado volta ao rótulo padrão e a mensagem de erro existente é preservada.
- Testes unitários em `tests/ui/auth-login-progress.test.js` cobrem os rótulos, fallback e duração; o arquivo foi incluído no script `test:ui-effects`.
- Não houve alteração no contrato de autenticação, gateway, Apps Script, cookies ou persistência. A navegação ao painel só ocorre depois da confirmação visual curta.

## Atualização — vitrine da Home limitada pela disponibilidade da planilha (2026-12-09)

- A grade `.home-featured-service-grid` da Home exibe no máximo três cartões.
- A origem dos cartões é determinada pelo estado real do catálogo, não por comparação literal do nome da branch ou hostname. `spreadsheetAvailable` só é verdadeiro quando as consultas públicas `public.services` e `public.catalog` concluem com sucesso pelo gateway.
- Quando a integração com a planilha está disponível (por exemplo, na `dev` ou em outra branch Preview que tenha as variáveis e a implantação Apps Script necessárias), a Home seleciona exclusivamente os três primeiros serviços reais retornados. Não completa uma lista real curta com exemplos fictícios.
- Quando a planilha não está acessível, a Home seleciona exclusivamente os três primeiros exemplos locais fictícios. Os dados reais que possam existir em cache não são misturados nessa grade.
- O estado de conexão é exposto por `src/services/public-catalog-store.js`; a regra de seleção está isolada em `src/lib/home-featured-services.js` e coberta em `tests/public-catalog/public-catalog.test.js`. O skeleton de carregamento também foi reduzido para três cartões.
- Não houve mudança de contrato HTTP, planilha, Apps Script, schema ou permissões. A disponibilidade depende das configurações próprias de cada ambiente Preview da Vercel e do acesso ao Web App Apps Script.


## Atualização — avatar público do profissional nos cards (implementação presente em dev; origem em 2026-12-04)

- A implementação inicialmente desenvolvida na branch `feat/avatar-publico-profissional` já está presente no código atual de `dev`. A `main` permanece inalterada.
- O catálogo público passa a receber `professionalPhoto` junto de cada serviço, com metadados da única foto de perfil ativa do profissional. O Apps Script constrói o índice de fotos uma vez por resposta, sem consultar a aba `IMAGENS` novamente para cada serviço.
- A resposta não inclui ID do arquivo do Drive nem URL externa. O frontend reutiliza `mapPublicImage()` e a entrega same-origin existente em `/api/public-images`, que mantém a validação server-side.
- `HomeFeaturedServiceCard` reutiliza as classes de avatar do cabeçalho, apresenta `UserRound` quando não há foto ou quando a imagem falha e mantém o link para o perfil público. Na Home, a foto vem de `public.services`; no perfil público, ela é reaproveitada de `professional.photo` já retornada por `public.professional` e distribuída aos cards por `mapPublicProfessionalServices()`, sem nova requisição.
- Não são criados endpoints, abas, colunas, permissões adicionais do Drive ou alterações no Gateway. O código atual de `dev` já usa `professionalPhoto` nos cartões; não há evidência nesta atualização de uma nova homologação visual dos cenários de foto ausente, removida/ambígua e falha HTTP.

## Atualização — solicitação de orçamento pelo WhatsApp (PR #76, 2026-12-04)

- A PR #76 foi integrada à `dev` pelo merge commit `c0f1edb8008ab28f80d77c4ab4e1e106f4061de1`; a `main` permaneceu inalterada.
- A solicitação de orçamento é um fluxo de pré-atendimento da opção A: organizar os dados no frontend e encaminhar ao WhatsApp, sem registrar pedidos no Conecta Local.
- Na página `/servicos/:serviceId`, o CTA contextualizado é **Solicitar orçamento**. O perfil público conserva o contato geral por WhatsApp; os cartões do catálogo não recebem formulário.
- O formulário utiliza dados do serviço (título, profissional, preço público quando exibido, cidades, WhatsApp e link do detalhe) e pede cidade, bairro/região opcional, prazo opcional e descrição obrigatória. A mensagem é revisável/editável antes de abrir `wa.me`; o visitante confirma o envio.
- Os dados permanecem somente no estado temporário do componente. Não há nova operação no Gateway ou Apps Script, aba no Sheets, upload no Drive, histórico, analytics ou armazenamento.
- A homologação manual da solicitação no Preview integrado de `dev` continua pendente de confirmação pelo usuário.

## Atualização — personalização do perfil público integrada à dev (PR #75, 2026-12-04)

- A PR #75 integrou a configuração de exibição dos serviços à `dev` pelo merge commit `5aad5646928e1b758c5b0088463f0b8425158b02`; o usuário confirmou a atualização da planilha, sincronização/publicação do Apps Script e os testes reais da aba Perfil público.
- A seção **Perfil público** do painel permite escolher `all` (todos os serviços publicados e elegíveis) ou `featured` (até três serviços selecionados manualmente e ordenados pelo profissional). Não existe classificação automática por popularidade.
- A preferência afeta somente a vitrine do perfil público. O catálogo geral permanece inalterado.
- A persistência usa `PROFISSIONAIS.modo_exibicao_servicos` e a aba `PERFIL_PUBLICO_SERVICOS`. O Apps Script deriva o profissional da sessão autenticada, valida propriedade/estado dos serviços e preserva relações quando um serviço deixa de estar publicado.
- A `main` permaneceu no commit `49354a46863d5a5eb36ce32e450b975d4087fe3b`, sem alterações.

## Atualização — perfil público do profissional integrado à dev (PR #74, 2026-12-04)

- A PR #74 integrou a rota pública `/profissionais/:professionalId` à `dev` pelo merge commit `4ab0e69510dd4cfe0ddd3db5ee1877aeaad05f0c`.
- O endpoint `public.professional` entrega projeção pública sanitizada do perfil ativo: nome público, apresentação, bairros/regiões, WhatsApp público, cidade principal e foto opcional. Campos privados como nome completo, e-mail, telefone alternativo e ID de usuário não são retornados.
- Somente serviços publicados pertencentes ao profissional e à conta ativa são exibidos; a resposta usa paginação de até 12 serviços. A foto é entregue por `/api/public-images`, sem expor URL/credenciais do Drive.
- O usuário confirmou os testes práticos do perfil no Preview integrado de `dev`.

## Atualização — validação integrada de preços e busca local (2026-12-04)

- A PR #72 integrou os preços de serviços à branch `dev` pelo commit `225c7baae797a39dbf20760f41e5569a865a92b1`. O usuário sincronizou e publicou `apps-script/conecta-local/Code.gs` na implantação Web App existente e confirmou os testes práticos de criação, edição, listagem e apresentação dos preços no Preview de `dev`.
- A PR #73 integrou a busca textual local em **Meus serviços** pelo commit `3df5af19cc4fd81717f46f7b1d0bb619db6c122d`. O usuário confirmou que os testes manuais da funcionalidade no Preview atualizado de `dev` foram concluídos com sucesso.
- A busca pesquisa título, categoria, descrição, cidades/estado e situação; ignora diferenças de acentuação e caixa; aceita vários termos e combina a consulta com os filtros de situação. O processamento ocorre em memória no frontend, sem requisições ao Apps Script por tecla.
- A CI da PR #73 concluiu com sucesso: testes, auditoria bloqueante de dependências, ESLint, validação do registro de ocorrências e build de produção. A Preview da branch foi `READY`, e o Preview integrado de `dev` foi validado manualmente pelo usuário.
- Estado do repositório após as integrações: `dev` avançou para `e23f3a419ef01caf97ebbe2efd9e16d49cd34e15` após a atualização automática do snapshot do AI_CONTEXT; `main` permanece em `49354a46863d5a5eb36ce32e450b975d4087fe3b`, sem alterações.
- Preços e busca local estão concluídos e validados no ambiente integrado de `dev`. Não tratar isso como publicação em produção: `main` continua separada e preservada.
## Atualização — preço de serviços (branch feat/service-pricing, 2026-12-03)

- A implementação de preços foi integrada à `dev` pela PR #72 (merge `225c7baae797a39dbf20760f41e5569a865a92b1`). Após a sincronização e publicação do Apps Script existente, o usuário confirmou os testes práticos no Preview integrado.
- As cinco modalidades são `fixed`, `starting_at`, `negotiable`, `consultation` e `not_informed`. Os valores são transportados como inteiro em centavos (`priceCents`) entre React, gateway e Apps Script; somente no Apps Script são convertidos para decimal na coluna existente `SERVICOS.valor_preco`. Nenhuma coluna nova é necessária.
- `Servico` e o gateway encaminham somente campos de preço explicitamente recebidos. Isso preserva atualizações de clientes antigos que não enviem preço. O Apps Script também preserva preço existente em `service.update` quando nenhum dos campos de preço é fornecido.
- `appNormalizeServicePrice_` valida modalidade, tipo inteiro seguro, não negatividade e máximo em centavos; modalidades monetárias exigem valor, as demais rejeitam valor numérico. A leitura privada e pública retorna `priceMode`/`priceCents`; a resposta pública não expõe a coluna `valor_preco` diretamente.
- O formulário profissional, listagem privada, cartões de gestão, cartões públicos, destaques da Home e detalhe do serviço foram conectados à apresentação formatada em BRL. Serviços antigos/sem preço continuam como `not_informed` sem exibir valor fictício.
- Os testes automatizados de preço cobrem parser/formatação, mapeamento público, domínio, gateway e harness de Apps Script com Sheets simulado; a CI da PR #72 passou e o usuário confirmou a validação manual integrada.
- **Concluído em 2026-12-04:** CI PASS; merge da PR #72 em `dev`; sincronização/publicação do código Apps Script na implantação Web App existente; testes práticos de criação, edição, listagem privada e apresentação pública de preços confirmados pelo usuário no Preview de `dev`.

## Atualização — fotografia funcional e lacunas confirmadas (2026-12-03)

- Base de referência verificada: `dev`, commit `2e15e1780545bfeb7178539e63c05ebbc62b44e4`; Preview Vercel `READY` no deployment `dpl_E88qGotTVjpT1Kdd6w6TL2GuCiXR`. `main` continua em `49354a46863d5a5eb36ce32e450b975d4087fe3b`.
- PR #69 integrou rolagem suave ao topo entre rotas com Lenis. PR #70 integrou a busca lexical por relevância e sinônimos. As PRs #62–#68 adicionaram skeletons, cache do catálogo e preenchimento radial interativo.
- A busca pública procura nos campos título, categoria, descrição, nome público do profissional e localidade. Usa vocabulário controlado para seis grupos (Limpeza, Elétrica, Hidráulica, Pintura, Jardinagem e Reformas), correspondência por prefixo, tolerância de uma edição em determinados termos e pontuação por campo. Não é busca semântica por IA.
- Na área profissional, `ProfessionalServiceList` combina filtros de situação (`all`, `published`, `paused`, `draft`, `suspended`, `removed`), mas ainda não oferece campo de pesquisa textual.
- **Preço — situação na data deste registro (2026-12-03):** os fluxos estavam implementados em `feat/service-pricing` e aguardavam merge. Posteriormente, a PR #72 foi integrada à `dev` em 2026-12-04 e a validação prática integrada foi confirmada pelo usuário.
- A página `/servicos/:serviceId` mostra categoria, título, descrição, cidades, nome do profissional, galeria, contato via WhatsApp e agora inclui a seção compartilhada `FAQSection` abaixo dos detalhes (commit `e6a32b9`); ainda não exibe preço nem oferece uma página pública dedicada do profissional.
- A criação atual de serviço publica o registro após a validação; a interface não possui ação de salvar rascunho. Os filtros de estado incluem `draft`, mas isso não significa que haja um fluxo de criação de rascunho disponível.
- A busca local em Meus serviços, planejada neste registro, foi concluída na PR #73 e validada manualmente pelo usuário no Preview integrado de `dev` em 2026-12-04. Agenda, chat, pagamentos e avaliações continuam fora do escopo atual.


## Atualização — busca por relevância e sinônimos no catálogo público (2026-12-03)

- `filterPublicServices` agora usa busca lexical com pontuação por campo, mantendo tudo no frontend e sem dependências novas.
- Os campos são ponderados por relevância: título (maior peso), categoria, descrição, profissional e localidade. Os resultados são ordenados pela pontuação, preservando a ordem original em empates.
- O vocabulário controlado relaciona variações e sinônimos a seis grupos atuais: Limpeza, Elétrica, Hidráulica, Pintura, Jardinagem e Reformas. Exemplo: `limpar`, `faxina`, `faxineira`, `diarista` e `higienizar` podem encontrar serviços classificados como Limpeza.
- A pesquisa aceita correspondência exata, prefixos a partir de três caracteres e erros de digitação de uma edição em palavras com pelo menos quatro caracteres. Um erro próximo de um termo conhecido também pode recuperar seu grupo de sinônimos.
- A consulta é normalizada sem acentos, ignora palavras funcionais comuns e divide frases em termos. Consultas com vários termos precisam corresponder a pelo menos dois terços dos termos úteis.
- Os filtros explícitos de categoria e cidade continuam independentes e são combinados com a pesquisa textual. Exemplos fictícios continuam sem associação a cidades reais.
- A solução é lexical e baseada em vocabulário mantido no código; não é busca semântica por IA. Quando novas categorias ou serviços exigirem novos conceitos, ampliar os grupos com testes para evitar associações ambíguas.
- Os cenários ficam em `tests/public-catalog/public-catalog.test.js`, incluindo sinônimos de limpeza, prefixo, erro de digitação, ordenação por relevância, demais categorias e combinação com cidade/categoria.


## Atualização — rolagem suave ao navegar entre páginas (2026-12-03)

- `navigateTo` publica o evento interno `conecta-local:navigate` após a navegação SPA. A rota continua sendo atualizada pelo evento `popstate`, e a intenção de rolagem é tratada separadamente pelo provedor Lenis.
- `SmoothScrollProvider` anima a ida ao topo com Lenis (duração de 0,85 s), sem `window.scrollTo` concorrente. O agendamento em dois frames permite que o React aplique a nova rota antes da consulta de âncoras.
- Links internos com hash continuam apontando para o elemento correspondente e usam deslocamento de 92 px para considerar o cabeçalho sticky. Hash sem destino não provoca um salto inesperado.
- `prefers-reduced-motion: reduce` mantém a navegação, mas faz a rolagem programática ser imediata. `navigateTo(..., { scroll: false })` continua disponível para fluxos que não devem mover a página.
- Voltar/avançar do navegador continua sendo tratado pelo `popstate` original e não recebe um novo comando de topo; assim, a restauração de posição do histórico não é substituída pela rolagem da navegação programática.
- Não há dependências novas. Os testes de navegação ficam em `tests/ui/navigation-scroll.test.js`.


## Atualização — AppLink com o mesmo preenchimento radial do Button (2026-12-02)

- `AppLink` usa o mesmo `useInteractiveFill` do `Button`, sem ramo alternativo: ambos localizam `.ui-interactive-fill-circle` e animam seu `clipPath` com a mesma chamada `animate(...)`, duração, easing, origem e retração até raio zero.
- O markup de `AppLink` contém a mesma camada `.ui-interactive-fill-position` / `.ui-interactive-fill-circle` e o contêiner `.ui-interactive-fill-content`. Esse contêiner usa `display: contents` nos links para não criar uma caixa adicional no flex/grid; os filhos mantêm sua participação visual no layout.
- A camada radial do link fica em `z-index: -1` dentro do contexto isolado do próprio link, permitindo que apareça sobre o fundo do link e permaneça atrás do conteúdo.
- `InteractiveFillLink` permanece como alias de compatibilidade para `AppLink`; usos e imports existentes não precisam ser alterados.
- Permanecem disponíveis `fillColor`, `fillTextColor`, `fillDuration` (segundos) e `fillEase`. Navegação SPA, links externos, modificadores do clique, `download`, refs, foco e `prefers-reduced-motion` permanecem preservados.
- Validar no Preview a entrada, a saída, a interrupção durante a entrada, foco por teclado e o layout de logotipo, textos, ícones, cards, cabeçalho desktop/mobile e rodapé.

## Atualização — preenchimento radial com Motion (2026-12-02)

- O hook `src/hooks/use-interactive-fill.js` usa `animate` do `framer-motion` já instalado no projeto. Não foi adicionada dependência.
- A entrada expande o círculo a partir da posição inicial do ponteiro (ou do centro no foco por teclado); a saída anima explicitamente o raio de volta a zero. Se a interação for interrompida durante a entrada, a animação atual é parada e a retração parte do estado visual atual.
- O hook mantém a geometria e os eventos fora do estado de renderização do React. A origem fica estável durante o movimento do ponteiro, evitando reposicionamentos bruscos do círculo.
- `Button` e `AppLink` (também exposto por `InteractiveFillLink`) aceitam opções por instância: `fillColor`, `fillTextColor`, `fillDuration` (segundos) e `fillEase` (curva de easing aceita pelo Motion). Os valores padrão preservam as cores das variantes existentes e usam duração de 0,55 s.
- Exemplo: `<Button fillColor="#7c3aed" fillTextColor="#ffffff" fillDuration={0.65}>Ação</Button>`.
- O preenchimento radial é controlado pelo Motion; CSS mantém apenas estrutura, cores padrão, transição de texto e estado visual. Não há fallback concorrente de `:hover` que possa preencher instantaneamente antes da animação.
- Foco por teclado continua centralizado, controles desabilitados não animam e a duração é zerada quando `prefers-reduced-motion: reduce` está ativo.
- A geometria continua isolada em `src/lib/interactive-fill.js`; `tests/ui/interactive-fill.test.js` cobre geometria, entrada/saída Motion, opções por instância e preferência por movimento reduzido.
- Validar visualmente no Preview: entrada e saída com mouse, interrupção da animação, foco por teclado, variantes do Button, CTAs desktop/mobile/rodapé, ação destrutiva, cores e velocidades personalizadas, além de viewport móvel.


> Documento de continuidade do projeto. Leia antes de sugerir ou realizar alterações. Reúne propósito, decisões, arquitetura planejada, estado implementado, regras de manutenção e limitações. A seção de snapshot ao final é atualizada pelo GitHub Actions.

## Atualização — cache compartilhado do catálogo público (2026-12-02)

- `src/services/public-catalog-store.js` mantém um snapshot em memória compartilhado pelas rotas públicas que usam `usePublicCatalog`. A primeira visita continua exibindo skeleton enquanto os dados são obtidos.
- Ao navegar entre Home, Serviços, Categorias e Detalhe, a página reutiliza imediatamente o último snapshot, sem repetir o skeleton nem disparar novamente duas requisições em cada montagem.
- O cache tem validade de 2 minutos. Quando expira, o conteúdo existente permanece visível enquanto `public.services` e `public.catalog` são revalidados em segundo plano; requisições simultâneas são deduplicadas.
- Se a atualização falhar, os últimos dados válidos são preservados, o estado de erro continua disponível para os avisos existentes e uma nova tentativa pode ocorrer após 30 segundos.
- O cache é somente em memória: atualizar/recarregar a aba inicia uma nova sessão de cache e pode exibir skeleton novamente. Não há persistência em `localStorage` ou `sessionStorage`, para evitar manter catálogo dinâmico indefinidamente.
- A infraestrutura usa `useSyncExternalStore`, sem dependências novas e sem alterar endpoints, Apps Script, Sheets, autenticação ou dados demonstrativos. Os testes da política de cache ficam em `tests/public-catalog/public-catalog-cache.test.js`.

## Atualização — skeleton loading contextual (2026-12-02)

- A branch `feat/skeleton-loading-public` introduz `src/components/ui/skeleton.jsx`, um primitivo reutilizável de shimmer em CSS, sem dependência externa. A animação respeita `prefers-reduced-motion`.
- `src/components/public/catalog-skeletons.jsx` reúne estruturas visuais correspondentes aos cards públicos, à grade de categorias, à seção de categoria em destaque e ao detalhe de serviço.
- Home, catálogo de serviços e categorias substituem mensagens genéricas de espera por grades skeleton que preservam proporções e hierarquia dos cards reais. O detalhe do serviço preserva o layout em duas colunas durante a consulta.
- `CategoryFeaturedServices` e `LocalServiceOverview` exibem skeletons para o painel de destaque, galeria e indicadores enquanto `usePublicCatalog` aguarda `public.services` e `public.catalog`.
- `ServiceImage` diferencia os estados carregando, carregado e erro por URL da imagem. Exibe skeleton até o evento `load`, mantém o placeholder atual para imagem ausente/erro e reinicia visualmente o estado quando a URL muda. O carregamento dos dados da planilha e o download das imagens permanecem estados independentes.
- A PR #62 concluiu a etapa pública. A etapa profissional adiciona um esqueleto para a abertura do módulo lazy-loaded e skeletons para o download de fotos nos cards de serviço, miniaturas privadas e foto do perfil. O retorno `auth.me` já inclui a lista de serviços; por isso, não se mascara uma lista carregada nem estados vazios com um carregamento artificial. A integração de autenticação, Apps Script e planilha permanece inalterada.
- Não instalar HeroUI nem outras dependências. JavaScript/JSX, React 19, Tailwind 4 e o CSS existente são mantidos.
- Estados de erro e vazio continuam usando os componentes atuais; skeletons só aparecem durante carregamento. Os skeletons são decorativos para leitores de tela, com regiões sinalizadas por `role="status"` e `aria-busy`.
- Escopo público: PR #62 (`feat/skeleton-loading-public`) integrada em `dev`. Escopo profissional: branch `feat/skeleton-loading-professional` → PR para `dev`. Não alterar `main` nem fazer merge sem aprovação explícita.

## Atualização — animações locais por componente (2026-12-01)

- A PR #60 substitui o registro global de seletores em `src/hooks/use-public-page-entrance.js` por `src/hooks/use-scroll-reveal.js`, uma infraestrutura compartilhada chamada pelos próprios componentes.
- `src/components/ui/scroll-reveal.jsx` é um wrapper opcional para blocos de página que ainda não justificam um componente dedicado. Cards reutilizáveis, como `HomeFeaturedServiceCard` e `CategoryCard`, controlam a própria entrada com o hook.
- FAQ: cada `FAQItem` possui seu próprio ScrollTrigger e inicia quando seu topo alcança o limite inferior da viewport (`start: "top bottom"`); abrir/fechar o elemento nativo `details` continua independente.
- Cabeçalhos, filtros, métricas e estados de catálogo definem suas próprias entradas no componente que os renderiza. A lista de serviços usa a animação interna do card reutilizável.
- No footer público, o `footer-headline` permanece independente: `TextRevealByWord` começa quando o topo do título alcança 70% da viewport (`offset: ["start 70%", "end 55%"]`) e progride palavra por palavra.
- No footer público, a marca, descrição, CTA e itens legais são marcados com `data-footer-reveal` e animados por tweens GSAP independentes. Todos usam o `footer-headline` como gatilho (`trigger: headline`) e começam em `FOOTER_ITEM_REVEAL_START = "top -32%"`.
- O `footer-directory` possui uma animação separada: seus títulos e links continuam como tweens individuais, mas são excluídos do grupo geral e usam `FOOTER_DIRECTORY_REVEAL_START = "top -60%"`, com o mesmo gatilho `footer-headline`. Assim, o diretório começa depois dos demais elementos do footer. Os dois grupos usam duração de 0,65 s, deslocamento vertical de 22 px, `power2.out`, `once: false` e `toggleActions: "play none none reverse"`. Em ambos, a entrada ocorre em `onEnter`, os estados permanecem estáveis em `onLeave` e `onEnterBack`, e a reversão ocorre em `onLeaveBack`, permitindo repetir a sequência ao descer novamente.
- A configuração de timeline única foi removida. O footer agora possui dois grupos temporais independentes (itens gerais e diretório), cada um com tweens próprios sincronizados ao `footer-headline`, mas com pontos de ativação distintos. A inicialização aplica o estado inicial antes da pintura e respeita `prefers-reduced-motion`; com movimento reduzido, todo o conteúdo permanece visível sem animação.
- `use-scroll-reveal.js` aceita um `triggerRef` opcional para separar o elemento que dispara o ScrollTrigger do elemento que será animado; sem essa opção, mantém o comportamento atual de usar o próprio alvo como gatilho. Todas as entradas respeitam `prefers-reduced-motion`.
- A galeria da apresentação, a composição centro/laterais dos serviços em destaque e o `TextRevealByWord` permanecem como animações especiais próprias; não são substituídos pelo efeito genérico.
- O hook compartilhado respeita `prefers-reduced-motion`, usa `gsap.context().revert()` no cleanup e não adiciona dependências.
- `App.jsx` não procura mais elementos por classes CSS nem controla as animações das rotas. A página mantém a responsabilidade sobre seus próprios blocos.
- Escopo mantido: branch `feat/home-local-text-reveal` → PR #60 → base `dev`. `main` não foi alterada; não fazer merge sem aprovação explícita. Validação visual desktop/mobile continua pendente até confirmação do responsável.

## Atualização vigente — auditoria e consolidação (2026-11-30)

- Base verificada: branch `dev`, commit `1fb6875fe18935c6def209b1a15d9c6b2ec4d15a`; Preview `dpl_DYbjsM9akcGBf3FGiFXVtTJcih8A`, estado `READY`, URL https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app.
- A PR #57 foi integrada à `dev`. O responsável confirmou manualmente que criação e edição de serviços pela modal passaram; não inferir que todos os cenários de foco, descarte, erro e viewport foram cobertos por essa confirmação.
- As PRs #38–#48 ampliaram a apresentação pública, navegação e autenticação; #49–#52 evoluíram o dashboard e gráficos; #53–#57 evoluíram imagens, gestão de serviços e formulário modal.
- A auditoria estática inicial foi registrada em `docs/AUDITORIA_VISUAL_PERFORMANCE_ACESSIBILIDADE.md`. Encontrou bundle inicial único, imagens decorativas pesadas no Hero, CSS extenso e breakpoints fragmentados; LCP/INP/CLS e validação visual por viewport ainda exigem navegador real.
- A revisão técnica iniciou divisão por rota e carregamento sob demanda do dashboard, antecipação da conexão da fonte e tokens semânticos de cor/foco. Conferir os resultados do build no branch e atualizar este registro depois da integração.
- `DESIGN_SYSTEM.md` permanece a referência da linguagem visual atual. A orientação vigente é consolidar o que já está implementado e corrigir inconsistências específicas, sem iniciar outro redesign amplo nem substituir componentes que já estejam consistentes.
- Próximas verificações: build/CI e novo Preview da branch; matriz visual em 320, 360, 390, 768, 1024 e 1440 px; otimização dos PNGs do Hero; teclado/leitor de tela; medição real de Core Web Vitals.
- `main` permanece em `49354a46863d5a5eb36ce32e450b975d4087fe3b`; não habilitar backend ou promover para Production sem decisão explícita.
- O projeto segue acadêmico, com dados fictícios. A POC-04 permanece desabilitada e isolada.


## Atualização — gráficos animados na área profissional (27/11/2026)

- A branch feat/professional-dashboard-motion-charts adiciona GSAP 3.15.1 e Recharts 3.11.2 como dependências de runtime.
- src/components/ui/chart.jsx implementa DonutChart e HorizontalBarChart com Recharts, tooltips customizados, responsividade, destaque interativo da legenda e estados vazios.
- GSAP é usado somente para a entrada do cabeçalho, indicadores, cartões analíticos e painéis das seções; gsap.context é revertido ao navegar ou desmontar.
- Recharts cuida das animações de segmentos e barras. As animações de ambas as bibliotecas são desativadas para prefers-reduced-motion.
- Os gráficos continuam consumindo apenas dados reais da lista de serviços da conta: status, categoria, cidade e imagens ativas. Nenhuma métrica de audiência foi simulada ou criada.
- A coleta de visualizações do perfil/serviço e cliques de contato segue como etapa backend separada; não misturar métricas de engajamento com os atuais indicadores de gestão.
- A integração permanece em branch de feature → PR para dev. Autenticação e validação integrada devem ocorrer somente no deployment fixo de dev. main não deve ser alterada sem autorização explícita.

## Registro histórico — atualização de 2026-11-24

### Situação atual e próxima frente — verificada em 24/11/2026

- A branch `dev` está no commit `d16278c5b6df6df370645b18a05dfb5ea0effe08`. O Preview Vercel associado é `dpl_AfNaMm1WqRFJa3jhhwXhfkgwPUTv`, estado `READY`, URL https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app.
- A Production (`main`) permanece no commit `49354a46863d5a5eb36ce32e450b975d4087fe3b`. Não promover mudanças nem habilitar backend em Production sem decisão explícita.
- As PRs #28 e #29 integraram o catálogo público e a correção da entrega de imagens em `dev`. A integração real de imagens foi validada no Preview em 21/11/2026 com cinco imagens do Drive: HTTP 200 quando elegíveis, HTTP 404 durante pausa e após remoção, e recuperação após republicação. A validação registrada cobre esse fluxo; não equivale a homologação visual completa de todas as páginas.
- Em 24/11/2026, o responsável classificou o design atual como genérico e definiu o redesign visual/UX como próxima frente do projeto. A funcionalidade existente deve ser preservada; a prioridade é criar identidade visual própria, melhor hierarquia e consistência entre homepage, catálogo, categorias, detalhes e área do profissional.
- O plano de trabalho é `docs/PLANO_REDESIGN_INTERFACE.md`; o roadmap foi reorganizado para posicionar o redesign antes da pesquisa com a comunidade. A direção visual ainda não foi escolhida. Não antecipar cores, fontes, referências, estilo ou implementação antes da etapa de diagnóstico e aprovação da direção visual.
- A pesquisa comunitária continua preparada, mas não aplicada. A coleta permanece condicionada à orientação do professor/orientador e será retomada depois do redesign.


- Em 20/11/2026, o responsável esclareceu o contexto acadêmico: o Conecta Local está sendo desenvolvido em um curso Técnico em Informática, e não como Projeto Integrador do curso de ADS da Uniube. Não associar o projeto à Uniube.

> Esta seção registra o estado mais recente conhecido. Consulte os SHAs e os arquivos do branch efetivamente em análise antes de realizar mudanças.

- Em 21/11/2026, a PR #30 integrou em `dev` a sessão compartilhada pelo `AuthProvider`, o estado global de autenticação e o menu da conta com `Minha conta` e `Sair` (merge commit `4696a5039243c7baf300e835973417af6003723c`). Em 23/11/2026, a PR #31 separou os acessos de visitante em `Entrar` e `Criar conta`, com destinos diretos para login/cadastro no desktop e menu móvel (merge commit `3a99eb1650d118ce8ccb20fc3de7b179125e86b7`). O responsável confirmou a validação visual desses dois acessos no Preview de `dev`.
- A Etapa 2 — edição dos dados do perfil — foi integrada em `dev` pela PR #32, merge commit `db31cee401cb47369811a9ca2326a2268e27e51a`. Permite editar nome completo, nome público, WhatsApp, apresentação e cidade principal, com allowlist no gateway, validação/autorização no Apps Script, atualização do AuthProvider e auditoria. Em 23/11/2026, o responsável confirmou que testou e que a edição funcionou no Preview após sincronizar/publicar o Apps Script.
- A Etapa 3 — foto de perfil — foi integrada exclusivamente em `dev` pela PR #33, merge commit `782d8ede22ffcf8f1b3193c70e956715ca701af0`. A CI pós-merge [Validate Home Service #45255089911](https://github.com/kleber-goncalves/home-service/actions/runs/45255089911) concluiu SUCCESS, incluindo os testes de autorização/foto, cliente de upload, ESLint e build. O Preview atualizado ficou READY no deployment `dpl_FhiT8ui3hTvyKfgrjYezGf7qL364`, commit `a16fc2ad52236c293d54927b73e3a300240cc645`, no alias fixo de `dev`. A foto usa o transporte retomável existente, mas reserva a imagem pelo profissional e grava `IMAGENS` com `id_profissional` preenchido e `id_servico` vazio. O arquivo fica privado no Google Drive; a entrega passa por `/api/public-images?id=<imageId>` e o Apps Script revalida registro e conta ativos. Upload, substituição, remoção, sessão e avatar do cabeçalho estão implementados. **Validação manual concluída em 23/11/2026:** após sincronizar o `apps-script/conecta-local/Code.gs` e publicar nova versão da implantação Web App existente, o responsável confirmou que os testes no Preview passaram. `main` permanece inalterada em `49354a46863d5a5eb36ce32e450b975d4087fe3`.
- Em 24/11/2026, a Etapa 4 — alteração de e-mail — foi integrada exclusivamente em `dev` pela PR #34, merge commit `9aa91e089b689602dd5fd6743bab10f95f7175cf`. O gateway revalida a senha atual com Argon2id; o Apps Script verifica sessão, papel, unicidade e reserva do novo endereço, grava um código com HMAC vinculado ao usuário e destino, validade de 10 minutos, cinco tentativas e intervalo mínimo de 60 segundos. O e-mail atual só é substituído após confirmação; em seguida, todas as sessões são revogadas e o login é exigido novamente. A interface mostra o código apenas como demonstração e informa que nenhum e-mail real é enviado. A validação completa da PR passou em [Validate Home Service #45434385314](https://github.com/kleber-goncalves/home-service/actions/runs/45434385314), incluindo autorização/Apps Script, gateway, lint, registro de ocorrências e build; a CI pós-merge [#45434598519](https://github.com/kleber-goncalves/home-service/actions/runs/45434598519) também concluiu SUCCESS. **Validação manual integrada concluída em 24/11/2026:** após sincronizar/publicar o Apps Script, o responsável confirmou que os testes da alteração de e-mail passaram no Preview de `dev`. Deployment verificado: `dpl_4jh3WSBqjU2hFSrFG2KuDUTAzWoe`, READY, commit `4e416702083750e599588db22ac6a1be4723361c`. A confirmação é demonstrativa e não envia e-mails reais. `main` permanece inalterada.
- O ambiente conectado ao Apps Script/Sheets permanece restrito ao Preview fixo da branch `dev`. A branch `feat/*` não recebe as variáveis secretas de Preview. Como o código da pasta `apps-script/conecta-local/Code.gs` não se sincroniza automaticamente com a implantação Web App do Google, após a integração da etapa será necessário sincronizar o arquivo e publicar nova versão do Apps Script antes dos testes manuais no Preview de `dev`. Não duplicar nem ampliar escopo dos segredos para testar branches de feature.
- O PR #15 (`feat/prototipo-demo-profissional` → `dev`) foi integrado em 16/11/2026. O protótipo funcional com cadastro, confirmação demonstrativa, login, sessão, perfil, criação/pausa/publicação de serviços e persistência no Google Sheets está na branch `dev`.
- Em 20/11/2026, após as integrações das PRs #16, #17 e #14, o responsável confirmou ter repetido os testes do fluxo principal no Preview atualizado de `dev` e informou que a demonstração está funcionando. O histórico anterior de validação do PR #15 permanece registrado em 16/11; a confirmação mais recente é a referência funcional para a continuidade.
- O PR #16 integrou as classes `Usuario`, `Profissional` e `Servico` em `server/domain-entities.js`, com testes em `tests/loo/domain-entities.test.js` (`npm run test:loo`). O PR #17 corrigiu a composição da vitrine para manter os serviços de exemplo junto aos serviços cadastrados.
- O PR #18 adicionou `docs/PROJETO_INTEGRADOR_CONECTA_LOCAL.md`. O PR #19 integrou `dev` em `main`.
- O PR #19 sincronizou o núcleo do protótipo de `dev` com `main` por fast-forward, sem force push. Depois, o PR #20 atualizou quatro documentos em `dev`; em 20/11, a PR #14 adicionou à `dev` a POC-04 independente e desabilitada. `main` permanece em `49354a46863d5a5eb36ce32e450b975d4087fe3b`; portanto, o núcleo funcional da demonstração permanece alinhado, enquanto os arquivos exclusivos da POC-04 e as atualizações documentais estão somente em `dev`.
- A PR #23 concluiu o ciclo de vida dos serviços em `dev` (edição e remoção lógica). Em 20/11/2026, após a sincronização do Apps Script e a publicação da implantação Web App existente, o responsável confirmou que os testes manuais passaram no Preview fixo da branch `dev`; o deployment `dpl_FT5dFsPzB6B1phwGywur4ewjRkZS` está `READY` no commit `e6d231c`. `main` permanece inalterada.
- A PR #25 (`feat/service-city-coverage`) integrou a Etapa 3 exclusivamente em `dev` em 20/11/2026, pelo merge commit `5003604a51def9bdf58df9845d36c2ec75a4452e`. A CI do merge (#44820409487) concluiu SUCCESS, e o Preview fixo de `dev` ficou READY no deployment `dpl_4n5E7JLaUQPHezVk8ymGRXZSS7Bx` (commit de código do merge). A implementação usa `SERVICO_CIDADES` para associar múltiplos municípios por serviço, preserva fallback dos serviços antigos, alinha filtros de categoria e sugere cidades ativas. Em 20/11/2026, o responsável confirmou a sincronização/publicação do Apps Script real e informou que os testes manuais passaram: a edição de um serviço existente atualizou `SERVICO_CIDADES`; a homepage encontrou o serviço pela cidade original; e a associação temporária do mesmo serviço a duas cidades permitiu encontrá-lo nas duas localidades. A validação funcional principal da Etapa 3 está concluída com base nesse relato. **Limpeza concluída:** o responsável confirmou a remoção da cidade temporária e de seus vínculos em `SERVICO_CIDADES`; apenas a cidade original permanece na planilha, com os registros permanentes preservados. `main` permanece inalterada em `49354a46863d5a5eb36ce32e450b975d4087fe3b`.
- A PR #26 (`feat/drive-image-upload`) integrou a Etapa 4 exclusivamente em `dev` em 20/11/2026 (horário local), pelo merge commit `6dab42ba291008a20a490542dcaf28c6c439c7d2`. A CI pós-merge #44850407547 concluiu SUCCESS com auditoria, POC-01/02/03/04, autorização, testes de imagens, LOO, ocorrências, ESLint e build; o workflow AI Context #44850407640 também concluiu SUCCESS. O Preview de `dev` ficou READY no deployment `dpl_Bqwfwchf4vpH1LKLBFte2Y1yav9Y`. O responsável confirmou a validação manual principal no Preview com Apps Script, Sheets e Drive reais de teste. `main` permanece inalterada em `49354a46863d5a5eb36ce32e450b975d4087fe3b`; Production continua sem backend.
- As variáveis `CONECTA_LOCAL_APPS_SCRIPT_URL`, `CONECTA_LOCAL_ALLOWED_ORIGIN` e `CONECTA_LOCAL_HMAC_SECRET` estão configuradas no Vercel Preview com restrição explícita `gitBranch: dev`; seus valores são secretos e não devem ser lidos, copiados para documentação ou compartilhados. Deploys de outras branches, inclusive `feat/*`, não têm conexão automática com Apps Script/Sheets. O ambiente conectado à planilha é exclusivamente o Preview fixo de `dev`: https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app. Não duplicar nem ampliar o escopo dos segredos para facilitar testes de branch. Production permanece sem variáveis de backend.
- Em 21/11/2026, a Etapa 5 foi integrada em `dev` pela PR #28 (merge commit `22ba720c6fdd22f3bef4cc5b29963279c5119ff9`) e corrigida pela PR #29 (`fix: corrigir imagens públicas e restaurar seções da homepage`), integrada exclusivamente em `dev` pelo merge commit `77e88be6d9d20151a178f7fe31ea76509299becb`. A validação pós-merge `Validate Home Service` [#44937440114](https://github.com/kleber-goncalves/home-service/actions/runs/44937440114) e o workflow `AI Context — Synchronize` [#44937440122](https://github.com/kleber-goncalves/home-service/actions/runs/44937440122) concluíram SUCCESS. O responsável sincronizou o `apps-script/conecta-local/Code.gs` com o projeto Apps Script existente e atualizou sua implantação Web App. No Preview fixo de `dev`, confirmou que as cinco imagens reais do serviço de teste `Aparar grama` carregam; ao pausar o serviço, as cinco retornam HTTP 404; ao republicá-lo, as cinco voltam a HTTP 200 com MIME e conteúdo de imagem; após remover uma imagem, seu ID antigo retorna 404 e desaparece do catálogo, enquanto as outras quatro continuam acessíveis. A implantação Vercel verificada ficou READY em `dpl_3me1dDL9tjaeQveKPFx8YXYfrDm3`, no commit `cf0e932b854a48e67c0d69e84136bbae1e40f189`, acessível pelo alias Preview fixo. `main` permanece em `49354a46863d5a5eb36ce32e450b975d4087fe3b`.
- O gateway em `api/app.js` → `server/app-gateway.js` bloqueia as operações de negócio fora de Vercel Preview. Production permanece como vitrine pública, conforme decisão do responsável pelo projeto.
- O Apps Script de negócio está em `apps-script/conecta-local/Code.gs`. O fluxo operacional atual utiliza dez abas do Sheets: `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CATEGORIAS`, `CIDADES`, `SERVICOS`, `SERVICO_CIDADES`, `IMAGENS` e `AUDITORIA`. A modelagem aprovada contempla 12 abas; `CONTROLE_AUTENTICACAO` e `DENUNCIAS` ainda não têm fluxo operacional implementado.
- Argon2id (`hash-wasm@4.13.0`) e comparação de hash por `timingSafeEqual` estão integrados no gateway do protótipo. Isso atende à demonstração acadêmica, não constitui auditoria independente ou aprovação para produção.
- A POC-04 foi integrada à branch `dev` pela PR #14 em 20/11/2026 (merge commit `adb51e2f1de8b9d47fb59205938b3e33e21739a1`), mas continua independente do login principal e desabilitada. Os ensaios sintéticos foram concluídos; os recursos temporários, nonces, segredo Apps Script e variáveis Vercel exclusivas foram limpos. A revisão estática identificou dois bloqueios para qualquer reativação: leitura de corpos/respostas limitada somente após leitura integral e ausência de rate limiting/limite de emissão. O responsável aceitou manter esses pontos como limitações documentadas deste ciclo; não reativar nem conectar a POC ao login principal. Falhas reais de infraestrutura e testes de carga não foram executados. Consultar `docs/POC_04_SESSOES.md`.
- A pesquisa comunitária do Conecta Local está em preparação. Os questionários preliminares para moradores e profissionais estão em `PESQUISA_COMUNIDADE.md`; as orientações de aplicação e análise estão em `docs/GUIA_APLICACAO_PESQUISA_COMUNIDADE.md`; o roteiro detalhado existente permanece em `docs/ROTEIRO_PESQUISA_EXPLORATORIA.md`. Em 20/11/2026, os instrumentos ainda aguardam revisão do professor/orientador; coleta e análise não foram iniciadas/confirmadas. Não fabricar resultados nem iniciar a aplicação antes de confirmar os procedimentos acadêmicos e de participação voluntária.
- Usar somente dados fictícios. Não configurar backend em Production nesta etapa.

- A Etapa 4 (imagens no Google Drive) foi concluída no escopo do MVP e integrada exclusivamente em `dev` pela PR #26, merge commit `6dab42ba291008a20a490542dcaf28c6c439c7d2`. A CI pós-merge [Validate Home Service #44850407547](https://github.com/kleber-goncalves/home-service/actions/runs/44850407547) concluiu SUCCESS; a sincronização automática de contexto [#44850407640](https://github.com/kleber-goncalves/home-service/actions/runs/44850407640) também passou. O deployment Preview de `dev` `dpl_Bqwfwchf4vpH1LKLBFte2Y1yav9Y` ficou READY no commit de merge, em https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app. A integração usa upload retomável em blocos de 1 MiB pela rota Vercel `/api/images`, HMAC servidor-servidor e Apps Script; a URI de sessão do Drive permanece no Apps Script. O fluxo operacional grava metadados em `IMAGENS`, eventos em `AUDITORIA` e aplica permissões por arquivo: serviço publicado/conta ativa permite acesso por link; serviço pausado, removido ou inelegível restringe os arquivos. Limite: até 5 imagens ativas por serviço, JPG/JPEG/PNG/WebP, 5.000.000 bytes cada. O responsável confirmou no Preview dois uploads reais, remoção lógica com auditoria e acesso restrito no Drive, bloqueio da sexta imagem ativa e sincronização de permissões ao pausar e republicar. A validação manual principal está concluída; não foram reportados como ensaiados manualmente nesta rodada os testes individuais de todos os formatos, interrupção deliberada de blocos ou falha forçada entre Drive e Sheets. `main` e Production permanecem inalteradas e sem backend habilitado. O plano Vercel é Hobby; não fazer upgrade nem alterar billing para habilitar o beta de corpo 20 MiB. Preservar os limites dos endpoints JSON atuais e não promover o Preview para Production sem decisão e revisão específicas.

- A entrega pública de imagens em `dev` não expõe o token OAuth ao navegador: `server/public-image-gateway.js` chama `public.image.resolve` por HMAC interno e transmite o conteúdo binário do Drive. O Apps Script revalida, a cada requisição, se a imagem está ativa, o serviço está publicado, o usuário está ativo e MIME/tamanho correspondem aos metadados. O mapeamento frontend usa URLs same-origin `/api/public-images?id=<imageId>`. **Validação manual integrada — PASS em 21/11/2026:** no Preview real com Apps Script, Sheets e Drive, cinco imagens JPEG/PNG foram entregues com HTTP 200; a pausa bloqueou 5/5 com HTTP 404; a republicação recuperou 5/5 com HTTP 200; a remoção de uma imagem fez o ID antigo retornar HTTP 404 e sumir de `public.services`, sem afetar as outras quatro. A validação foi executada pelo responsável e não constitui auditoria independente, teste de carga ou aprovação para Production.

## 1. Instruções para a IA que assumir o projeto

1. Leia este documento por inteiro antes de propor mudanças, especialmente em uma conversa nova.
2. Confirme a branch, o commit e o estado atual do repositório. O snapshot registra a revisão usada na última sincronização; commits posteriores podem existir.
3. Trate o código da branch em análise como fonte de verdade para o comportamento implementado. A documentação fornece contexto, mas pode ficar desatualizada.
4. Diferencie explicitamente **implementado**, **decisão funcional aprovada**, **validação técnica pendente** e **planejado**. Não apresente ideias futuras como funcionalidades prontas.
5. O projeto utiliza JavaScript e JSX. Não introduza TypeScript sem solicitação explícita.
6. Faça mudanças pequenas, coesas e proporcionais ao problema. Evite dependências, abstrações, serviços ou infraestrutura sem necessidade demonstrável.
7. Respeite o prazo e a finalidade acadêmica. Priorize um MVP funcional; não replique a complexidade de marketplaces comerciais grandes.
8. Preserve responsividade, HTML semântico, acessibilidade, navegação por teclado, contraste e preferência por movimento reduzido.
9. Antes de alterar uma área, leia os arquivos relacionados e verifique impactos em navegação, dados, segurança, desempenho e publicação.
10. Não declare lint, testes, build, Actions ou deploy aprovados sem executar os comandos ou consultar os resultados correspondentes. Diferencie validação automatizada de inspeção manual.
11. Quando uma mudança alterar comportamento, arquitetura, regras do produto, segurança ou publicação, atualize a seção narrativa pertinente deste arquivo no mesmo trabalho.
12. Não edite manualmente o conteúdo entre os marcadores de snapshot automatizado. Ele é gerado por `scripts/update-ai-context.mjs`.
13. Nunca inclua chaves, tokens, senhas, cookies, credenciais, valores de arquivos `.env`, dados pessoais ou informações privadas neste documento.
14. Não assuma que a arquitetura planejada já está integrada. Confirme a existência dos arquivos, planilhas, scripts, serviços e variáveis no código antes de descrevê-los como ativos.
15. Consulte também `README.md`, `docs/REGISTRO_DE_OCORRENCIAS.md` e `docs/ESPECIFICACAO_MVP.md`. A especificação consolidou decisões funcionais, mas ainda contém bloqueios de validação técnica; nenhum desses documentos substitui a descrição do estado atual.
16. Não faça testes de segurança intrusivos em sistemas, contas, planilhas ou arquivos reais sem autorização explícita. Prefira desenvolvimento local, Preview autorizado e dados sintéticos.

## 2. Identidade e propósito

- **Nome do produto:** Conecta Local.
- **Nome do repositório:** `home-service`.
- **Repositório:** https://github.com/kleber-goncalves/home-service
- **Deploy informado:** https://home-service-blush.vercel.app/
- **Tipo:** plataforma web regional de divulgação e descoberta de serviços.
- **Finalidade:** projeto acadêmico de desenvolvimento web realizado no contexto de um curso Técnico em Informática, com possibilidade de evolução após a entrega. O responsável esclareceu em 20/11/2026 que este projeto não pertence ao curso de Análise e Desenvolvimento de Sistemas da Uniube; não atribuir a ele essa instituição ou curso.
- **Públicos:** pessoas que procuram serviços locais; profissionais autônomos e pequenos empreendedores; administradores da plataforma.
- **Objetivo:** facilitar a divulgação de serviços por profissionais e permitir que moradores encontrem opções na própria região.
- **Jornada pública pretendida:** **PESQUISAR → DESCOBRIR → CONHECER → ENTRAR EM CONTATO**.

A plataforma será uma vitrine regional organizada, não um sistema de pagamentos ou contratação complexa. O contato será direto com o profissional, principalmente pelo WhatsApp público informado.

## 3. Problema e escopo do produto

### 3.1. Problema a investigar

Hipótese inicial: profissionais autônomos e pequenos empreendedores podem ter dificuldade para divulgar seus serviços e alcançar novos clientes; moradores podem ter dificuldade para localizar profissionais e conhecer os serviços disponíveis na região.

Essa hipótese ainda deve ser validada com pesquisa de campo, se possível. Não apresentar os requisitos como necessidades locais comprovadas sem evidências.

### 3.2. Áreas previstas

Estas áreas são decisões de produto, não funcionalidades implementadas.

**Área pública**
- Busca textual por nome do serviço, nome público do profissional e descrição.
- Filtros por categoria, cidade e bairro/região.
- Ordenação por relevância e data de publicação mais recente.
- Listagem, detalhes do serviço e perfil público.
- Contato direto pelo WhatsApp informado.
- Sem login para pesquisar e visualizar serviços.

**Painel do profissional**
- Cadastro com e-mail e senha próprios, confirmação demonstrativa e login.
- Manutenção do perfil.
- Cadastro, edição, pausa, reativação e remoção dos próprios serviços.
- Gestão de imagens e consulta do estado de publicação.
- Recuperação e alteração de senha; alteração de e-mail com confirmação.

**Painel administrativo**
- Gestão de profissionais, serviços, categorias e cidades.
- Análise de denúncias.
- Suspensão/reativação de profissionais e serviços.
- Consulta de auditoria.

### 3.3. Escopo e finalidade da demonstração

O projeto será uma **demonstração acadêmica com dados fictícios**, simulando fluxos coerentes com um sistema real. Não deve receber credenciais ou dados pessoais reais e não está aprovado para operação pública de produção.

O backend planejado continua sendo Google Apps Script, com Google Sheets para dados e Drive para imagens. A decisão funcional é não usar Firebase ou outro provedor de autenticação nesta demonstração; cadastro e login próprios deverão ser avaliados em prova de conceito no Apps Script.

A confirmação de e-mail e a recuperação de senha serão simuladas na interface, com códigos demonstrativos e sem envio real nesta etapa. O projeto poderá ativar envio real futuramente, após revisar as permissões e quotas do Apps Script/MailApp.

Não incluir pagamentos, contratação, contratos, agendamento, chat interno, avaliações, favoritos, geolocalização em tempo real ou aplicativo nativo no MVP.

O levantamento funcional está consolidado em `docs/ESPECIFICACAO_MVP.md` v0.4, e a modelagem lógica/física está em `docs/MODELAGEM_DADOS.md`. O protótipo de autenticação e gestão de serviços foi implementado e validado no Preview com dados fictícios; isso não equivale a liberação para produção. Requisitos adicionais ainda não implementados permanecem no backlog.

## 4. Estado atual do repositório

**Registro histórico — estado em 21/11/2026:** esta seção documenta o estágio em que as PRs #28 e #29 haviam integrado a Etapa 5. Não representa o estado atual; use a seção 'Estado consolidado do projeto — 14/12/2026' no início deste arquivo como referência vigente. A `main` permanece no release público `49354a46863d5a5eb36ce32e450b975d4087fe3b`.

### Implementado e integrado

- A linha de base anterior à Etapa 5 concentrava a homepage em `src/pages/HomePage.jsx`, misturava serviços públicos e exemplos locais e não possuía catálogo e detalhe em rotas próprias; esse diagnóstico histórico foi tratado pelas PRs #28 e #29.
- **Etapa 5 integrada em `dev` pelas PRs #28 e #29:** implementadas as rotas `/`, `/servicos`, `/categorias` e `/servicos/:serviceId`; homepage com serviços reais e exemplos ilustrativos em seções distintas; catálogo com filtros por texto/categoria/cidade; categorias ativas; detalhe com galeria e WhatsApp; cartão reutilizável com imagem principal e indicador `+N fotos`; seções `FAQSection`, `PopularServices` e `AboutSection` restauradas.
- A API Apps Script `public.services` retorna os metadados das imagens ativas em `images[]`; a camada de catálogo preserva a coleção, e a entrega ao navegador usa o gateway same-origin `/api/public-images?id=<imageId>`. A galeria suporta até cinco imagens por serviço.
- Os cinco exemplos ilustrativos aparecem sempre em seção própria, identificada como exemplos, mesmo quando há serviços publicados; não entram em `/servicos`, na busca, nos filtros ou na contagem de cadastros reais.
- Cadastro, confirmação de código demonstrativo, login, sessão, atualização do perfil, criação, edição, pausa/publicação e remoção lógica de serviços, além da consulta pública, implementados em `src/pages/AuthDemoPage.jsx`, `src/services/app-api.js`, `api/app.js` e `server/app-gateway.js`.
- Em 20/11/2026, o responsável informou que repetiu os testes do fluxo funcional no Preview atualizado de `dev`, após as integrações das PRs #16 e #17, e confirmou o funcionamento correto. O fluxo inclui catálogo, cadastro/ativação demonstrativa, persistência em Sheets, login/restauração de sessão, criação, pausa/publicação, vitrine e logout, com dados fictícios.
- O Apps Script de negócio está em `apps-script/conecta-local/Code.gs`; utiliza operacionalmente as abas `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CATEGORIAS`, `CIDADES`, `SERVICOS`, `SERVICO_CIDADES`, `IMAGENS` e `AUDITORIA`.
- O gateway aplica Argon2id (`hash-wasm@4.13.0`), comparação resistente a diferenças de tempo, cookie `HttpOnly; Secure; SameSite=Strict`, CSRF, HMAC servidor-servidor, validação de Origin e bloqueio fora de Preview.
- POC-01 (#10), POC-02 (#11) e POC-03 (#12) estão integradas a `dev`; documentação específica em `docs/POC_01_COMUNICACAO.md`, `docs/POC_02_ASSINATURA_GATEWAY.md` e `docs/POC_03_ARMAZENAMENTO_SENHAS.md`.
- PR #16 integrou LOO em JavaScript no gateway: `Usuario`, `Profissional` e `Servico`, com testes `npm run test:loo` e documentação em `docs/LOO_ORIENTACAO_OBJETOS.md`.
- PR #17 manteve os serviços de exemplo na homepage quando existem serviços persistidos.
- PR #18 adicionou o relatório integrador em `docs/PROJETO_INTEGRADOR_CONECTA_LOCAL.md`.
- PR #19 integrou `dev` em `main`. A sincronização posterior de `dev` para o SHA de `main` foi fast-forward, sem force push.

### Ambientes e limites

- **Preview de `dev`:** ambiente da demonstração funcional; as variáveis `CONECTA_LOCAL_*` estão escopadas para Preview. Não registrar seus valores.
- **Production (`main`):** vitrine pública. O gateway retorna `APP_DEMO_DISABLED` fora de `preview`; não há variáveis Production do backend e não se deve habilitá-lo nesta etapa.
- O projeto é acadêmico e utiliza somente dados fictícios. Não inserir credenciais ou dados pessoais reais.
- A modelagem prevê 12 abas/entidades; dez são utilizadas operacionalmente pelo backend de negócio. `CONTROLE_AUTENTICACAO` e `DENUNCIAS` ainda não têm fluxos operacionais.
- Ainda não implementados: recuperação/alteração de senha ou e-mail, painel administrativo, denúncias/moderação e gestão administrativa de categorias/cidades.
- A POC-04 está integrada à `dev` pela PR #14, mas sua rota independente permanece desabilitada. Os ensaios sintéticos foram concluídos e os recursos/segredos exclusivos foram limpos. Dois itens de hardening ainda impedem qualquer reativação: limite de leitura aplicado durante consumo de stream e rate limiting/limite de emissão. Não conectar a POC ao fluxo principal. Falhas reais de infraestrutura e testes de carga não foram executados. Ver `docs/POC_04_SESSOES.md`.

### Etapa 1 — Autorização e integridade (validação técnica concluída em 20/11/2026)

- A PR #22 (`feat/authorization-integrity`) foi integrada exclusivamente em `dev` em 20/11/2026 pelo merge commit `1bf55488539c5e4874573f77737827c1089504cc`. `main` e Production não foram alteradas.
- O gateway reduz o payload de `profile.update` aos campos editáveis permitidos e deriva o token de sessão do cookie; `service.listMine` encaminha somente o token derivado.
- O Apps Script usa `appRequireProfessionalSession_` para exigir o papel confiável `professional` nas operações de atualização de perfil, listagem, criação e alteração de estado de serviços. Papel diferente recebe `ROLE_FORBIDDEN` (HTTP 403); o papel enviado pelo navegador é ignorado.
- A identidade é derivada da sessão validada, o perfil é resolvido pelo usuário confiável e a propriedade do serviço é verificada no backend.
- `tests/authorization/apps-script.test.js` executa o `apps-script/conecta-local/Code.gs` real em Node/VM com duas contas, perfis, sessões e serviços sintéticos, usando mocks de Sheets, Properties e LockService.
- `tests/authorization/gateway.test.js` verifica sanitização dos payloads e bloqueio de `session.create` na allowlist pública do navegador.
- O workflow `Validate Home Service` inclui `npm run test:authorization`. A execução final #44797635404 concluiu **SUCCESS** no head exato da PR `54142fca94b71e72b19cee7dbaae2d6467db4dd0`; a suíte de autorização teve **17 PASS e 0 FAIL** (12 Apps Script e 5 gateway), e todas as etapas do job passaram.
- **Validação manual de propriedade — PASS:** A tentou alterar o serviço fictício de B no Preview de `dev`. A API retornou HTTP 404/`SERVICE_NOT_FOUND`; o serviço de B permaneceu `published` em `SERVICOS` e não houve evento de sucesso indevido em `AUDITORIA`.
- **Validação manual do papel — PASS:** depois de sincronizar e publicar uma nova versão do Apps Script real, A teve seu papel fictício alterado temporariamente para `admin` e tentou pausar um serviço próprio. A API retornou HTTP 403/`ROLE_FORBIDDEN`; `ultima_atividade_em` não mudou, o serviço permaneceu `published` e a auditoria permaneceu intacta, sem sucesso indevido.
- A tentativa anterior à sincronização do Apps Script havia retornado HTTP 200, evidenciando que o Web App publicado estava atrás do código versionado em GitHub. Após sincronizar `apps-script/conecta-local/Code.gs` e atualizar a implantação Web App existente, o mesmo cenário retornou o bloqueio esperado.
- **Limite:** o harness automatizado simula Sheets, Properties e LockService; não demonstra quotas, indisponibilidades ou falhas reais desses serviços. A atualização do registro de negócio e a escrita de auditoria continuam separadas; não declarar atomicidade. Considerar essa investigação na POC-05 somente se for proporcional ao objetivo acadêmico.
- **Limpeza da conta de teste:** o responsável confirmou que o papel da conta fictícia A foi restaurado para `professional` após o teste temporário com `admin`.


### Etapa 2 — Ciclo de vida dos serviços (concluída em 20/11/2026)

- A PR #23 (`feat/service-lifecycle`) foi integrada exclusivamente em `dev` em 20/11/2026 pelo merge commit `0f9e887347444deb1307e65d127d969e595c81ed`. `main` e Production não foram alteradas.
- As ações protegidas `service.update` e `service.remove` estão integradas no gateway e em `apps-script/conecta-local/Code.gs`; ambas exigem sessão, CSRF e papel confiável `professional`.
- `service.update` permite editar nome, categoria e descrição; o backend deriva o proprietário da sessão e rejeita mass assignment de proprietário, papel, status, preço e timestamps.
- `service.remove` realiza remoção lógica: define `SERVICOS.status = removed`, preserva a linha e registra a ação em `AUDITORIA`.
- Serviços `suspended` e `removed` não podem ser editados/removidos pelo profissional nem reativados por `service.setStatus`. A edição preserva status, proprietário, preço, `criado_em` e `publicado_em`; categoria inativa já associada pode ser mantida, mas não selecionada para nova associação.
- A interface em `src/pages/AuthDemoPage.jsx` reutiliza o formulário para criação/edição, apresenta os estados do serviço e solicita confirmação antes da remoção.
- **CI — PASS:** a execução do workflow no merge commit `0f9e887347444deb1307e65d127d969e595c81ed`, run [#44812170065](https://github.com/kleber-goncalves/home-service/actions/runs/44812170065), concluiu com sucesso. Foram aprovados POC-01 (12/12), POC-02 (20/20), POC-03 (26/26), POC-04 (33/33), autorização/ownership (22/22), LOO (7/7), auditoria de dependências de produção, registro de ocorrências, ESLint e build.
- **Apps Script real:** após o merge, o responsável confirmou que sincronizou `apps-script/conecta-local/Code.gs` e publicou uma nova versão na implantação Web App existente, preservando a implantação e suas configurações.
- **Preview e validação manual — PASS em 20/11/2026:** o deployment `dpl_FT5dFsPzB6B1phwGywur4ewjRkZS` ficou `READY` no commit `e6d231ce5cc978338bce23010d2003c7f551fd7c`. O alias fixo de `dev` (`https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app/`) foi conferido e aponta para esse deployment. O responsável confirmou que executou os testes manuais da etapa nesse ambiente e que todos passaram.
- **Limites:** o harness automatizado usa mocks para Sheets/Properties/LockService; a confirmação manual é específica aos cenários executados pelo responsável. A gravação do registro de serviço e a escrita de auditoria continuam separadas; não declarar atomicidade. Manter dados fictícios e backend restrito ao Preview.

### Etapa 3 — Descoberta por cidade e categoria (concluída em 20/11/2026)

- A PR #25 (`feat/service-city-coverage`) foi integrada em `dev` em 20/11/2026 pelo merge commit `5003604a51def9bdf58df9845d36c2ec75a4452e`. Não alterou `main` ou Production.
- O Apps Script no repositório lê e grava a relação `SERVICO_CIDADES` para associar um serviço a um ou mais municípios. A criação exige pelo menos uma cidade ativa; IDs inexistentes, duplicados e cidades inativas em novas associações são recusados.
- Na edição, vínculos já existentes com cidades posteriormente inativadas podem ser preservados; não é permitido criar novas associações com cidades inativas.
- Serviços legados sem linhas em `SERVICO_CIDADES` continuam usando a cidade principal do profissional como fallback até serem editados. A edição passa então a gravar os vínculos do próprio serviço.
- `service.listMine` e `public.services` retornam `cityIds` e `cities`; a busca textual da homepage usa a lista de municípios atendidos e oferece sugestões do catálogo ativo `CIDADES` pelo `datalist` do campo de localidade.
- O catálogo público mantém serviços publicados quando sua categoria é posteriormente inativada. Categorias ativas continuam sendo a fonte dos filtros dinâmicos quando há serviços persistidos; os rótulos dos cartões ilustrativos foram alinhados à taxonomia inicial de `CATEGORIAS`.
- O formulário do profissional permite marcar múltiplos municípios na criação/edição. A cidade principal é sugerida por padrão somente quando ainda está ativa.
- Testes em `tests/authorization/apps-script.test.js` cobrem fallback legado, múltiplas cidades, lista vazia/duplicada/inativa, substituição de vínculos e catálogo após inativação de categoria. Gateway e entidade também validam o contrato `cityIds`.
- **CI — PASS:** workflow no merge commit, run [#44820409487](https://github.com/kleber-goncalves/home-service/actions/runs/44820409487), concluiu SUCCESS; passaram auditoria bloqueante de dependências de produção, POC-01/02/03/04, autorização/ownership, LOO, registro de ocorrências, ESLint e build.
- **Preview — READY:** deployment `dpl_4n5E7JLaUQPHezVk8ymGRXZSS7Bx` está pronto para o commit `5003604a51def9bdf58df9845d36c2ec75a4452e`; o alias fixo `https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app/` aponta para ele.
- **Validação real — PASS:** o responsável confirmou a sincronização de `apps-script/conecta-local/Code.gs` e a publicação de nova versão na implantação Web App existente. No Preview, confirmou que a edição de um serviço atualizou `SERVICO_CIDADES`, que o serviço continuou encontrável pela cidade original e que a associação temporária a uma segunda cidade permitiu encontrá-lo nas duas localidades. A cidade temporária e seus vínculos foram removidos após o ensaio; somente a cidade original permaneceu. Esses resultados são validação manual relatada pelo responsável, não auditoria independente.
- **Limites:** operações em `SERVICOS`, `SERVICO_CIDADES` e `AUDITORIA` não são uma transação atômica. Não declarar atomicidade nem habilitar backend em Production.



### Etapa 5 — Catálogo público, navegação e apresentação de imagens

**Status em 21/11/2026: integrada e validada funcionalmente em `dev`.** A PR #28 integrou o catálogo e a navegação; a PR #29 corrigiu a entrega das imagens reais, manteve os exemplos ilustrativos visíveis em seção independente e restaurou as seções institucionais da homepage. PR #29: [#29](https://github.com/kleber-goncalves/home-service/pull/29), merge commit `77e88be6d9d20151a178f7fe31ea76509299becb`.

**Implementado em `dev`:**
- Rotas públicas `/`, `/servicos`, `/categorias` e `/servicos/:serviceId`, com histórico, navegação por URL direta e compatibilidade com `?auth=demo` e `?poc=01`.
- Homepage com serviços publicados reais e exemplos ilustrativos sempre apresentados em seções separadas; seções `FAQSection`, `PopularServices` e `AboutSection` restauradas.
- Catálogo com pesquisa textual, filtros por categoria/cidade, contador, limpeza de filtros e parâmetros refletidos na URL.
- Página de categorias ativas e detalhe do serviço com galeria de até cinco imagens, miniaturas, controle anterior/próxima, contador, cidades atendidas e contato WhatsApp.
- Modelo público preserva `images[]` ordenada, `categoryId`, IDs e cidades. O cartão apresenta a imagem principal e quantidade de fotos adicionais; imagem ausente/quebrada usa placeholder neutro.
- A entrega das imagens usa a Function Vercel `api/public-images.js`, o gateway `server/public-image-gateway.js` e a ação Apps Script HMAC `public.image.resolve`. O navegador recebe conteúdo binário por URL same-origin; token OAuth e ID do arquivo Drive permanecem no servidor.
- A elegibilidade é revalidada a cada requisição: imagem ativa, serviço publicado, conta de usuário ativa e metadados MIME/tamanho coerentes com o arquivo Drive. O endpoint opera somente no Preview e recusa requisições cross-site.

**Validação automatizada e implantação:**
- Validate Home Service no merge commit da PR #29, [run #44937440114](https://github.com/kleber-goncalves/home-service/actions/runs/44937440114): SUCCESS.
- AI Context — Synchronize, [run #44937440122](https://github.com/kleber-goncalves/home-service/actions/runs/44937440122): SUCCESS.
- Preview fixo de `dev`: deployment `dpl_3me1dDL9tjaeQveKPFx8YXYfrDm3`, READY no commit `cf0e932b854a48e67c0d69e84136bbae1e40f189`; alias `https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app`. Esse ambiente mantém as variáveis conectadas ao Apps Script/Sheets restritas à branch `dev`.

**Validação manual integrada — PASS, executada pelo responsável em 21/11/2026:**
- O responsável sincronizou o `apps-script/conecta-local/Code.gs` atualizado com o projeto Apps Script existente e atualizou a implantação Web App utilizada pelo Preview.
- A consulta `public.services` retornou cinco imagens do serviço de teste `Aparar grama`: três JPEG e duas PNG, com metadados de MIME/tamanho.
- Com o serviço publicado, as cinco imagens foram entregues pelo gateway: HTTP 200, Content-Type de imagem e corpo binário não vazio.
- Após pausar o serviço, as cinco requisições retornaram HTTP 404.
- Após republicá-lo, as cinco voltaram a retornar HTTP 200, com MIME e conteúdo de imagem válidos.
- Após remover uma imagem pela interface de administração, o ID antigo passou a retornar HTTP 404 e deixou de aparecer em `public.services`; as outras quatro imagens continuaram retornando HTTP 200.
- Os exemplos ilustrativos e a homepage corrigida também foram conferidos pelo responsável no site. Os testes são validações funcionais manuais do ambiente de Preview, não auditoria independente, teste de carga ou aprovação para Production.

**Limites e continuidade:** `main` permanece em `49354a46863d5a5eb36ce32e450b975d4087fe3b`, sem backend habilitado. Não ampliar o escopo das variáveis Vercel, não copiar segredos e não promover o Preview para Production sem decisão e revisão específicas. A validação registrada cobre os cenários listados acima; não declara como executados testes de carga, interrupções deliberadas de upload ou auditoria externa.
## 5. Arquitetura e decisões tecnológicas

### 5.1. Frontend

- **React + JavaScript/JSX:** interface e componentes.
- **Vite 8:** servidor de desenvolvimento e build.
- **Node.js 24:** ambiente recomendado para ferramentas de desenvolvimento, scripts e build.
- **Tailwind CSS 4:** utilitários e integração com Vite; estilos específicos da homepage ficam em `src/index.css`.
- **shadcn/ui:** configuração em `components.json` no modo JavaScript (`tsx: false`), com aliases `@/`. As primitivas locais usadas nesta homepage são componentes editáveis no padrão visual shadcn; o CLI não é dependência de runtime.
- **Lucide React:** biblioteca de ícones da interface.

Não foi escolhida uma aplicação Next.js. Não adicionar Express por padrão: para manter o projeto simples, o Google Apps Script é a opção inicial de backend. Reavaliar somente se surgir requisito concreto que justifique uma API Node.js hospedada separadamente.

### 5.2. Backend e dados implementados e planejados

- **Google Apps Script:** backend de negócio implementado em `apps-script/conecta-local/Code.gs`, responsável por validar assinatura, sessão, conta, propriedade do serviço e operações permitidas.
- **Vercel Functions:** gateway em `api/app.js` e `server/app-gateway.js`; o frontend chama somente a rota same-origin `POST /api/app`. O gateway executa Argon2id, gerencia o cookie HttpOnly/CSRF e assina as chamadas ao Apps Script.
- **Google Sheets:** armazenamento operacional da demonstração nas abas `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CATEGORIAS`, `CIDADES`, `SERVICOS`, `SERVICO_CIDADES`, `IMAGENS` e `AUDITORIA`. A modelagem aprovada possui 12 abas; `CONTROLE_AUTENTICACAO` e `DENUNCIAS` ainda não têm operações de negócio implementadas.
- **Google Drive:** armazenamento de imagens de serviços integrado em `dev` e validado no Preview com a pasta privada e permissões individuais. Upload retomável em blocos, gerenciamento e remoção lógica são implementados pelo Apps Script e pelo gateway Vercel. Não habilitar backend em Production.
- **POC-02:** permanece uma prova isolada para ações sintéticas `poc.*`; não confundir seu Apps Script de teste com o Apps Script funcional em `apps-script/conecta-local/Code.gs`.

Fluxo de negócio implementado: React/Vite → `POST /api/app` → Vercel Function → Apps Script → Google Sheets. O Apps Script é a autoridade para validação de sessão, identidade, propriedade, transições e persistência. O navegador não chama Apps Script diretamente.

A assinatura HMAC e o controle de replay foram provados na POC-02 e incorporados ao gateway de negócio. O cookie HttpOnly/Secure/SameSite, o CSRF e a validação de Origin fazem parte da autenticação do protótipo principal. A POC-04 foi integrada à `dev` pela PR #14, mas continua independente e desabilitada; não integra a autenticação principal. Seus dois itens de hardening permanecem como bloqueios de qualquer reativação. Google Sheets é uma solução simplificada para a demonstração acadêmica, não um banco relacional ou promessa de escala. Considerar cotas, concorrência, latência, integridade e recuperação de falhas.

### POC-01 — transporte real integrado e validado

A POC-01 foi integrada à branch `dev` pelo PR #10 em 2026-11-11. O merge commit foi `837f7c6172764ee27ac835c81e1224640d78478d`. A validação manual em Preview confirmou: eco HTTP 200, erro lógico do Apps Script HTTP 422, resposta upstream inválida HTTP 502, JSON inválido HTTP 400 e método GET HTTP 405. O registro está em `docs/POC_01_COMUNICACAO.md`.

A implementação usa React → POST same-origin `/api/backend` → Vercel Function → Apps Script via form-urlencoded → redirecionamento para `script.googleusercontent.com`. O frontend não chama Apps Script diretamente. A POC-01, isoladamente, não autenticava a Function perante o Apps Script e não está aprovada para produção. Uma implantação antiga sem assinatura deve ser atualizada para o código protegido ou desativada.

### POC-02 — assinatura HMAC e proteção contra replay integradas à dev

O PR #11 foi integrado em 2026-11-11. HMAC-SHA-256, canonicalização versionada, nonce, timestamp e proteção contra replay foram validados em testes de Preview, chamadas diretas ao Apps Script isolado e concorrência básica. A POC permanece restrita a ações sintéticas `poc.*`; não implementa autenticação, sessão ou acesso a dados de negócio. O registro está em `docs/POC_02_ASSINATURA_GATEWAY.md`.

Decisões implementadas:
- HMAC-SHA-256 com mensagem canônica versionada `v1`, domínio `CONECTA_LOCAL_GATEWAY`, método lógico, timestamp, nonce, ação, requestId e SHA-256 do payload UTF-8.
- Timestamp Unix em milissegundos com tolerância máxima de 5 minutos.
- Nonce de 32 bytes aleatórios (64 caracteres hexadecimais), gerado na Vercel Function com `node:crypto`.
- Registro de nonces no Apps Script com Script Properties e Script Lock, retenção de 10 minutos e 30 segundos, capacidade limitada a 2.500 nonces ativos e comportamento fail closed.
- Segredo de 32 bytes gerado fora do repositório: `APPS_SCRIPT_HMAC_SECRET` somente no ambiente Preview da Vercel e `POC02_HMAC_SECRET` em Script Properties do Apps Script. Os valores devem ser idênticos e não podem aparecer no React, Git, documentação, logs ou chat.
- `apps-script/poc-02/Code.gs` contém a versão protegida implantada no Web App Apps Script isolado usado nos testes.
- `tests/poc02/` contém os testes automatizados do gateway e um harness local que simula as APIs do Apps Script. `scripts/poc02-replay-check.mjs` executa testes reais diretos de chamada sem assinatura, timestamp expirado, assinatura válida, repetição de nonce e payload adulterado.

**Validação manual em 2026-11-11, executada pelo responsável do projeto:**
- Preview: eco HTTP 200; erro lógico HTTP 422; resposta upstream inválida HTTP 502; JSON inválido HTTP 400; GET HTTP 405.
- Apps Script direto: chamada sem assinatura `AUTHENTICATION_FAILED`; timestamp expirado `REQUEST_EXPIRED`; chamada assinada aceita; repetição `REPLAY_DETECTED`; payload adulterado `AUTHENTICATION_FAILED`.
- Concorrência: duas chamadas idênticas enviadas em paralelo; uma aceita e outra recusada com `REPLAY_DETECTED`.
- GitHub Actions: a validação automatizada da POC-02 passou antes da integração; os workflows pós-merge dos PRs #10 e #11 também foram concluídos com sucesso.

A validação concorrente realizada com duas chamadas comprova o comportamento básico de uso único, não capacidade de carga ou concorrência em escala. A POC continua restrita a dados sintéticos e ações `poc.*`; não habilita login, sessão, Sheets, Drive ou operações de negócio. Não é solução aprovada para produção.

### 5.3. Modelagem lógica e física de dados aprovada

A modelagem lógica e o esquema físico estão consolidados em [`docs/MODELAGEM_DADOS.md`](./MODELAGEM_DADOS.md): 12 entidades e 102 campos lógicos, com 12 abas e 102 colunas físicas. O documento define UUIDs, PKs/FKs lógicas, cardinalidades, ordem de abas e colunas, tipos de célula, campos opcionais, valores controlados, unicidade, integridade, estados, visibilidade, privacidade e persistência no Sheets/Drive.

Entidades/abas: `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CONTROLE_AUTENTICACAO`, `SERVICOS`, `CATEGORIAS`, `CIDADES`, `SERVICO_CIDADES`, `IMAGENS`, `DENUNCIAS` e `AUDITORIA`. A estrutura prevê um único arquivo Google Sheets; linha 1 para cabeçalhos e linha 2 em diante para registros; UUIDs/textos como texto; datas como ISO 8601 UTC; números em células numéricas; células vazias para opcionais; validações do Sheets apenas auxiliares, com Apps Script como autoridade.

Google Sheets não impõe automaticamente FKs, unicidade composta ou integridade relacional; esses controles pertencem ao Apps Script e exigem validação de concorrência. A planilha estrutural possui 12 abas modeladas; o backend da demonstração utiliza operacionalmente dez: `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CATEGORIAS`, `CIDADES`, `SERVICOS`, `SERVICO_CIDADES`, `IMAGENS` e `AUDITORIA`. `CONTROLE_AUTENTICACAO` e `DENUNCIAS` ainda não têm fluxo operacional. A persistência do fluxo principal e das imagens foi exercitada no Preview com dados fictícios/licenciados.

### 5.4. Autenticação, e-mail e imagens — estado atual

O fluxo principal está implementado em `src/pages/AuthDemoPage.jsx`, `src/services/app-api.js`, `server/app-gateway.js` e `apps-script/conecta-local/Code.gs`. Em 20/11/2026, o responsável confirmou que repetiu os testes do fluxo principal no Preview atualizado de `dev`, após as integrações recentes, e que a demonstração está funcionando. O cenário usa dados fictícios; a validação adversarial de autorização entre profissionais permanece como atividade técnica distinta.

**Controles integrados ao protótipo**
- Argon2id via `hash-wasm@4.13.0`, perfil usado no protótipo `m=19456 KiB,t=2,p=1`; a POC-03 registrou mediana de aproximadamente 130 ms nas medições realizadas. O algoritmo e a comparação foram integrados ao gateway, com `timingSafeEqual` para comparar hashes.
- Política de senha de 15 a 128 caracteres, normalização NFC e rejeição de entradas inválidas/controles; a demonstração usa somente credenciais fictícias.
- Cookie `__Host-conecta_local_session` com `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/` e sem `Domain`; o token original não é enviado ao React e o Apps Script armazena o hash da sessão.
- CSRF por cabeçalho, validação de Origin HTTPS exata, HMAC servidor-servidor e proteção contra replay.
- O Apps Script controla criação, consulta, expiração e revogação de sessões e registra eventos principais na aba `AUDITORIA`.

**Limitações funcionais ainda abertas**
- A confirmação de cadastro é demonstrativa: o código é exibido na interface, sem envio real de e-mail.
- Recuperação de senha, alteração de senha e envio real de e-mail não estão implementados. A alteração de e-mail está integrada e validada manualmente em `dev` pela PR #34; a confirmação permanece demonstrativa, sem entrega de mensagens.
- Edição/remoção dos próprios serviços e gerenciamento de imagens no Google Drive estão integrados em `dev` e validados funcionalmente no Preview. A entrega pública usa `server/public-image-gateway.js` + `public.image.resolve`, com token OAuth apenas server-side e revalidação da elegibilidade em cada requisição. Os cenários reais de publicação, pausa, republicação e remoção de imagens foram aprovados em 21/11/2026. Painel administrativo, denúncias/moderação e gestão administrativa ainda não estão implementados.
- Não há auditoria independente, certificação, teste de carga ou autorização para uso em produção.

**POC-04 — sessão sintética independente**
- A implementação isolada está em `server/poc04-session-gateway.js`, `api/poc04/session.js` e `apps-script/poc-04/Code.gs`, com testes em `tests/poc04/` e CI via `npm run test:poc04`.
- A PR #14 foi mesclada em `dev` em 20/11/2026; a rota `/api/poc04/session` continua independente do fluxo principal e desabilitada.
- Os ensaios sintéticos de 14 e 20/11/2026 confirmaram cookie, CSRF, Origin/Fetch Metadata, expiração controlada, replay, concorrência, logout e revogação. A planilha temporária, nonces, segredo `POC04_HMAC_SECRET` e quatro variáveis Vercel exclusivas foram limpos; as cinco funções auxiliares de ensaio não aparecem na cópia atualizada de `Code.gs` apresentada pelo responsável.
- A revisão estática registrou dois bloqueios para qualquer reativação: leitura de corpo/resposta limitada após consumo integral e ausência de rate limiting/limite de emissão. Falhas reais de armazenamento/upstream e testes de carga não foram executados.
- Falhas reais de armazenamento/timeout/upstream, testes de carga e auditoria de segurança independente não foram executados. A revisão estática foi concluída, mas não é auditoria/certificação. Não reativar a POC-04 nem conectá-la ao `AuthDemoPage.jsx` antes de corrigir os dois itens de hardening.

### 5.5. Limites da plataforma

Consultar cotas oficiais vigentes do Apps Script antes e durante a implementação. Quotas, limites de execução, envio de e-mails e serviços associados podem mudar e dependem do tipo de conta. A demonstração não deve ser apresentada como solução pronta para escala.

## 6. Regras de negócio e segurança

1. Visitantes podem pesquisar e visualizar serviços públicos sem criar conta.
2. Cada profissional pode possuir vários serviços; não há limite numérico fixo decidido para o MVP.
3. Profissionais só podem consultar/alterar seus próprios registros privados; a identidade e a propriedade são verificadas no Apps Script em toda operação.
4. Papel administrativo não pode ser escolhido pelo usuário; a criação inicial é manual e concessões posteriores exigem administrador autorizado.
5. Um serviço pode permanecer como `draft` incompleto, privado e sem cidade; a publicação automática exige campos válidos, conta ativa, perfil válido, categoria ativa, preço coerente e ao menos uma cidade ativa associada.
6. Conta suspensa ou encerrada não pode autenticar; suas sessões são invalidadas e seus serviços deixam de ser públicos.
7. Suspensão/fechamento da conta oculta serviços e imagens sem sobrescrever `SERVICOS.status`; na reativação, somente serviços cujo estado individual continue `published` são elegíveis.
8. Serviço pausado deixa de aparecer publicamente, mas pode ser reativado pelo proprietário se não estiver bloqueado por ação administrativa.
9. Serviço suspenso administrativamente exige justificativa; somente administrador pode reativar ou remover.
10. Serviço removido pelo proprietário ou administrador deixa de ser público, mas permanece no histórico da demonstração.
11. Categoria inativa não pode ser usada em novos serviços/publicações; serviços existentes nela continuam públicos, conforme decisão aprovada. Cidade inativa não recebe novas associações; vínculos existentes são preservados. O encerramento de denúncia (`valid`, `invalid` ou `closed`) preenche `analisado_em` no backend.
12. Denúncia não remove automaticamente conteúdo; a moderação é uma ação administrativa registrada.
13. Exibir nome público, apresentação, foto opcional, cidades/regiões e WhatsApp. Nome completo, e-mail e telefone alternativo ficam privados por padrão.
14. Não solicitar nem expor endereço residencial completo.
15. Não apresentar identidade, qualificação, reputação ou avaliação como verificada sem processo real.
16. Validar novamente no Apps Script; validação no React não é fronteira de segurança.
17. Não confiar em papel, ID de proprietário, preço, estado ou permissões enviados pelo navegador sem validação no backend.
18. Não expor chaves, senhas, tokens, códigos de verificação ou credenciais no bundle Vite, repositório, planilha pública ou logs.
19. Registrar auditoria sem segredos ou dados pessoais desnecessários.
20. Considerar finalidade, minimização, transparência e retenção de dados. A demonstração usa dados fictícios.

## 7. Categorias, localidades e dados de demonstração

Categorias iniciais: Construção e reformas; Elétrica; Hidráulica; Limpeza; Beleza e estética; Tecnologia; Aulas e educação; Transporte; Outros.

Cidades/estados serão selecionados de uma lista administrável; bairros e regiões serão texto livre. O profissional poderá atender várias cidades. Não haverá GPS nem endereço residencial.

Base demonstrativa inicial sugerida e aprovada: 8 profissionais fictícios, 16–24 serviços, todas as categorias iniciais, 3–5 cidades, alguns exemplos de denúncias e decisões e um administrador criado manualmente. Identificar todos os registros como fictícios.

## 8. Painel administrativo, auditoria e operação

O painel deverá permitir consulta/gestão de profissionais, serviços, denúncias, categorias e cidades, além de consulta da auditoria. Suspensões e remoções exigem justificativa quando definidas; ações sensíveis devem pedir confirmação.

`AUDITORIA` possui nove campos e funciona como append-only pela aplicação: backend escreve, administradores consultam e a interface não edita eventos. Isso não torna a planilha inviolável contra quem tem acesso privilegiado direto ao arquivo/projeto. Registrar identificador, ator, tipo do ator, ação controlada, entidade/registro afetado, resultado, detalhes sanitizados e data/hora. Nunca registrar credenciais, hashes/salts de senha, códigos, tokens ou segredos.

Para alterações auditadas, atualização de negócio e inclusão do evento deverão integrar o mesmo `spreadsheets.batchUpdate` do único arquivo Sheets. A API aplica o lote de forma atômica; se uma solicitação for inválida, nenhuma alteração daquele lote é aplicada. `LockService` protege trechos críticos de leitura–validação–gravação, mas não substitui a atomicidade do lote nem uma transação com outros serviços.

Permissões do Drive são operações separadas: confirmar permissão efetiva, registrar falhas e reconciliar divergências. Não declarar uma operação integralmente concluída antes das etapas obrigatórias. Sheets e Drive não formam uma transação distribuída.

Em falhas: informar estado de carregamento/sucesso/erro; não declarar sucesso antes da confirmação do backend; manter formulário em falha de rede; prevenir duplo envio; solicitar confirmação antes de ação destrutiva; pedir novo login quando a sessão expirar. Mensagens ao usuário são genéricas e não revelam detalhes internos. Não haverá offline para login, cadastro ou administração.

## 9. Regras de desenvolvimento e manutenção

- Preserve JavaScript/JSX e a estrutura simples do Vite.
- Prefira componentes pequenos e reutilizáveis, sem fragmentar funções triviais.
- Separe interface, acesso a dados, validação e regras de negócio.
- Centralize chamadas ao Apps Script em uma camada de serviços.
- Não duplicar regras de validação entre telas; valide também no backend.
- Login e cadastro usam schemas Zod em `src/schemas/auth-schema.js`, compartilhados pelas etapas do formulário e pelos testes de unidade. A validação no navegador melhora a experiência, mas não substitui as validações autoritativas do gateway/Apps Script.
- O WhatsApp do cadastro usa a máscara em `src/lib/phone-mask.js`, aplicada durante a digitação com preservação da posição do cursor. Os botões de login e de avanço/cadastro ficam desabilitados quando há feedback de erro Zod nos campos visíveis da etapa; erros são revalidados durante a correção. A seleção de cidade participa da mesma validação.
- Preservar a política de senha do servidor (NFC, 15–128 pontos de código, limite UTF-8 e rejeição de caracteres de controle), o hash Argon2id, os payloads de `auth.register`/`auth.login`, a sessão e o CSRF.
- Use estados claros para carregamento, sucesso, vazio e erro.
- Trate falhas de rede e respostas inválidas sem expor detalhes internos.
- Não adicionar dependências sem necessidade.
- Não criar dados falsos como se fossem profissionais reais. Identifique os dados de demonstração.
- Mantenha o README, este contexto e o registro de ocorrências coerentes com o código.
- Não implementar autenticação sem concluir as provas de conceito da seção 5.4 e documentar seus resultados.

## 10. Git, branches e commits

- Não presumir que a branch de produção deve receber mudanças diretamente.
- Antes de editar, confirmar branch, estado e commit atual.
- Preferir branches de trabalho com nomes claros, por exemplo `feat/nome-da-funcionalidade`, `fix/nome-do-problema` e `docs/nome-da-documentacao`.
- Usar mensagens de commit descritivas e consistentes, preferencialmente Conventional Commits.
- Pull Requests devem explicar objetivo, mudanças, validações executadas e limitações.
- Não declarar um Preview Vercel como produção nem confundir status de deploy com aprovação funcional.

## 11. Documentação e registro de problemas

- Este `AI_CONTEXT.md` descreve o estado atual e as regras de continuidade. Em uma conversa nova, leia-o por inteiro antes de qualquer alteração.
- `POC_04_SESSOES.md` registra a implementação, os ensaios, a revisão estática e o merge da PR #14 em `dev`. A sessão sintética continua separada e desabilitada; os dois pontos de hardening bloqueiam sua reativação. A POC não implementa autenticação de usuários nem se conecta ao fluxo principal.
- `ROADMAP_ESTUDOS.md` organiza a evolução por valor didático e relevância para a demonstração, sem ampliar o escopo para uma operação comercial.
- `PLANO_REDESIGN_INTERFACE.md` define a próxima frente visual/UX; a direção visual ainda depende de diagnóstico e aprovação, e não deve ser presumida.
- `ESPECIFICACAO_MVP.md` v0.4 consolida os requisitos funcionais; as Etapas 3 e 4 do roadmap estão implementadas e validadas funcionalmente em `dev`/Preview. `MODELAGEM_DADOS.md` contém a modelagem lógica e o esquema físico aprovado conceitualmente (12 entidades/102 campos e 12 abas/102 colunas); outras funcionalidades permanecem no backlog.
- `REGISTRO_DE_OCORRENCIAS.md` preserva o histórico de bugs, erros, vulnerabilidades e incidentes. Não criar ocorrência apenas por haver pendência de projeto ou risco conhecido ainda não observado como falha.
- Atualize o contexto narrativo no mesmo trabalho quando decisões ou comportamentos relevantes mudarem.
- O snapshot delimitado por marcadores é automatizado; não editar manualmente.
- Não apagar ocorrências resolvidas. Corrigir informações de maneira rastreável.
- O registro é público: incluir apenas resumos sanitizados e aprovados para divulgação.

## 12. Validação e publicação

Os comandos de validação são mantidos em `package.json`. O workflow de qualidade deve executar:

1. Instalação reproduzível com `npm ci`.
2. Auditoria de dependências com `npm audit --audit-level=high` (vulnerabilidades high/critical fazem a etapa falhar; avisos inferiores ainda podem existir).
3. Validação estrutural do registro de ocorrências.
4. ESLint.
5. Build de produção do Vite.

Os testes das POCs devem permanecer nos scripts npm e no workflow: `npm run test:poc01`, `npm run test:poc02`, `npm run test:poc03`, `npm run test:poc04` e `npm run test:loo`. Não criar etapas E2E ou Lighthouse só para imitar outro projeto; introduzi-las quando houver fluxos reais que justifiquem esses testes.

A Vercel hospeda o frontend. O workflow de CI valida o código, mas não substitui a conferência do deployment, do SHA publicado e testes manuais de navegação/responsividade. Não afirmar que o Google Apps Script, Sheets ou Drive estão funcionando antes de validar sua integração real.

## 13. Snapshot automatizado do repositório

<!-- BEGIN AUTO-GENERATED SECTION -->

## Snapshot automatizado do repositório

> Gerado por scripts/update-ai-context.mjs. Não edite manualmente o conteúdo entre os marcadores.

- **Commit de referência:** 6edcb364958c6aa1af35191b46e3b5c7b20335c2
- **Data do commit:** 2026-12-15T15:07:46-03:00
- **Mensagem do commit:** feat(search): add shared intelligent service suggestions
- **Branch desta execução:** main
- **Projeto declarado:** home-service@0.0.0
- **Scripts npm:** 18
- **Dependências de runtime:** 10
- **Dependências de desenvolvimento:** 11
- **Workflows:** 2
- **Scripts de automação:** 3

### Scripts npm

| Comando | Definição |
|---|---|
| npm run dev | vite |
| npm run build | vite build |
| npm run lint | eslint . |
| npm run preview | vite preview |
| npm run check:occurrences | node scripts/validate-occurrence-register.mjs |
| npm run update:ai-context | node scripts/update-ai-context.mjs |
| npm run test:poc01 | node --test tests/poc01/backend.test.js |
| npm run test:poc02 | node --test tests/poc02/backend.test.js tests/poc02/apps-script.test.js |
| npm run test:poc03 | node --test tests/poc03/apps-script.test.js |
| npm run test:loo | node --test tests/loo/domain-entities.test.js |
| npm run test:poc04 | node --test tests/poc04/gateway.test.js tests/poc04/apps-script.test.js |
| npm run test:authorization | node --test tests/authorization/apps-script.test.js tests/authorization/gateway.test.js |
| npm run test:images | node --test tests/images/upload-gateway.test.js tests/images/image-api.test.js tests/images/public-image-gateway.test.js tests/images/managed-image-gateway.test.js |
| npm run test:public-catalog | node --test tests/public-catalog/public-catalog.test.js tests/public-catalog/public-catalog-cache.test.js tests/public-catalog/public-professionals.test.js |
| npm run test:professional-services | node --test tests/professional-services/professional-service-utils.test.js tests/professional-services/service-pricing.test.js |
| npm run test:ui-effects | node --test tests/ui/interactive-fill.test.js tests/ui/navigation-scroll.test.js tests/ui/auth-login-progress.test.js tests/ui/password-strength.test.js tests/ui/auth-schema.test.js tests/ui/phone-mask.test.js tests/seo/page-metadata.test.js |
| npm run test:service-quote | node --test tests/service-quote/service-quote.test.js |
| npm run test:cities | node --test tests/cities/city-api.test.js |

### Variáveis declaradas no .env.example

> Somente os nomes são listados; valores nunca são lidos nem publicados.

- APPS_SCRIPT_HMAC_SECRET
- APPS_SCRIPT_WEB_APP_URL
- POC04_ALLOWED_ORIGIN
- POC04_APPS_SCRIPT_HMAC_SECRET
- POC04_APPS_SCRIPT_WEB_APP_URL
- POC04_ENABLED

### Dependências de runtime

| Pacote | Versão declarada |
|---|---|
| @radix-ui/react-select | ^2.4.4 |
| framer-motion | ^14.14.0 |
| gsap | ^3.15.1 |
| hash-wasm | 4.13.0 |
| lenis | ^1.3.30 |
| lucide-react | ^1.61.0 |
| react | ^19.3.1 |
| react-dom | ^19.3.1 |
| recharts | ^3.11.2 |
| zod | ^4.6.7 |

### Dependências de desenvolvimento

| Pacote | Versão declarada |
|---|---|
| @eslint/js | ^10.0.1 |
| @tailwindcss/vite | ^4.3.5 |
| @types/react | ^19.3.0 |
| @types/react-dom | ^19.3.0 |
| @vitejs/plugin-react | ^6.1.2 |
| eslint | ^10.14.0 |
| eslint-plugin-react-hooks | ^7.1.1 |
| eslint-plugin-react-refresh | ^0.5.7 |
| globals | ^17.13.0 |
| tailwindcss | ^4.3.5 |
| vite | ^8.3.6 |

### Workflows do GitHub Actions

- .github/workflows/ai-context.yml — AI Context — Synchronize
- .github/workflows/validate.yml — Validate Home Service

### Scripts de automação

- scripts/poc02-replay-check.mjs
- scripts/update-ai-context.mjs
- scripts/validate-occurrence-register.mjs

### Arquivos JavaScript/JSX em src/

- src/App.jsx
- src/components/categories/category-card.jsx
- src/components/home/category-featured-services.jsx
- src/components/home/faq-item.jsx
- src/components/home/featured-service-card.jsx
- src/components/home/hero-search.jsx
- src/components/home/home-sections.jsx
- src/components/home/local-service-overview.jsx
- src/components/home/site-header.jsx
- src/components/professional/professional-dashboard-skeleton.jsx
- src/components/professional/profile-photo-manager.jsx
- src/components/professional/public-profile-settings.jsx
- src/components/professional/service-image-manager.jsx
- src/components/professional/service-images/image-crop-canvas.jsx
- src/components/professional/service-images/image-editor-controls.jsx
- src/components/professional/service-images/image-editor-dialog.jsx
- src/components/professional/service-images/image-utils.js
- src/components/professional/service-images/service-image-card.jsx
- src/components/professional/service-images/service-image-manager.jsx
- src/components/professional/service-images/service-image-picker.jsx
- src/components/professional/service-images/service-image-queue.jsx
- src/components/professional/services/professional-service-actions.jsx
- src/components/professional/services/professional-service-card.jsx
- src/components/professional/services/professional-service-filters.jsx
- src/components/professional/services/professional-service-form-dialog.jsx
- src/components/professional/services/professional-service-list.jsx
- src/components/professional/services/professional-service-utils.js
- src/components/public/app-link.jsx
- src/components/public/catalog-skeletons.jsx
- src/components/public/catalog-state.jsx
- src/components/public/city-picker.jsx
- src/components/public/professional-directory-card.jsx
- src/components/public/professional-recommendations.jsx
- src/components/public/service-card.jsx
- src/components/public/service-image.jsx
- src/components/public/service-quote-dialog.jsx
- src/components/public/service-search-input.jsx
- src/components/public/site-footer.jsx
- src/components/ui/badge.jsx
- src/components/ui/button.jsx
- src/components/ui/card.jsx
- src/components/ui/chart.jsx
- src/components/ui/dialog.jsx
- src/components/ui/input.jsx
- src/components/ui/interactive-fill-link.jsx
- src/components/ui/morph-loading.jsx
- src/components/ui/password-input.jsx
- src/components/ui/scroll-reveal.jsx
- src/components/ui/select.jsx
- src/components/ui/skeleton.jsx
- src/components/ui/slider.jsx
- src/components/ui/text-reveal.jsx
- src/contexts/auth-context.js
- src/contexts/auth-provider.jsx
- src/contexts/dialog-portal-context.js
- src/contexts/smooth-scroll-provider.jsx
- src/contexts/toast-context.jsx
- src/contexts/toast-provider.jsx
- src/data/homepage.js
- src/hooks/use-auth.js
- src/hooks/use-interactive-fill.js
- src/hooks/use-public-catalog.js
- src/hooks/use-scroll-reveal.js
- src/hooks/use-toast.js
- src/lib/auth-login-progress.js
- src/lib/home-featured-services.js
- src/lib/interactive-fill.js
- src/lib/navigation.js
- src/lib/page-metadata.js
- src/lib/password-strength.js
- src/lib/phone-mask.js
- src/lib/public-catalog.js
- src/lib/public-professionals.js
- src/lib/service-pricing.js
- src/lib/service-quote.js
- src/lib/utils.js
- src/main.jsx
- src/pages/AuthDemoPage.jsx
- src/pages/CategoriesPage.jsx
- src/pages/HomePage.jsx
- src/pages/NotFoundPage.jsx
- src/pages/Poc01Page.jsx
- src/pages/ProfessionalDashboardPage.jsx
- src/pages/ProfessionalsPage.jsx
- src/pages/PublicProfessionalPage.jsx
- src/pages/ServiceDetailPage.jsx
- src/pages/ServicesPage.jsx
- src/schemas/auth-schema.js
- src/services/app-api.js
- src/services/city-api.js
- src/services/image-api.js
- src/services/poc-01-api.js
- src/services/public-catalog-store.js

### Diretórios principais de src/

- src/components/
- src/contexts/
- src/data/
- src/hooks/
- src/lib/
- src/pages/
- src/schemas/
- src/services/

### Oito commits recentes até o commit de referência

| Commit | Data | Mensagem |
|---|---|---|
| 6edcb36 | 2026-12-15 | feat(search): add shared intelligent service suggestions |
| 297268b | 2026-12-14 | docs(ai-context): atualizar snapshot automaticamente |
| e0c41ef | 2026-12-14 | fix(seo): handle unavailable public detail routes |
| 8d30ed4 | 2026-12-14 | docs(ai-context): atualizar snapshot automaticamente |
| e40ffaf | 2026-12-14 | fix(seo): correct route matching and phone parsing |
| 132a22c | 2026-12-14 | docs(ai-context): atualizar snapshot automaticamente |
| 95c5c3e | 2026-12-14 | fix(seo): normalize route paths and meta descriptions |
| 31c83be | 2026-12-14 | docs(ai-context): atualizar snapshot automaticamente |

<!-- END AUTO-GENERATED SECTION -->
