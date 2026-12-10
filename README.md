# Home Service — Conecta Local

Plataforma regional para aproximar pessoas que procuram serviços de profissionais autônomos e pequenos empreendedores.

O projeto tem finalidade acadêmica e busca demonstrar investigação de problemas, levantamento de requisitos, desenvolvimento web, modelagem, segurança e testes.

**Contexto acadêmico:** o Conecta Local está sendo desenvolvido no âmbito de um curso Técnico em Informática. Ele não é o Projeto Integrador do curso de Análise e Desenvolvimento de Sistemas da Uniube.

## Vitrine de serviços em destaque

A seção de serviços da Home exibe no máximo três cartões e escolhe uma única origem por ambiente:

- **Planilha acessível:** exibe até três serviços reais retornados pelo catálogo público.
- **Planilha indisponível:** exibe até três serviços fictícios locais de demonstração.

A decisão usa o sucesso das consultas públicas ao catálogo pelo gateway, não o nome da branch. Portanto, a `dev` e qualquer outra branch Preview com as configurações de integração necessárias usam dados reais; branches sem acesso ao Apps Script/planilha permanecem com os exemplos fictícios. A grade não mistura serviços reais e fictícios para completar três posições.


## Estado atual — 10/12/2026

A branch `dev` contém a demonstração acadêmica funcional do Conecta Local. As principais entregas integradas incluem:

- **PR #22 — autorização e integridade:** identidade, papel e propriedade de serviços são validados no Apps Script; testes automatizados e ensaios manuais foram aprovados.
- **PR #23 — ciclo de vida dos serviços:** edição dos próprios serviços e remoção lógica, com histórico em `SERVICOS` e eventos em `AUDITORIA`.
- **PR #25 — cobertura por cidades:** um serviço pode atender vários municípios por meio de `SERVICO_CIDADES`; a persistência e a pesquisa pública foram validadas no Preview.
- **PR #26 — imagens de serviços:** upload retomável, até cinco imagens por serviço, remoção lógica e permissões por estado integrados e validados com Apps Script, Sheets e Drive de teste.
- **PRs #28 e #29 — catálogo público:** homepage, catálogo `/servicos`, categorias `/categorias`, detalhes `/servicos/:serviceId`, galeria e entrega segura de imagens pela rota same-origin.
- **PR #32 — edição do perfil:** alteração dos dados permitidos do profissional, com autorização no backend.
- **PR #33 — foto de perfil:** upload, substituição, remoção e entrega por gateway, com arquivo privado no Drive.
- **PR #34 — alteração de e-mail:** reautenticação, confirmação demonstrativa e revogação das sessões antigas. O fluxo não envia e-mail real.
- **PRs #38–#48 — evolução da interface pública:** exemplos identificados, resumo do catálogo, cards, FAQ, rodapé, header/navegação, autenticação, categorias e catálogo.
- **PRs #49–#52 — área profissional:** dashboard, indicadores e gráficos interativos baseados nos dados reais dos serviços.
- **PRs #53–#57 — gestão profissional:** editor de imagens, cartões de serviços, correções do gateway de imagens e formulário de criação/edição em modal. O responsável confirmou manualmente que criação e edição pela modal passaram.
- **PRs #62–#64 — experiência de carregamento:** skeletons contextuais no catálogo e painel profissional, além de cache em memória compartilhado do catálogo entre rotas.
- **PRs #65–#68 — interações visuais:** preenchimento radial animado com Motion em botões e links `AppLink`, preservando a estrutura dos filhos e o layout.
- **PR #69 — navegação:** rolagem suave ao topo entre rotas, usando o Lenis já existente e preservando âncoras e navegação do histórico.
- **PR #70 — busca inteligente:** sinônimos por categoria, pontuação por relevância e tolerância a pequenos erros de digitação na busca pública.
- **PR #72 — preços:** cinco modalidades de preço com persistência nas colunas existentes e exibição nos cartões/detalhes; Apps Script sincronizado e validado no Preview.
- **PR #73 — busca profissional:** pesquisa local em Meus serviços, combinada com filtros e sem requisições por tecla.
- **Atualização de 03/12 — detalhes do serviço:** o commit `e6a32b9` integrou a seção de FAQ compartilhada à página de detalhes.

**Estado operacional verificado em 10/12/2026:**

- Branch de integração: `dev`; o código homologado no Preview corresponde ao commit `4333b5eeeae2d02e93de84a4349f037e0314e388`.
- Preview: [abrir demonstração da branch dev](https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app/).
- Deployment Vercel: `dpl_z25r1DAyaDQs1wAMuy2TiWDrK5Eo`, estado `READY`, criado a partir do commit de código acima.
- O Apps Script Web App foi atualizado/publicado pelo responsável; busca remota e fluxos de municípios/CEP foram confirmados no Preview.
- Production (`main`) permanece no commit `49354a46863d5a5eb36ce32e450b975d4087fe3b`; não foi alterada.

