# Home Service — Conecta Local

Plataforma regional para aproximar pessoas que procuram serviços de profissionais autônomos e pequenos empreendedores.

O projeto tem finalidade acadêmica e busca demonstrar investigação de problemas, levantamento de requisitos, desenvolvimento web, modelagem, segurança e testes.

**Contexto acadêmico:** o Conecta Local está sendo desenvolvido no âmbito de um curso Técnico em Informática. Ele não é o Projeto Integrador do curso de Análise e Desenvolvimento de Sistemas da Uniube.

## Vitrine de serviços em destaque

A seção de serviços da Home exibe no máximo três cartões e escolhe uma única origem por ambiente:

- **Planilha acessível:** exibe até três serviços reais retornados pelo catálogo público.
- **Planilha indisponível:** exibe até três serviços fictícios locais de demonstração.

A decisão usa o sucesso das consultas públicas ao catálogo pelo gateway, não o nome da branch. Portanto, a `dev` e qualquer outra branch Preview com as configurações de integração necessárias usam dados reais; branches sem acesso ao Apps Script/planilha permanecem com os exemplos fictícios. A grade não mistura serviços reais e fictícios para completar três posições.


## Estado atual — 03/12/2026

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

**Estado operacional verificado em 03/12/2026:**

- Branch de integração: `dev`, commit `2e15e1780545bfeb7178539e63c05ebbc62b44e4`.
- Preview: [abrir demonstração](https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app/).
- Deployment Vercel: `dpl_E88qGotTVjpT1Kdd6w6TL2GuCiXR`, estado `READY`, associado ao commit `2e15e1780545bfeb7178539e63c05ebbc62b44e4`.
- PR #69 (rolagem suave entre páginas) e PR #70 (busca inteligente do catálogo) estão integradas em `dev`.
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

## Próxima frente planejada — municípios e consulta por CEP

**Status em 10/12/2026: implementação parcial.** A rotina manual de sincronização IBGE e os testes sintéticos já estão no código de `dev`; a planilha real ainda não foi alterada. A importação nacional ficará bloqueada até a busca remota e a migração dos consumidores, para não exceder o limite de 32 KiB do catálogo público.

A próxima evolução do projeto ampliará o catálogo de municípios e facilitará a seleção de cidade nos formulários e na busca pública. O trabalho seguirá esta sequência:

1. Sincronizar manualmente o catálogo nacional do IBGE com a aba `CIDADES`, usando códigos oficiais e preservando UUIDs e relacionamentos existentes.
2. Corrigir o registro de Capelinha/MG com o código IBGE `3112307`, sem substituir seu identificador interno.
3. Criar a busca remota `public.cities.search`, com resultados limitados, pesquisa por nome/UF e consulta exata por código IBGE.
4. Integrar o ViaCEP para identificar a cidade depois que o usuário informar um CEP válido; o CEP servirá apenas para localizar o município, sem criar cidades automaticamente ou armazenar endereço.
5. Criar um seletor reutilizável e acessível para cadastro/perfil profissional, cobertura dos serviços, homepage e filtro do catálogo.
6. Testar as regras de integridade e os fluxos existentes, sincronizar/publicar o Apps Script e homologar no Preview conectado à branch `dev`.

O catálogo nacional não representa disponibilidade nacional de profissionais: serviços continuarão aparecendo somente nas cidades às quais estiverem efetivamente associados. A `main` e o ambiente Production ficam fora desta frente.

Consulte o [plano técnico completo — catálogo de municípios e consulta por CEP](docs/PLANO_CIDADES_E_CONSULTA_CEP.md) para decisões, contratos de API, arquivos previstos, testes e critérios de conclusão.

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
