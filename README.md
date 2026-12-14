# Home Service — Conecta Local

Plataforma regional para aproximar pessoas que procuram serviços de profissionais autônomos e pequenos empreendedores.

O projeto tem finalidade acadêmica e busca demonstrar investigação de problemas, levantamento de requisitos, desenvolvimento web, modelagem, segurança e testes.

**Contexto acadêmico:** o Conecta Local está sendo desenvolvido no âmbito de um curso Técnico em Informática. Ele não é o Projeto Integrador do curso de Análise e Desenvolvimento de Sistemas da Uniube.

## Vitrine de serviços em destaque

A seção de serviços da Home exibe no máximo três cartões e escolhe uma única origem por ambiente:

- **Planilha acessível:** exibe até três serviços reais retornados pelo catálogo público.
- **Planilha indisponível:** exibe até três serviços fictícios locais de demonstração.

A decisão usa o sucesso das consultas públicas ao catálogo pelo gateway, não o nome da branch. Portanto, a `dev` e qualquer outra branch Preview com as configurações de integração necessárias usam dados reais; branches sem acesso ao Apps Script/planilha permanecem com os exemplos fictícios. A grade não mistura serviços reais e fictícios para completar três posições.


## Estado atual — 14/12/2026

A branch `dev` contém a demonstração acadêmica funcional do Conecta Local. O resumo abaixo descreve o código que está integrado; não representa homologação para produção.

**Entregas funcionais integradas:**
- **PRs #22–#26 — base operacional:** autorização por papel/propriedade, ciclo de vida de serviços, cobertura por municípios e gerenciamento de imagens no Drive.
- **PRs #28–#29 — catálogo público:** homepage, catálogo `/servicos`, categorias `/categorias`, detalhe `/servicos/:serviceId`, galeria e entrega segura de imagens por gateway same-origin.
- **PRs #32–#34 — conta profissional:** edição do perfil, foto de perfil e alteração demonstrativa de e-mail com reautenticação e revogação de sessões antigas. Não há envio real de e-mail.
- **PRs #49–#57 — área profissional:** dashboard, indicadores de gestão, edição de serviços e gerenciamento de imagens.
- **PRs #62–#64 — carregamento do catálogo:** skeletons contextuais e cache em memória compartilhado.
- **PRs #69–#70 — navegação e busca:** rolagem suave entre rotas e busca lexical por relevância, sinônimos, prefixos e tolerância limitada a erros de digitação.
- **PRs #72–#76 — evolução funcional:** modalidades de preço, pesquisa local em Meus serviços, perfil público individual, personalização da vitrine e solicitação de orçamento encaminhada ao WhatsApp.
- **Perfil público individual:** rota `/profissionais/:professionalId`, projeção pública sanitizada e serviços publicados paginados em lotes de até 12 por solicitação.
- **Diretório público de profissionais:** rota `/profissionais`, com perfis deduplicados a partir dos serviços reais carregados pelo catálogo. O perfil individual também exibe até três recomendações de outros profissionais antes do FAQ.
- **Avatares nos cartões:** os cartões compartilhados podem exibir a foto pública elegível do profissional, com fallback quando não existe foto ou o carregamento falha.
- **PR #88 — atualização adaptativa do catálogo:** revalidação compartilhada a cada 15 segundos com a aba visível, suspensão em segundo plano, reconciliação ao retornar foco/visibilidade, deduplicação de chamadas em andamento e retry de 30 segundos.
- **Commit de código `03acb17` (14/12):** refinamento dos títulos das seções de perfil/recomendações e remoção de elementos visuais redundantes; não altera contratos de API nem persistência.

**Estado operacional verificado em 14/12/2026:**
- Branch de integração: `dev`, HEAD `ceab0420e9d2d6e46135962226bf94b33040c8eb`. O commit de código mais recente é `03acb17e215807fc8d1063d3c91196dfe44090de`; o HEAD atual inclui a atualização automática do contexto.
- Preview: [abrir demonstração atual da branch dev](https://home-service-64091fhrv-kleber-goncalves-s-projects.vercel.app/).
- Deployment Vercel: `dpl_8HVFKuyWQ8zFD43qFDUjRktmyEd2`, estado `READY`, no commit `ceab042`.
- GitHub Actions **Validate Home Service #1782** e **AI Context — Synchronize #1152** concluíram com sucesso para o commit de código `03acb17`; o status Vercel do HEAD `ceab042` também está `success`.
- Production (`main`) permanece no commit `49354a46863d5a5eb36ce32e450b975d4087fe3b`; não foi alterada.

**Frente ainda em revisão:** a PR [#87 — arrastar imagens no painel](https://github.com/kleber-goncalves/home-service/pull/87) continua aberta e isolada da `dev`. O seletor atual em `dev` ainda usa seleção tradicional de arquivos. A PR relata CI e Preview aprovados, mas a validação visual manual do arraste/soltura continua pendente.

**Limitações conhecidas da demonstração:** não há envio real de e-mail, recuperação de senha, painel administrativo funcional, fluxo de denúncias/moderação, gestão administrativa de categorias/cidades ou métricas reais de visualizações/cliques. A busca pública é lexical, não semântica por IA. O diretório `/profissionais` usa a amostra de até 100 serviços devolvida por `public.services`; não inclui perfis sem serviços publicados nem garante representar profissionais que não estejam nesses registros. O sistema não possui avaliações/notas de clientes e não deve simular estrelas ou contagens. Agendamento, chat interno, pagamentos e contratação continuam fora do MVP. A pesquisa com a comunidade permanece pendente de orientação acadêmica. A `main`/Production segue sem backend de negócio habilitado.

O projeto é acadêmico, usa dados fictícios e não deve receber credenciais ou dados pessoais reais. Não é serviço comercial ou marketplace transacional.

- **Repositório:** https://github.com/kleber-goncalves/home-service
- **Frontend:** React, JavaScript/JSX, Vite 8 e Tailwind CSS 4.
- **Gateway HTTP:** Vercel Functions em `api/`, com regras em `server/app-gateway.js`.
- **Backend de negócio:** Google Apps Script em `apps-script/conecta-local/Code.gs`.
- **Persistência operacional:** Google Sheets nas abas `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CATEGORIAS`, `CIDADES`, `SERVICOS`, `SERVICO_CIDADES`, `IMAGENS` e `AUDITORIA`.
- **Orientação a objetos:** classes `Usuario`, `Profissional` e `Servico` em `server/domain-entities.js`.
- **POC-04:** experimento independente de sessão sintética, integrado ao repositório, mas desabilitado e fora da autenticação principal; consulte `docs/POC_04_SESSOES.md`.

**Qualidade e desempenho:** as verificações automatizadas do commit de código atual passaram. Ainda não há, nesta atualização, uma nova auditoria visual completa em navegador, Lighthouse/Core Web Vitals para todas as rotas e viewports ou teste de carga. Não inferir métricas de desempenho apenas pelo sucesso do build.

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