**Frente funcional em andamento:** perfil público do profissional na branch `feat/public-professional-profile`, com rota própria, dados públicos sanitizados e listagem paginada dos serviços publicados. Preços (PR #72) e busca local em Meus serviços (PR #73) já foram integrados e validados no Preview de `dev`.

**Frente visual em andamento:** a auditoria técnica inicial identificou oportunidades de code splitting, otimização de imagens decorativas e consolidação de tokens. Code splitting, carregamento sob demanda do dashboard, tokens semânticos, skeletons, cache do catálogo e interações de navegação/microinteração foram evoluídos desde então. As medições Lighthouse/Core Web Vitals e a homologação visual por viewport ainda precisam ser executadas em navegador real.

O projeto é acadêmico, usa somente dados fictícios e não deve receber credenciais ou dados pessoais reais. Não é serviço comercial, marketplace transacional ou aplicação aprovada para produção.

- **Repositório:** https://github.com/kleber-goncalves/home-service
- **Frontend:** React, JavaScript/JSX, Vite 8 e Tailwind CSS 4.
- **Gateway HTTP:** Vercel Function em `api/app.js`, com regras em `server/app-gateway.js`.
- **Backend de negócio:** Google Apps Script em `apps-script/conecta-local/Code.gs`.
- **Persistência operacional atual:** Google Sheets nas abas `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CATEGORIAS`, `CIDADES`, `SERVICOS`, `SERVICO_CIDADES`, `IMAGENS` e `AUDITORIA`.
- **Orientação a objetos:** classes `Usuario`, `Profissional` e `Servico` em `server/domain-entities.js`.
- **POC-04:** integrada à `dev` pela PR #14 como experimento independente de sessão sintética. Permanece desabilitada e não integra a autenticação principal; seus limites estão documentados em `docs/POC_04_SESSOES.md`.

**Limitações conhecidas da demonstração:** não há envio real de e-mail, recuperação de senha, painel administrativo funcional, fluxo de denúncias/moderação ou gestão administrativa de categorias e cidades. O fluxo de alteração de e-mail é demonstrativo e não envia mensagens. A busca pública é lexical, controlada por sinônimos e executada no frontend; não é busca semântica por IA. Os preços foram integrados pela PR #72 e validados no Preview de `dev` após sincronização do Apps Script. A busca local em Meus serviços foi integrada pela PR #73 e validada manualmente. O perfil público do profissional está em desenvolvimento na branch `feat/public-professional-profile`; até o merge e a validação integrada, não considerá-lo disponível em `dev`. Métricas reais de visualizações/cliques ainda não existem. Agendamento, chat e pagamentos permanecem fora do MVP. A pesquisa com moradores e profissionais continua pendente de orientação do professor/orientador. Production permanece sem backend habilitado.

## Municípios e consulta por CEP — sincronizado e homologado em dev

**Status em 10/12/2026: concluído no Preview da branch `dev`.** O código foi implementado, o Apps Script Web App conectado foi atualizado/publicado e a planilha foi sincronizada com o catálogo oficial do IBGE.

- A função manual `adminSyncCitiesFromIbge()` está em `apps-script/conecta-local/Code.gs`. Consulta o IBGE, valida a lista, preserva UUIDs/status/datas/vínculos e grava a reconciliação em lote. Não é uma ação pública do gateway.
- A ação `public.cities.search` está implementada no Apps Script e no gateway, com pesquisa por nome/UF ou código IBGE, somente municípios ativos e limite de 20 resultados.
- O catálogo público geral retorna categorias e `cities: []`; as telas pesquisam municípios sob demanda para evitar respostas acima do limite de 32 KiB.
- A consulta ViaCEP e a resolução por código IBGE estão em `src/services/city-api.js`. O seletor reutilizável em `src/components/public/city-picker.jsx` permite seleção única/múltipla e consulta por CEP.
- Cadastro, perfil, cobertura de serviços, homepage e filtro do catálogo usam o seletor remoto. Os relacionamentos continuam usando `CIDADES.id_cidade`; o código IBGE não substitui UUIDs.
- **Primeira sincronização:** `sourceCount=5571`, `totalRows=5571`, `inserted=5570`, `updated=1`, `unchanged=0`, `preserved=0`.
- **Teste de idempotência:** segunda execução com `sourceCount=5571`, `totalRows=5571`, `inserted=0`, `updated=0`, `unchanged=5571`, `preserved=0`.
- O responsável confirmou aprovação manual da busca remota, cadastro profissional, edição de perfil, inclusão/remoção de cidades na cobertura, filtro público por município e consulta de CEP.
- Os testes automatizados de cidades/CEP fazem parte do workflow `Validate Home Service`; o plano técnico registra a execução automatizada aprovada e os cenários manuais.

A cobertura nacional do catálogo não significa que existam profissionais em todos os municípios. A disponibilidade pública continua dependendo dos serviços publicados e de suas associações em `SERVICO_CIDADES`. A `main` e o ambiente Production permanecem fora desta frente.

Consulte o [plano técnico — catálogo de municípios e consulta por CEP](docs/PLANO_CIDADES_E_CONSULTA_CEP.md) para decisões, contratos, contagens e registro da homologação.

## Executar localmente

Recomendado: Node.js 24.

```bash
npm ci
npm run dev
```

## Validações

```bash
npm run test:authorization
npm run lint
npm run check:occurrences
npm run build
npm audit --audit-level=high
```

O GitHub Actions executa essas verificações em pushes e Pull Requests direcionados às branches `main` e `dev`. O workflow de sincronização atualiza automaticamente a seção gerada de `docs/AI_CONTEXT.md`.

## Documentação

- [Contexto técnico para IAs e desenvolvedores](docs/AI_CONTEXT.md)
- [Roteiro de evolução acadêmica e prioridades](docs/ROADMAP_ESTUDOS.md)
- [Etapa 4 — arquitetura de imagens no Google Drive](docs/ETAPA_4_IMAGENS_DRIVE.md)
- [Plano — catálogo público, navegação e apresentação de imagens](docs/PLANO_CATALOGO_PUBLICO_E_NAVEGACAO.md)
- [Plano de redesign visual e de experiência da interface](docs/PLANO_REDESIGN_INTERFACE.md)
- [Plano técnico — catálogo de municípios e consulta por CEP](docs/PLANO_CIDADES_E_CONSULTA_CEP.md)
- [Questionários preliminares para moradores e profissionais](PESQUISA_COMUNIDADE.md)
- [Guia de aplicação da pesquisa com a comunidade](docs/GUIA_APLICACAO_PESQUISA_COMUNIDADE.md)
- [Roteiro detalhado de pesquisa exploratória](docs/ROTEIRO_PESQUISA_EXPLORATORIA.md)
- [Ativar o protótipo funcional com Google Sheets](docs/ATIVAR-PROTOTIPO-GOOGLE-SHEETS.md)
- [Fluxo da área do profissional](docs/PROTOTIPO_DEMO_LOCAL.md)
- [Especificação funcional do MVP (em revisão)](docs/ESPECIFICACAO_MVP.md)
- [Modelagem lógica e física dos dados](docs/MODELAGEM_DADOS.md)
- [Arquitetura de integração Vercel Functions + Apps Script](docs/ARQUITETURA_APPS_SCRIPT.md)
- [Plano de desempenho, cache, concorrência e sincronização](docs/PLANO_DESEMPENHO_CACHE_E_SINCRONIZACAO.md)
- [POC-01 — Comunicação React, Vercel Functions e Apps Script](docs/POC_01_COMUNICACAO.md)
- [POC-02 — HMAC e proteção contra replay](docs/POC_02_ASSINATURA_GATEWAY.md)
- [POC-03 — Investigação de armazenamento de senhas](docs/POC_03_ARMAZENAMENTO_SENHAS.md)
- [POC-04 — Sessão sintética via cookie](docs/POC_04_SESSOES.md)
- [Orientação a objetos no backend](docs/LOO_ORIENTACAO_OBJETOS.md)
- [Relatório integrador acadêmico](docs/PROJETO_INTEGRADOR_CONECTA_LOCAL.md)
- [Registro público de ocorrências](docs/REGISTRO_DE_OCORRENCIAS.md)

A POC-04 foi integrada à branch `dev` pela PR #14, mas permanece isolada e desabilitada. Não integra o fluxo de autenticação principal; consulte [POC-04 — Sessão sintética via cookie](docs/POC_04_SESSOES.md) para os limites e a decisão de não reativação.

## Créditos das imagens

As fotografias são gratuitas no Pexels e aparecem apenas como exemplos visuais. Não representam profissionais cadastrados no Conecta Local.

- Eletricista — Pexels, imagem 27928762.
- Encanador — [Bulat843 / Pexels](https://www.pexels.com/photo/plumber-repairing-pipe-with-wrench-indoors-32588548/).
- Limpeza residencial — [Helena Lopes / Pexels](https://www.pexels.com/photo/woman-cleaning-a-living-room-27176671/).
- Pintura — [Tima Miroshnichenko / Pexels](https://www.pexels.com/photo/man-painting-the-wall-6474471/).
- Jardinagem — [Helena Lopes / Pexels](https://www.pexels.com/photo/gardener-hands-over-plants-on-ground-27176054/).

## Princípios do projeto

- Priorizar as necessidades reais de profissionais e clientes da região.
- Manter o escopo proporcional ao prazo acadêmico.
- Separar funcionalidades implementadas, decisões vigentes e ideias futuras.
- Não publicar credenciais, dados pessoais ou evidências sensíveis.
- Validar operações e permissões no lado confiável do sistema, não apenas na interface.
