<p align="center">
  <img src="./public/Logo%20AgiPerto%20com%20%C3%8Dcone%20de%20Localiza%C3%A7%C3%A3o-sm-fund-soz.png" alt="Logo AgiPerto" width="180" />
</p>

<h1 align="center">AgiPerto — Conecta Local</h1>
<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Plus+Jakarta+Sans&weight=700&size=23&pause=1000&color=2563EB&center=true&vCenter=true&width=850&lines=DESCOBRIR+%E2%86%92+CONHECER+%E2%86%92+CONTATAR;Servi%C3%A7os+locais+mais+perto+de+voc%C3%AA" alt="Descobrir, conhecer e entrar em contato" />
</p>
<p align="center"><strong>Uma plataforma regional proposta para aproximar pessoas que procuram serviços de profissionais autônomos e pequenos empreendedores.</strong></p>
<p align="center"><strong>🎓 Projeto desenvolvido para fins acadêmicos. Não é um marketplace comercial nem um serviço homologado para receber dados reais.</strong></p>

<p align="center">
  <a href="https://agiperto.vercel.app/">🌐 Demonstração</a> •
  <a href="https://agiperto.vercel.app/servicos">🔎 Catálogo</a> •
  <a href="https://agiperto.vercel.app/categorias">🗂️ Categorias</a> •
  <a href="https://agiperto.vercel.app/profissionais">👥 Profissionais</a> •
  <a href="https://github.com/kleber-goncalves/home-service">💻 Repositório</a>
</p>
<p align="center">
  <a href="https://github.com/kleber-goncalves/home-service/actions/workflows/validate.yml"><img src="https://github.com/kleber-goncalves/home-service/actions/workflows/validate.yml/badge.svg?branch=main" alt="GitHub Actions" /></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111827" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white" alt="Vercel" />
</p>

---

