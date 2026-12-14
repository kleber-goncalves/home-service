# Design System — Conecta Local

> **Status:** fotografia da identidade implementada com tokens semânticos centrais em consolidação  
> **Levantamento:** 03/12/2026  
> **Base técnica:** `dev`, commit `2e15e1780545bfeb7178539e63c05ebbc62b44e4`  
> **Ambiente:** Preview `READY`, deployment `dpl_E88qGotTVjpT1Kdd6w6TL2GuCiXR`

## 1. Objetivo e escopo

Este documento registra a linguagem visual que o Conecta Local apresenta neste estágio do desenvolvimento. Ele reúne padrões já perceptíveis na interface, valores encontrados nos estilos e características dos principais componentes públicos.

**Este é um registro do estado atual (as-is), não uma especificação definitiva.** Os valores abaixo descrevem o que está implementado no código de referência. Eles não significam que todos os componentes já seguem uma escala única, que todos os breakpoints estejam padronizados ou que a interface tenha passado por uma validação visual completa em todos os dispositivos.

O documento foi criado para dar continuidade às próximas decisões visuais sem perder a direção que já surgiu no projeto. Inconsistências conhecidas permanecem registradas como parte do estado atual; a inclusão deste arquivo não executa correções, refatorações ou alterações de interface.