## Navegação
- [Visão geral](#visão-geral)
- [Tema e objetivos](#tema-e-objetivos)
- [Como funciona](#como-funciona)
- [Funcionalidades](#funcionalidades)
- [Rotas](#rotas)
- [Arquitetura](#arquitetura)
- [Segurança e dados](#segurança-e-dados)
- [Tecnologias](#tecnologias)
- [Executar localmente](#executar-localmente)
- [Testes](#testes)
- [Documentação](#documentação)
- [Limitações e contexto acadêmico](#limitações-e-contexto-acadêmico)

## Visão geral

**AgiPerto** é a identidade atual da aplicação construída a partir da proposta acadêmica **Conecta Local**. É uma plataforma web regional que organiza a descoberta de serviços e apresenta informações públicas de profissionais autônomos e pequenos empreendedores.

A aplicação funciona como uma **vitrine e diretório de serviços**: o visitante pesquisa, conhece o serviço e o profissional e pode iniciar o contato pelo WhatsApp público informado pelo profissional. O AgiPerto não intermedeia contratação.

O desenvolvimento foi realizado para **fins acadêmicos**, demonstrando programação web, modelagem de dados, integração, orientação a objetos, segurança e testes. Os cadastros e cenários de demonstração devem ser fictícios.

## Tema e objetivos

O tema é a **aproximação entre pessoas que procuram serviços locais e profissionais autônomos ou pequenos empreendedores**, por meio de uma plataforma organizada por serviços, categorias e municípios.

A proposta parte da hipótese de que a divulgação de serviços pode estar dispersa em indicações pessoais, grupos de mensagens, redes sociais e anúncios individuais. O projeto utiliza Capelinha/MG como referência territorial, mas essa hipótese ainda precisa ser validada por pesquisa de campo com moradores e profissionais. O protótipo não comprova, por si só, demanda real da população.

**Objetivos:** reunir serviços em uma interface de consulta; apoiar a divulgação de profissionais; organizar a descoberta por categoria e município; facilitar o contato direto; e praticar desenvolvimento fullstack e fundamentos de engenharia de software.

## Como funciona

- **Visitante:** pesquisa um serviço, filtra por município, consulta detalhes e perfil e pode preencher uma solicitação de orçamento que abre o WhatsApp do profissional.
- **Profissional:** realiza cadastro/login demonstrativos, atualiza o perfil, cria e edita serviços, define preço e cidades atendidas, gerencia imagens e acompanha indicadores do próprio catálogo.

~~~mermaid
flowchart TD
  A[Visitante] --> B[Pesquisa e catálogo]
  B --> C[Detalhe ou perfil]
  C --> D[Orçamento pelo WhatsApp]
  E[Profissional] --> F[Cadastro e login]
  F --> G[Área profissional]
  G --> H[Perfil e serviços]
  G --> I[Imagens, cidades e dashboard]
~~~

## Funcionalidades

### 🔎 Catálogo, busca e categorias
- Homepage, catálogo público e página de categorias.
- Busca lexical por informações do serviço e do profissional, com pontuação, sinônimos, prefixos e tolerância limitada a erros de digitação.
- Filtros por categoria e município; parâmetros de pesquisa preservados na URL.
- Estados de carregamento, erro e resultados vazios, skeletons e cache compartilhado.
- Atualização adaptativa do catálogo a cada 15 segundos enquanto a página está visível; suspensão em segundo plano e reconciliação ao retornar o foco.

A busca atual é lexical, não semântica por inteligência artificial.

### 🧰 Serviços e profissionais
- Página de detalhes com descrição, categoria, profissional, localidade, preço e galeria de até cinco imagens.
- Cinco modalidades de preço: fixo, a partir de, a combinar, sob consulta ou não informar.
- Diretório de profissionais e perfil público individual com apresentação, foto opcional, WhatsApp e serviços publicados.
- Perfil individual com carregamento de até 12 serviços por solicitação e recomendações de até três profissionais.

O diretório geral deriva da amostra de até 100 serviços do catálogo; não é uma listagem ilimitada de todos os profissionais.

### 📍 Municípios e CEP
Pesquisa por nome, UF ou código IBGE, consulta de CEP pelo ViaCEP e resolução do município no catálogo interno. A sincronização registrada em 10/12/2026 identificou 5.571 municípios na fonte do IBGE.

### 💬 Orçamento pelo WhatsApp
O visitante informa município, região, prazo e descrição. A aplicação prepara uma mensagem e abre o WhatsApp do profissional. Isso não cria pedido interno, não agenda horário e não confirma contratação.

### 🧑‍🔧 Área profissional
- Cadastro demonstrativo, login, sessão e logout.
- Edição de dados públicos e foto de perfil.
- Alteração demonstrativa de e-mail com reautenticação e código na interface.
- Criação/edição de serviços, categorias, preços e municípios atendidos.
- Publicação, pausa, remoção lógica e filtros de situação.
- Upload, substituição e remoção de imagens.
- Dashboard com situação dos serviços, distribuição por categoria/município e cobertura de imagens. Não mede visitas, cliques ou conversões.

## Rotas

| Rota | Conteúdo |
|---|---|
| <code>/</code> | Homepage |
| <code>/servicos</code> | Catálogo e filtros |
| <code>/categorias</code> | Categorias ativas |
| <code>/servicos/:serviceId</code> | Detalhes do serviço |
| <code>/profissionais</code> | Diretório público |
| <code>/profissionais/:professionalId</code> | Perfil público |

A área profissional é acessada pelo fluxo de conta; o dashboard é destinado ao próprio profissional, não é um painel administrativo global.

## Arquitetura

~~~mermaid
flowchart TB
  U[Visitante ou profissional] --> FE[React + Vite]
  FE --> VG[Vercel Functions<br/>Gateway HTTP]
  VG -->|Chamada assinada| AS[Google Apps Script]
  AS --> SH[(Google Sheets)]
  AS --> GD[(Google Drive)]
  VG --> GD
~~~

| Camada | Responsabilidade |
|---|---|
| React + Vite | Interface, navegação e formulários |
| Vercel Functions | Gateway HTTP e validação de entrada |
| Google Apps Script | Regras de negócio, autenticação e autorização |
| Google Sheets | Persistência operacional e auditoria |
| Google Drive | Armazenamento de imagens |

## Segurança e dados

O protótipo aplica hash de senhas com Argon2id, sessões com cookie <code>HttpOnly</code>, proteção CSRF, assinatura HMAC entre gateway e Apps Script, timestamp e nonce contra replay, validação de origem e entradas, verificação de papel/propriedade e entrega controlada de imagens.

O repositório documenta quatro POCs: comunicação (POC-01), HMAC/replay (POC-02), armazenamento de senhas (POC-03) e sessão sintética (POC-04). A POC-04 permanece desabilitada e isolada do login principal.

As dez abas operacionais são: <code>USUARIOS</code>, <code>PROFISSIONAIS</code>, <code>SESSOES</code>, <code>CODIGOS_VERIFICACAO</code>, <code>CATEGORIAS</code>, <code>CIDADES</code>, <code>SERVICOS</code>, <code>SERVICO_CIDADES</code>, <code>IMAGENS</code> e <code>AUDITORIA</code>. Google Sheets atende ao escopo didático; não é banco relacional transacional para alta concorrência. Esses controles não equivalem a auditoria independente ou certificação de segurança.

## Tecnologias

| Área | Tecnologias |
|---|---|
| Frontend | React 19, JavaScript/JSX, Vite 8, Tailwind CSS 4 |
| Interface | GSAP, Framer Motion, Lenis, Lucide React, Radix UI |
| Gráficos | Recharts |
| Gateway e backend | Node.js, Vercel Functions, Google Apps Script |
| Dados | Google Sheets e Google Drive |
| Segurança | hash-wasm/Argon2id, HMAC e CSRF |
| Localidades | IBGE e ViaCEP |
| CI/CD | GitHub Actions e Vercel |

## Executar localmente

**Pré-requisitos:** Node.js 24 recomendado, npm e Git.

~~~bash
git clone https://github.com/kleber-goncalves/home-service.git
cd home-service
npm ci
npm run dev
~~~

O comando inicia o frontend Vite. A integração completa com Vercel Functions e Apps Script depende de infraestrutura e variáveis server-side configuradas. Consulte os documentos de ativação e use apenas o ambiente de demonstração.

Segredos não devem utilizar o prefixo <code>VITE_</code> nem ser enviados ao navegador.

## Testes

~~~bash
npm run lint
npm run check:occurrences
npm run test:authorization
npm run test:images
npm run test:public-catalog
npm run test:professional-services
npm run test:service-quote
npm run test:cities
npm run test:loo
npm run test:ui-effects
npm run build
npm audit --audit-level=high
~~~

Também existem os scripts de teste das POCs 01 a 04. O GitHub Actions executa validações em pushes e Pull Requests; testes aprovados não substituem auditoria ou homologação de produção.

## Documentação

- [Contexto técnico](docs/AI_CONTEXT.md)
- [Especificação do MVP](docs/ESPECIFICACAO_MVP.md)
- [Arquitetura Apps Script](docs/ARQUITETURA_APPS_SCRIPT.md)
- [Modelagem de dados](docs/MODELAGEM_DADOS.md)
- [Protótipo funcional](docs/PROTOTIPO_DEMO_LOCAL.md)
- [POC-01 — Comunicação](docs/POC_01_COMUNICACAO.md)
- [POC-02 — HMAC](docs/POC_02_ASSINATURA_GATEWAY.md)
- [POC-03 — Senhas](docs/POC_03_ARMAZENAMENTO_SENHAS.md)
- [POC-04 — Sessões](docs/POC_04_SESSOES.md)
- [Plano do catálogo](docs/PLANO_CATALOGO_PUBLICO_E_NAVEGACAO.md)
- [Plano de municípios e CEP](docs/PLANO_CIDADES_E_CONSULTA_CEP.md)
- [Plano de desempenho](docs/PLANO_DESEMPENHO_CACHE_E_SINCRONIZACAO.md)
- [Registro de ocorrências](docs/REGISTRO_DE_OCORRENCIAS.md)

## Limitações e contexto acadêmico

O **AgiPerto / Conecta Local foi desenvolvido para fins acadêmicos**. Seu tema é utilizar uma plataforma web regional para aproximar pessoas que procuram serviços de profissionais autônomos e pequenos empreendedores, organizar informações públicas e facilitar o contato direto.

Não fazem parte do escopo atual: pagamentos, agendamento, contratação dentro da plataforma, chat interno, envio real de e-mails, recuperação de senha por e-mail, painel administrativo funcional, gestão administrativa de categorias/cidades, denúncias/moderação, avaliações de clientes, métricas de audiência e busca semântica por IA.

Utilize somente dados fictícios. Não insira senhas pessoais, documentos, telefones privados ou dados reais de clientes. O deploy público não significa homologação para receber dados pessoais ou operar comercialmente. Apps Script e Sheets possuem cotas e limites operacionais.

A necessidade específica da comunidade local permanece uma hipótese a ser investigada por pesquisa de campo. O objetivo acadêmico é demonstrar análise e projeto de sistemas, modelagem, programação web, orientação a objetos, integração, segurança e testes — não afirmar a existência de um negócio validado.

**Desenvolvimento:** [Kleber Gonçalves](https://github.com/kleber-goncalves)  
**Repositório:** [kleber-goncalves/home-service](https://github.com/kleber-goncalves/home-service)  
**Demonstração:** [agiperto.vercel.app](https://agiperto.vercel.app/)

**Licença:** o repositório não declara atualmente uma licença open source.