**Atualização de 03/12/2026:** a interface agora também inclui preenchimento radial animado em botões e links `AppLink` usando Motion (PRs #65–#68) e rolagem suave entre rotas com Lenis (PR #69). O estado dos botões/links deve ser considerado ao revisar estados de hover, foco, movimento reduzido e contraste. A implementação dessas interações não significa que todos os componentes tenham passado por homologação visual em todos os viewports.

## 2. Direção visual

A linguagem visual atual pode ser descrita como:

**Minimalismo editorial com tipografia expressiva, grandes superfícies arredondadas, fotografias em destaque e contraste entre áreas claras e escuras.**

Características observadas:

- **Composição editorial:** títulos grandes, hierarquia tipográfica evidente e blocos de conteúdo organizados em áreas bem definidas.
- **Geometria arredondada:** Hero, cartões de destaque, cartões de serviço, FAQ e painel do rodapé usam raios de borda visualmente expressivos.
- **Superfícies suaves:** fundos brancos e cinza muito claro convivem com gradientes azul-claro e amarelo-pálido.
- **Contraste:** o rodapé cria um encerramento escuro e destacado em relação às seções claras.
- **Fotografia como conteúdo:** imagens de serviços são usadas em cartões, destaques e composições sobrepostas.
- **Ícones lineares:** a interface utiliza ícones da biblioteca `lucide-react`, geralmente com traço simples e sem preenchimento pesado.

A proposta atual não corresponde a um uso sistemático de glassmorphism ou neumorphism. O resultado é mais próximo de uma interface editorial contemporânea com cartões arredondados e superfícies limpas.

## 3. Cores

### 3.1. Tema Tailwind

O bloco `@theme` de `src/index.css` declara as seguintes cores:

| Token | Valor |
|---|---|
| `--color-brand-50` | `#EFF6FF` |
| `--color-brand-100` | `#DBEAFE` |
| `--color-brand-500` | `#1558D6` |
| `--color-brand-600` | `#0F49B7` |
| `--color-brand-700` | `#0E3474` |
| `--color-navy-900` | `#102849` |

### 3.2. Variáveis globais em `:root`

O mesmo arquivo declara variáveis globais adicionais:

| Variável | Valor | Uso observado |
|---|---|---|
| `--brand` | `#1558D6` | Cor de ação e destaque em componentes |
| `--brand500` | `#EFF6FF` | Fundo claro de estado selecionado |
| `--brand-dark` | `#0E3474` | Variação escura da cor de marca |
| `--navy` | `#102849` | Texto principal do Hero |
| `--ink` | `#172B49` | Cor base do texto |
| `--muted` | `#64748B` | Texto secundário |

### 3.3. Tokens semânticos centrais — atualização de 30/11/2026

A base global foi consolidada em variáveis semânticas no `:root`, preservando aliases para não exigir uma migração massiva de todos os estilos existentes.

| Token semântico | Valor | Uso |
|---|---|---|
| `--color-brand-primary` | `#1558D6` | Ação principal e links |
| `--color-brand-hover` | `#0F49B7` | Estado de hover/ênfase |
| `--color-brand-strong` | `#0E3474` | Azul escuro de marca |
| `--color-brand-soft` | `#EFF6FF` | Superfície azul suave |
| `--color-brand-border` | `#BFD2F2` | Bordas de controles e superfícies |
| `--color-text-primary` | `#172B49` | Texto principal |
| `--color-text-strong` | `#102849` | Títulos e contraste forte |
| `--color-text-muted` | `#64748B` | Texto secundário |
| `--color-surface` | `#FFFFFF` | Superfície principal |
| `--color-surface-muted` | `#F6F7F7` | Fundo secundário |
| `--color-border` | `#E1E9F3` | Bordas neutras |
| `--color-focus` | `#74A9FF` | Foco de teclado |

Os aliases `--brand`, `--brand500`, `--brand-dark`, `--navy`, `--ink` e `--muted` continuam disponíveis durante a migração gradual. Cores de status, gráficos, feedback e ilustrações permanecem contextuais; não devem ser forçadas a usar a cor primária.

### 3.4. Cores locais das seções

Além das variáveis globais e do tema Tailwind, existem valores definidos diretamente nos estilos dos componentes:

| Cor | Valor | Onde aparece |
|---|---|---|
| Branco | `#FFFFFF` | Fundo geral e cartões |
| Preto quase absoluto | `#050505` | Painel do SiteFooter |
| Preto de texto | `#111111` / `#171717` | Títulos e perguntas da FAQ |
| Cinza de superfície | `#F6F7F7` | LocalServiceOverview e vitrine de serviços |
| Cinza de acordeão | `#F4F4F4` | Itens fechados da FAQ |
| Cinza de hover | `#F0F0F0` | Hover dos itens da FAQ |
| Azul-claro | `#97DCFF` com transparência | Início dos gradientes do Hero e destaque por categoria |
| Amarelo-pálido | `#FAFDEA` / `#F9FFD3` | Final dos gradientes |
| Turquesa | `#42D4C4` | Indicador no Footer |
| Turquesa | `#33C9BF` | Detalhe decorativo da FAQ |

Gradientes encontrados:

- Hero e painel de informações por categoria: `linear-gradient(180deg, #97dcffc8 0%, #fafdea 100%)`.
- Resumo do serviço em destaque: `linear-gradient(180deg, #97dcffc8 0%, #f9ffd3 100%)`.

**Observação do estado atual:** a escala principal do Tailwind e os tokens semânticos de `:root` agora compartilham a mesma base azul/navy. Cores locais de componentes, gráficos, estados e ilustrações ainda coexistem por intenção; sua redução exige revisão visual para não apagar significados.

## 4. Tipografia

### Família principal

A tipografia principal é **Plus Jakarta Sans**, carregada pelo Google Fonts em `src/index.css`, com pesos variáveis de 200 a 800 e suporte a itálico.

### Características observadas

- Títulos de seção usam pesos fortes, geralmente entre 800 e 900.
- Títulos de destaque usam tamanho responsivo com `clamp()`.
- O espaçamento entre letras costuma ser negativo nos títulos, reforçando a composição editorial.
- Textos de apoio usam cinzas e line-height mais aberto.
- Labels, categorias e pequenos identificadores costumam utilizar peso forte, caixa alta e letter-spacing positivo.

### Exemplos encontrados

| Elemento | Estilo observado |
|---|---|
| Hero | Peso 800; tamanho fluido; line-height próximo de 1.025 |
| Títulos da vitrine por categoria | Peso 900; letter-spacing negativo |
| Título da FAQ | Peso 850; letter-spacing `-0.075em` |
| Título dos cartões de serviço | Peso 800 |
| Headline do Footer | Peso 850; line-height 1.02 |
| Labels de categoria | Peso 800; caixa alta e espaçamento positivo |

Os tamanhos variam entre componentes e breakpoints; os exemplos acima descrevem a implementação atual, não uma escala tipográfica global.

## 5. Curvas e formas

O arredondamento é uma das características mais visíveis da identidade atual. Os valores abaixo foram encontrados nos estilos dos componentes.

### 5.1. Raios observados

| Elemento | Desktop / base | Ajuste responsivo observado |
|---|---:|---:|
| Hero content | 46 px pela classe utilitária | Mantém a classe nos estilos consultados |
| Cartão de destaque por categoria | 46 px | 14 px em telas até 640 px |
| Cartão público de serviço (homepage e catálogo) | 46 px | 19 px em telas até 640 px |
| Imagem do cartão de serviço | 26 px | 14 px em telas até 640 px |
| Foto da composição LocalServiceOverview | 25 px | 21 px até 900 px; 18 px até 380 px |
| Item da FAQ | 31 px | 23 px até 620 px |
| Painel do Footer | `clamp(26px, 3vw, 40px)` | 29 px até 760 px; 24 px até 420 px |
| Botão de contato por categoria | 15 px | Valor base observado |
| Botão de ação do Footer | 9 px | Valor base observado |
| Tag de exemplo/fotos | 999 px | Formato pill |

### 5.2. Linguagem das formas

- Grandes cartões e painéis usam curvas amplas.
- Imagens internas usam curvas menores que o cartão que as contém.
- Botões e controles possuem arredondamento intermediário.
- Tags e indicadores curtos podem usar formato totalmente arredondado (`999px`).
- A galeria do LocalServiceOverview usa cartões fotográficos sobrepostos, com pequenas rotações e sombras.

Os valores não estão centralizados em tokens de raio compartilhados. A tabela é um inventário dos valores atuais.

## 6. Superfícies, profundidade e bordas

### Superfícies

- Fundo geral predominantemente branco.
- Seções de conteúdo podem usar cinza muito claro (`#F6F7F7`).
- Cartões de serviço usam fundo branco e borda cinza discreta.
- FAQ usa blocos cinza-claro com alteração sutil de fundo no hover e borda quando abertos.
- Footer usa um painel preto dentro de uma área externa branca.

### Sombras e bordas

- Cartões de serviço recebem sombra suave, com aumento de profundidade no hover.
- Imagens sobrepostas da seção de indicadores usam borda branca e sombra para separação visual.
- Formulário do Hero possui borda azulada discreta e sombra mais ampla.
- O painel escuro do Footer usa linhas divisórias brancas com baixa opacidade para separar os grupos e o rodapé legal.

A profundidade é usada de forma localizada; a interface não depende de sombras fortes em todos os componentes.

## 7. Layout e composição

### Containers e largura

A implementação atual combina diferentes estratégias:

- Containers com largura total e espaçamentos laterais por breakpoint.
- Trechos que utilizam `max-w-7xl` e centralização.
- Classes utilitárias aplicadas diretamente no JSX.
- Espaçamentos e larguras definidos com valores fixos ou `clamp()` no CSS.

Algumas seções recentes usam a composição `w-full px-4 sm:px-6 lg:px-29`. O Footer utiliza um painel interno com largura total. Ainda não existe uma única regra de container aplicada uniformemente a todas as seções.

### Espaçamento

O CSS combina:

- Valores em pixels.
- Unidades rem.
- Espaçamentos responsivos com `clamp()`.
- Padding e gap definidos no próprio componente.
- Classes utilitárias do Tailwind no JSX.

O uso de `clamp()` é recorrente em títulos, espaçamentos e dimensões de áreas de destaque.

## 8. Componentes e padrões visuais atuais

### 8.1. SiteHeader

Arquivo: `src/components/home/site-header.jsx`

- Cabeçalho branco, sticky, com superfície limpa, borda inferior discreta e sombra muito suave.
- Marca Conecta Local posicionada à esquerda.
- Navegação desktop enxuta com menu suspenso “Serviços” (todos os serviços e categorias) e acesso “Seja um profissional”.
- Campo de busca horizontal e expansível à direita da navegação; envia a palavra-chave ao catálogo por meio do parâmetro `q`.
- Os botões “Entrar” e “Criar conta” permanecem imediatamente à direita da busca; quando há sessão, essa área é substituída pelo menu da conta.
- Em telas de até 960 px, a navegação, a busca e as ações de acesso são agrupadas em um menu móvel expansível, que mantém a busca e os links de autenticação.
- A busca do header preserva categoria e cidade quando submetida a partir de `/servicos`; a busca completa do Hero continua oferecendo os campos de serviço e localidade.

### 8.2. HeroSearch

Arquivo: `src/components/home/hero-search.jsx`

- Área principal com fundo em gradiente azul-claro e amarelo-pálido.
- Conteúdo centralizado.
- Título grande e expressivo.
- Formulário de busca em superfície branca, com campos de serviço e localidade.
- Imagens decorativas nas extremidades do Hero.
- Campo de busca em grade no desktop e empilhado em telas menores.

### 8.3. CategoryFeaturedServices

Arquivo: `src/components/home/category-featured-services.jsx`

- Título de seção grande e escuro.
- Abas de categoria com ícones Lucide.
- Categoria selecionada destacada com fundo azul.
- Painel principal dividido em informações, fotografia e resumo do serviço.
- Cartões de destaque com gradientes azul-claro e amarelo-pálido.
- Composição em três áreas no desktop, reorganizada em telas menores.

### 8.4. LocalServiceOverview

Arquivo: `src/components/home/local-service-overview.jsx`

- Fundo cinza muito claro.
- Texto editorial com tipografia grande.
- Composição de até três fotografias sobrepostas.
- Fotos com borda branca, sombra e leve rotação.
- Quatro indicadores dinâmicos em grade.
- Os indicadores podem usar traço de ausência (`—`) durante carregamento ou quando há erro, conforme os dados recebidos.

### 8.5. Cartões públicos de serviços

Arquivos:
- `src/components/home/featured-service-card.jsx`
- `src/pages/HomePage.jsx`
- `src/pages/ServicesPage.jsx`

O componente `HomeFeaturedServiceCard` é compartilhado pela vitrine de serviços da homepage (`public-home-services`) e pelo catálogo completo (`/servicos`). As duas páginas usam o mesmo cartão e os mesmos estilos, evitando implementações visuais paralelas.

- Cartões brancos, com fotografia no topo, cantos amplos e superfícies discretas.
- Categoria, título, descrição e ícone ilustrativo.
- Metadados de atendimento/localidade e profissional responsável, com ícones lineares e valores que podem quebrar linha em nomes longos.
- Identificação visual para exemplos fictícios e contador de fotos adicionais.
- Ação contextual: “Ver catálogo” para exemplos fictícios e “Ver detalhes” para serviços publicados.
- Rodapé organizado em coluna: os metadados ocupam a largura disponível e a ação fica alinhada à direita abaixo deles, mantendo a leitura em cartões estreitos.
- Hover com pequeno deslocamento vertical e ampliação discreta da imagem.
- Grade de três cartões em telas maiores, duas colunas em telas intermediárias e uma coluna em telas menores.
- No catálogo, os links de exemplos fictícios preservam os filtros atuais na URL.

### 8.6. FAQSection

Arquivo: `src/components/home/home-sections.jsx`

- A homepage não exibe mais a seção “Como funciona”; a navegação principal não inclui esse atalho.
- A FAQ apresenta layout editorial dividido em duas colunas no desktop.
- Coluna de introdução com ilustração decorativa, título e texto de apoio.
- Coluna de perguntas com blocos cinza-claro e grandes curvas.
- Acordeão nativo com `details/summary`.
- Indicador visual de mais/menos para representar estado fechado/aberto.
- Em telas menores, a introdução fica acima da lista.

### 8.7. Autenticação (login, cadastro e confirmação)

Arquivo: `src/pages/AuthDemoPage.jsx`

- Página de autenticação alinhada ao minimalismo editorial do projeto.
- Composição em duas áreas no desktop: painel de apresentação com gradiente azul-claro/amarelo-pálido e cartão branco de formulário.
- Painel de apresentação com tipografia Plus Jakarta Sans expressiva, texto em azul-marinho e curvas amplas.
- Cartão de autenticação com superfície branca, borda discreta, sombra suave e raio amplo.
- Campos com altura confortável, fundo quase branco, bordas suaves e foco azul visível.
- Botão principal azul, de largura total, com cantos arredondados.
- Avisos de demonstração e feedbacks preservam contraste e distinção semântica.
- Em telas de até 820 px, a composição passa a uma coluna; em telas estreitas, os campos em grade são empilhados.
- O cadastro profissional é progressivo, dividido em três etapas: dados pessoais, contato e perfil, e segurança da conta.
- O formulário apresenta indicador de progresso, valida os campos visíveis antes de avançar e permite voltar sem perder os dados preenchidos.
- O envio para `auth.register` ocorre somente na última etapa; a confirmação de e-mail existente permanece como etapa posterior do fluxo.
- O redesign altera apenas a apresentação e a organização do cadastro; contratos de API, validações de segurança, login, sessão e confirmação permanecem os mesmos.

### 8.8. SiteFooter

Arquivo: `src/components/public/site-footer.jsx`

- Painel preto destacado do fundo branco.
- Cantos amplos.
- Área superior com marca, headline, descrição e chamadas para ação.
- Navegação organizada em cinco grupos no desktop.
- Linhas divisórias sutis.
- Informações finais de copyright e identificação do projeto.
- Em telas menores, a área superior é empilhada e as colunas são reorganizadas.

## 9. Imagens e iconografia

### Imagens

- Fotografias são utilizadas como parte importante da comunicação dos serviços.
- Imagens de cartões normalmente usam `object-fit: cover`.
- A composição de indicadores usa fotografias sobrepostas, com rotações leves.
- O estado sem imagem pode utilizar placeholders próprios.
- Imagens de exemplos são identificadas como ilustrativas quando aplicável; não representam cadastros reais.

### Ícones

- Biblioteca principal: `lucide-react`.
- Linguagem predominante: ícones lineares, com traço simples.
- Ícones são usados em navegação, categorias, localização, contato e ações.
- O tamanho varia conforme o papel visual: ícones maiores em destaque de categoria e menores em labels e ações.

## 10. Responsividade — breakpoints encontrados

O projeto utiliza breakpoints definidos por componente. Os valores observados no CSS incluem:

| Largura máxima | Exemplos de uso atual |
|---:|---|
| 1050 px | Reorganização das colunas do Footer |
| 960 px | Header troca a navegação horizontal por menu móvel; destaque por categoria reorganiza suas colunas |
| 920 px | FAQ em uma coluna |
| 900 px | Grade de cartões e composição de indicadores |
| 860 px | Ajustes adicionais do Hero e demais seções |
| 760 px | Footer empilhado e diretório em duas colunas |
| 680 px | LocalServiceOverview em uma coluna |
| 640 px | Cards de serviço e destaque por categoria em uma coluna |
| 620 px | FAQ e cabeçalho em telas menores |
| 560 px | Regras adicionais de layout existentes |
| 420 px | Ajustes finais do Footer |
| 380 px | Ajustes para larguras muito estreitas |

Esses valores são os pontos de quebra encontrados na implementação consultada. **Não representam uma escala oficial unificada.** Diferentes componentes respondem em larguras diferentes.

## 11. Movimento e estados interativos

Padrões encontrados:

- Transições curtas, frequentemente entre 150 ms e 240 ms.
- Cartões de serviço podem subir alguns pixels no hover.
- Imagens de serviço podem ampliar discretamente no hover.
- Links e botões alteram cor ou superfície no hover.
- Itens da FAQ mudam a aparência conforme o estado aberto/fechado.
- O título `home-local-overview-title`, em `src/components/home/local-service-overview.jsx`, revela a opacidade das palavras progressivamente conforme a rolagem do próprio título, usando GSAP ScrollTrigger. O gatilho começa quando o topo do título alcança 75% da viewport e termina em 25%, evitando iniciar a revelação durante a aproximação à seção.
- A revelação utiliza o GSAP já presente no projeto; não introduz Framer Motion nem adiciona uma área artificial de rolagem.
- O efeito é omitido quando `prefers-reduced-motion: reduce` está ativo; nesse caso, o título permanece totalmente legível.
- A galeria `home-local-overview-gallery`, no mesmo componente, usa GSAP ScrollTrigger para revelar primeiro a imagem central e, em seguida, expandir as imagens laterais a partir do centro até as posições originais. O movimento é executado uma vez quando a galeria entra na viewport e é omitido quando `prefers-reduced-motion: reduce` está ativo.
- A grade `category-featured-grid`, em `src/components/home/category-featured-services.jsx`, revela primeiro o card de mídia central; os cards de informações e resumo começam no centro e se expandem até suas posições reais. Os deslocamentos são calculados pelas dimensões atuais do layout, preservando a composição desktop, tablet e mobile. A entrada ocorre uma vez por serviço/categoria exibidos e respeita `prefers-reduced-motion: reduce`.
- Há regras `prefers-reduced-motion: reduce` em componentes que possuem transições ou transformações.

O movimento permanece funcional e discreto: a rolagem conduz a revelação sem deslocar o layout nem competir com a fotografia e os indicadores.

## 12. Acessibilidade e semântica visual

Existem práticas já presentes na interface:

- Uso de elementos semânticos como `header`, `main`, `section`, `nav`, `footer`, `article`, `figure` e listas.
- Rótulos e nomes acessíveis em controles e áreas de navegação.
- Ícones decorativos marcados para serem ignorados por leitores de tela quando apropriado.
- Estados de foco visível em controles específicos; a revisão de 30/11/2026 reforçou o foco de teclado em campos nativos e campos de formulário do fluxo demonstrativo.
- Uso de `details/summary` na FAQ.
- Respeito a `prefers-reduced-motion` nos componentes que possuem movimento.

Este inventário não equivale a uma auditoria de acessibilidade completa.

## 13. Estado de padronização e evolução

A identidade visual já apresenta características reconhecíveis, mas ainda está em consolidação.

Aspectos que permanecem como estão nesta fotografia:

- A paleta central agora possui tokens semânticos; cores de status, gráficos, feedback e ilustrações ainda são locais.
- Os raios de borda variam de componente para componente; os tokens de raio são uma referência inicial, não uma migração completa.
- Os breakpoints continuam distribuídos por componente. A leitura estática do CSS encontrou 63 blocos `@media` e 21 valores distintos de `max-width`; não foi feita uma unificação em massa.
- Containers e espaçamentos usam uma combinação de classes utilitárias e CSS específico.
- Algumas regras responsivas e visuais foram adicionadas em etapas diferentes.
- Alguns textos da interface ainda aparecem em português e inglês.
- A escala tipográfica e a escala de espaçamento ainda não estão centralizadas integralmente em tokens compartilhados.

Esses pontos ficam registrados para uma etapa futura de melhoria e refatoração. **Não são alterações incluídas neste documento.**

## 14. Arquivos de referência

| Área | Arquivo |
|---|---|
| Fonte global, tema e estilos | `src/index.css` |
| Cabeçalho | `src/components/home/site-header.jsx` |
| Hero e busca | `src/components/home/hero-search.jsx` |
| Destaque por categoria | `src/components/home/category-featured-services.jsx` |
| Resumo do catálogo | `src/components/home/local-service-overview.jsx` |
| Cartão público de serviço (homepage e catálogo) | `src/components/home/featured-service-card.jsx` |
| Seções Como funciona e FAQ | `src/components/home/home-sections.jsx` |
| Rodapé | `src/components/public/site-footer.jsx` |
| Autenticação | `src/pages/AuthDemoPage.jsx` |
| Composição da homepage | `src/pages/HomePage.jsx` |

## 15. Como usar este documento nas próximas alterações

Até que uma etapa específica de padronização seja realizada:

1. Use este documento para compreender a linguagem visual que já existe.
2. Ao criar uma nova seção, procure manter a hierarquia tipográfica, o contraste, as superfícies e o tratamento de imagens compatíveis com as seções atuais.
3. Reaproveite componentes e estilos existentes quando fizer sentido, sem presumir que todos os valores atuais já sejam tokens definitivos.
4. Não trate os valores deste inventário como uma escala obrigatória ou como prova de que todos os breakpoints estão validados.
5. Quando ocorrer uma refatoração visual ou estrutural relevante, atualize este documento para refletir o novo estado implementado.

---

**Resumo:** o Conecta Local está adotando uma linguagem de minimalismo editorial, grandes títulos, curvas evidentes, fotografias em destaque, superfícies claras e um Footer escuro de alto contraste. Este arquivo registra essa direção no estado atual da branch `dev`, sem antecipar a futura padronização.

## 16. Área profissional — dashboard

A área autenticada do profissional utiliza uma estrutura de dashboard com navegação lateral, preservando a linguagem visual do Conecta Local.

### 16.1. Organização e navegação

- Menu lateral fixo no desktop, com quatro destinos: Visão geral, Meus serviços, Meu perfil e Conta e segurança.
- Em telas menores, o menu lateral torna-se um painel móvel com botão de abertura e fechamento e camada de fundo.
- A navegação entre seções ocorre no próprio dashboard; não cria uma nova rota nem altera o fluxo de autenticação.
- A identidade do profissional e a ação de sair ficam no rodapé do menu lateral.

### 16.2. Superfícies e hierarquia

- Fundo de trabalho em cinza muito claro (#F6F7F7) e painéis brancos.
- Menu com borda direita discreta, sem gradientes decorativos ou efeitos de vidro.
- A cor de ação utiliza a variável global --brand (#1558D6); títulos utilizam --navy (#102849).
- Cartões de indicadores utilizam bordas suaves e valores com algarismos tabulares.
- Ícones lineares da biblioteca lucide-react.
- A interface mantém a família Plus Jakarta Sans já carregada globalmente.

### 16.3. Indicadores e gráficos

- Serviços cadastrados, publicados, em pausa e cidades atendidas são calculados a partir dos dados reais disponíveis na sessão do profissional.
- Os quatro gráficos da visão geral mostram situação dos serviços, categorias, cidades e cobertura de imagens ativas.
- Os gráficos são implementados com Recharts em src/components/ui/chart.jsx: donut com legenda selecionável, destaque de segmentos e tooltip; barras horizontais com tooltip, eixo e animação de entrada.
- O Recharts controla as animações internas dos gráficos. GSAP controla somente a entrada dos blocos da página e a transição entre seções, com limpeza por gsap.context para evitar animações acumuladas.
- A coleta de visualizações de perfil, visualizações de serviços e cliques de contato ainda não está implementada. Esses indicadores não podem ser apresentados como métricas reais.
### 16.4. Seções funcionais

- **Visão geral:** indicadores reais da conta, distribuição dos serviços e acesso rápido à gestão; métricas de audiência permanecem pendentes de coleta real.
- **Meus serviços:** mantém criação, edição, publicação, pausa, remoção lógica, municípios e imagens.
- **Meu perfil:** mantém os dados profissionais e o gerenciador de fotografia existente.
- **Conta e segurança:** mantém o fluxo demonstrativo de alteração e confirmação do e-mail.

### 16.5. Responsividade e acessibilidade

- O menu lateral é recolhido em telas de até 780 px e passa a ser aberto como painel móvel.
- Os indicadores passam a duas colunas em telas intermediárias/estreitas; gráficos são empilhados quando necessário.
- O menu usa botões nativos, estado aria-current, aria-expanded, rótulos acessíveis e camada de fechamento.
- Há link para pular diretamente ao conteúdo e foco visível nos controles de navegação.
- GSAP e Recharts desativam animações quando o usuário ativa prefers-reduced-motion; a entrada das seções e os gráficos devem permanecer utilizáveis sem movimento.
- Os gráficos expõem descrições acessíveis e os valores textuais continuam disponíveis fora do desenho SVG.

### 16.6. Arquivos de referência atualizados

| Área | Arquivo |
|---|---|
| Autenticação e encaminhamento da sessão | src/pages/AuthDemoPage.jsx |
| Página da área profissional | src/pages/ProfessionalDashboardPage.jsx |
| Gráficos interativos | src/components/ui/chart.jsx |
| Componentes de fotografia e imagens | src/components/professional/ |
| Estilos globais e dashboard | src/index.css |

Os indicadores demonstrativos não devem ser interpretados como métricas reais nem persistidos como atividade dos usuários.


## 10. Área profissional — componentes, gráficos e movimento (27/11/2026)

A área profissional utiliza componentes locais com APIs inspiradas no shadcn/ui, sem exigir a instalação integral do shadcn CLI.

- src/components/ui/card.jsx: cartões compostos reutilizáveis.
- src/components/ui/chart.jsx: gráficos Recharts responsivos, tooltips próprios, legendas acessíveis e estados vazios.
- GSAP 3.15.1: anima a entrada do cabeçalho, indicadores, cartões analíticos e painéis das demais seções. O contexto é revertido a cada navegação.
- Recharts 3.11.2: anima os segmentos do donut e as barras; tooltips mostram detalhes; a legenda do donut permite destacar um segmento com mouse, foco ou clique.

### Regras para o dashboard

- Os gráficos permanecem ligados aos dados reais da conta: situação, categoria, cidade e presença de imagens ativas.
- Não adicionar números simulados. Visualizações de perfil, de serviços e cliques em contato só podem aparecer depois da implementação da coleta e da persistência de eventos reais.
- GSAP deve cuidar do movimento de composição da página; Recharts cuida das transições SVG dos gráficos. Não animar os mesmos elementos com as duas bibliotecas.
- Respeitar prefers-reduced-motion: animações GSAP e animações dos gráficos são desativadas quando essa preferência está ativa.
- Os gráficos devem permanecer legíveis em telas estreitas, incluindo 320 px, com cartões em uma coluna, legendas sem overflow e tooltips que não ocultem os dados essenciais.
- O código de movimento precisa limpar timelines e estilos aplicados ao trocar de seção ou desmontar o dashboard.



## 17. Performance e carregamento — revisão de 30/11/2026

- As páginas passaram a usar carregamento por rota com `React.lazy`/`Suspense`; a área do profissional, que importa GSAP e Recharts, também é carregada sob demanda depois da autenticação.
- A fonte Plus Jakarta Sans é declarada no `<head>` com `preconnect`, em vez de ser descoberta por um `@import` dentro do CSS.
- O CSS ainda contém breakpoints específicos por componente; a consolidação deve ser progressiva e baseada em validação visual.
- Os dois PNGs decorativos do Hero somam 1.985.688 bytes no repositório. A conversão para WebP/AVIF e a revisão de prioridade de carregamento permanecem pendentes.
- A navegação e as páginas precisam de medição em navegador real para registrar LCP, INP e CLS. Tamanho textual de assets e build não substituem Lighthouse/Web Vitals.


## 11. Homepage — revelação progressiva por palavra (01/12/2026)

- `src/components/ui/text-reveal.jsx` implementa o efeito reutilizável `TextRevealByWord` em React JSX.
- `framer-motion` fornece `useScroll` e `useTransform`: o progresso da rolagem é dividido igualmente entre todas as palavras, cada uma com a faixa `[i / totalWords, (i + 1) / totalWords]`.
- Cada palavra tem uma camada de base com opacidade 0,3 e uma camada frontal cuja opacidade acompanha continuamente sua própria faixa de progresso. Não usar `stagger` ou duração baseada em tempo nesse efeito.
- O bloco de introdução usa uma faixa de rolagem de 200vh e mantém título e galeria em uma composição sticky de 100svh, para que o texto permaneça visível enquanto as palavras são reveladas.
- A seção usa `overflow: clip` para preservar o recorte visual sem criar o contêiner de rolagem que impediria o sticky de acompanhar a viewport.
- `prefers-reduced-motion` exibe o título completo e remove a faixa sticky/scroll adicional.


## 18. Rolagem suave global — Lenis (01/12/2026)

- `lenis@1.3.30` é inicializado uma única vez em `src/contexts/smooth-scroll-provider.jsx`, montado no ponto de entrada `src/main.jsx`, acima de `AuthProvider` e `App`. A instância permanece ativa durante a navegação entre todas as páginas públicas, autenticação e painel profissional.
- A instância usa a rolagem raiz do navegador (`window`), sem criar um contêiner artificial nem mudar a estrutura dos layouts.
- `autoRaf: false`: o ticker do GSAP conduz `lenis.raf(time * 1000)`; o evento `scroll` do Lenis sincroniza `ScrollTrigger.update`.
- `anchors: true` mantém âncoras integradas; `stopInertiaOnNavigate: true` interrompe a inércia durante navegação interna.
- `respectReducedMotion: true` respeita a preferência do sistema. `syncTouch: false` mantém o gesto de toque nativo em celulares; a suavização atua em wheel/trackpad.
- A folha oficial `lenis/dist/lenis.css` é carregada globalmente. O `scroll-behavior: smooth` global foi removido para evitar mecanismos concorrentes.
- Rolagens internas em diálogos e áreas limitadas do formulário usam `data-lenis-prevent`, preservando a rolagem nativa dentro desses elementos.
- Não criar instâncias adicionais do Lenis por página/componente. A limpeza remove o listener do ScrollTrigger, o callback do ticker e destrói a instância.
- O painel profissional usa a rolagem normal do documento e é atendido pela mesma instância raiz. Se futuramente houver um contêiner de rolagem independente, será necessária integração específica.


## 19. Animações de entrada das páginas públicas (01/12/2026)

- O hook `src/hooks/use-public-page-entrance.js` reutiliza o padrão do painel profissional: `autoAlpha` de 0 para 1, deslocamento vertical curto, easing `power2.out` e duração entre 0,42 s e 0,44 s.
- Blocos e grupos são identificados por seletores das áreas de conteúdo; grupos recebem entrada escalonada de 0,07 s por item.
- A entrada ocorre ao aproximar o bloco da viewport (`top 88%`) e é executada uma vez. Conteúdo adicionado depois pelo catálogo público e pelas etapas do cadastro é observado sem reiniciar os elementos já animados.
- Cada `.faq-item` possui seu próprio ScrollTrigger com início em `top bottom`: a entrada acontece assim que o topo da pergunta cruza a borda inferior da viewport. As perguntas entram individualmente conforme a rolagem, em vez de toda a lista receber um único stagger. A expansão/recolhimento nativo de cada pergunta permanece independente.
- Home, Categorias, Serviços, Detalhe do serviço, Página não encontrada, autenticação demonstrativa e rodapé compartilham o hook. O painel profissional mantém sua timeline atual de troca de abas.
- As animações especiais de `home-local-overview-gallery`, `category-featured-grid` e a revelação palavra por palavra do título não recebem o efeito genérico, evitando conflito entre timelines.
- `prefers-reduced-motion: reduce` desativa as entradas GSAP; o conteúdo permanece visível e utilizável.
- Não há nova dependência: o efeito utiliza GSAP e ScrollTrigger já presentes no projeto.
