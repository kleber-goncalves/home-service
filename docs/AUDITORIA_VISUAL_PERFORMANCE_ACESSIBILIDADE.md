# Auditoria de interface, performance, acessibilidade e responsividade — Conecta Local

**Data:** 30/11/2026  
**Base revisada:** branch `dev`, commit `1fb6875fe18935c6def209b1a15d9c6b2ec4d15a`  
**Preview:** [abrir demonstração](https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app)  
**Deployment:** `dpl_DYbjsM9akcGBf3FGiFXVtTJcih8A` — `READY`  
**Escopo:** páginas públicas, autenticação demonstrativa e área profissional.

> Este relatório separa evidências obtidas diretamente do repositório/Preview, inspeção estática de código e medições que ainda exigem navegador real. Não apresenta estimativas como resultados de Lighthouse.

## 1. Estado de referência

- `dev` estava no SHA `1fb6875fe18935c6def209b1a15d9c6b2ec4d15a`; `main` permaneceu em `49354a46863d5a5eb36ce32e450b975d4087fe3b`.
- PRs abertas: nenhuma na consulta de 30/11/2026.
- PR #57 foi integrada em `dev`. O responsável confirmou manualmente que criação e edição de serviços pela modal passaram. Outros cenários (descarte, erro, envio ocupado e variações de viewport) não foram declarados como testados nesta confirmação.
- O Preview respondeu HTTP 200 com o shell SPA para `/`, `/servicos`, `/categorias`, `/servicos/:serviceId` e `/?auth=demo`. O rewrite do Vercel entrega `index.html`; isso não substitui a validação visual e funcional com JavaScript executado.

## 2. Inventário e resultados estáticos

| Área | Evidência | Interpretação |
|---|---|---|
| JavaScript inicial | Asset principal com 893.425 caracteres de texto descomprimido; um único `script type=module` no HTML | Todas as páginas e dependências eram carregadas em um bundle inicial; prioridade alta para code splitting |
| CSS | Asset com 155.606 caracteres de texto descomprimido; `src/index.css` com 8.853 linhas | Folha extensa; precisa ser mantida com tokens e revisão por componente, não reescrita global |
| Imagens do Hero | PNGs de 765.672 bytes e 1.220.016 bytes (total 1.985.688 bytes / ~1,89 MiB) | Peso elevado para recursos decorativos acima da dobra; otimização WebP/AVIF recomendada |
| CSS responsivo | 63 blocos `@media`; 21 larguras máximas distintas | Breakpoints cresceram por componente; não unificar sem verificar cada layout |
| Cores | 366 valores hexadecimais distintos no CSS; 17 propriedades customizadas distintas | A paleta principal precisava de tokens semânticos; cores locais de estado/gráfico/ilustração devem continuar contextuais |
| Tipografia | Plus Jakarta Sans via `@import` no CSS | Havia uma etapa adicional para descobrir a fonte; conexão antecipada no HTML foi aplicada |
| Catálogo público | `usePublicCatalog` faz chamadas `public.services` e `public.catalog` quando cada página que usa o hook monta | Navegar entre páginas pode repetir consultas; deduplicação/cache fica como otimização posterior, com invalidação após mutações |
| Movimento | GSAP e Recharts têm verificações de `prefers-reduced-motion`; CSS tem regras globais e locais | Base positiva; a fluidez deve ser testada em dispositivo modesto e não apenas inferida do código |

O tamanho informado para JS/CSS é o texto retornado pela leitura dos assets; as respostas HTTP indicaram `content-encoding: br`. O tamanho transferido comprimido não foi medido porque a resposta veio em streaming sem `content-length`.

## 3. Performance

### Melhorias aplicadas nesta revisão

1. Rotas públicas, autenticação, catálogo, categorias, detalhes e POC passaram a ser importados sob demanda por `React.lazy`/`Suspense`.
2. O dashboard profissional passou a ser carregado somente quando a sessão leva o usuário à área profissional. Isso retira GSAP/Recharts do caminho inicial dos visitantes públicos, sujeito à confirmação do novo bundle após o build.
3. Plus Jakarta Sans agora é declarada no `<head>` com `preconnect`, evitando descobrir a folha da fonte por um `@import` dentro do CSS.

### Pendências de otimização

- Converter os dois PNGs decorativos do Hero para WebP/AVIF mantendo dimensão, transparência e aparência.
- Medir se ambas as imagens precisam ser solicitadas imediatamente; não reduzir prioridade sem comparar o resultado visual do Hero.
- Avaliar cache/deduplicação do catálogo público entre navegações, com invalidação após criação, edição, publicação, pausa, remoção e alteração de imagens.
- Verificar tamanho de cada chunk após a divisão por rotas e evitar que o dashboard volte a entrar no bundle público.
- Medir LCP, INP e CLS com navegador e perfil de rede/dispositivo definidos.

**Não medido nesta revisão:** Lighthouse Performance, LCP, INP, CLS, TBT, FCP, Speed Index ou consumo real de memória. Não devem ser registrados como aprovados sem execução.

## 4. UI/UX e identidade visual

A base reconhecível do produto é minimalismo editorial: Plus Jakarta Sans, títulos expressivos, superfícies claras, azul de ação/navy, fotografia de serviços, cartões arredondados e rodapé escuro.

As PRs #38–48 já trouxeram mudanças visuais para homepage, FAQ, cartões, navegação, autenticação, categorias e catálogo. As PRs #49–57 evoluíram a área profissional, gráficos, editor de imagens, cartões de gestão e modal de serviço. Portanto, o trabalho atual é consolidar e verificar, não redesenhar tudo novamente.

**Consolidação aplicada:** foram criados tokens semânticos centrais no `:root` e alinhada a escala azul do tema Tailwind. Aliases antigos foram preservados para reduzir risco de regressão. As cores específicas de status, gráficos, feedback e ilustrações não foram substituídas indiscriminadamente.

**Pontos a validar visualmente em navegador:**
- Consistência de header, pesquisa, botões, cards, badges, campos, estados e rodapé entre área pública e profissional.
- Hierarquia do dashboard, espaçamento dos gráficos, menu móvel e formulários.
- Estados vazios, erros, carregamento, foco, modal e imagens ausentes.
- Textos em português/inglês e variações locais de tamanhos/radios.

## 5. Acessibilidade

### Boas práticas identificadas
- Documento com `lang="pt-BR"`, meta viewport e título/descrição.
- Link para pular ao conteúdo no cabeçalho público e no dashboard.
- Uso de landmarks semânticos (`header`, `main`, `nav`, `section`, `article`, `footer`).
- Labels e nomes acessíveis em pesquisas, formulários, menus e botões de galeria.
- Imagens decorativas com `alt=""`; imagens de serviço com texto alternativo.
- Controles de navegação móveis com `aria-expanded` e `aria-controls`.
- Respeito a `prefers-reduced-motion` no CSS, GSAP e Recharts.

### Consolidação aplicada
- O foco de teclado global inclui `select` e `textarea`, além de botões, links, inputs e summaries.
- Os campos de formulário do fluxo demonstrativo receberam regra específica para manter o contorno de foco visível apesar de estilos locais.

### Verificações manuais ainda necessárias
- Percorrer todas as jornadas usando somente teclado.
- Conferir ordem do foco e retorno de foco ao fechar a modal.
- Validar contraste de texto pequeno, placeholders, estados disabled e feedback.
- Testar leitura com leitor de tela; conferir nomes, regiões e anúncios de atualização.
- Verificar zoom de 200% e reflow sem rolagem horizontal indevida.

Esta revisão de código não é uma certificação WCAG nem substitui teste com tecnologia assistiva.

## 6. Responsividade

O CSS atual contém breakpoints por componente, entre 380 px e 1.180 px, com 21 valores distintos de `max-width`. O Design System registra exemplos de 1.050, 960, 920, 900, 860, 760, 680, 640, 620, 560, 420 e 380 px. A variação não é automaticamente um bug, mas aumenta o custo de manutenção.

**Matriz manual proposta para homologação visual:**

| Viewport | Foco |
|---|---|
| 320 × 720 | Reflow mínimo, overflow, navegação e gráficos |
| 360 × 800 | Celular compacto, formulários e alvos de toque |
| 390 × 844 | Celular comum, cards e modal |
| 768 × 1024 | Tablet/viewport intermediário |
| 1024 × 768 | Desktop compacto e navegação |
| 1440 × 900 | Desktop amplo, containers e proporções |

**Estado:** a matriz ainda precisa ser percorrida em navegador real. Não há screenshots/medições por viewport anexados a este relatório.

## 7. Observabilidade e erros

- A consulta agregada de erros de runtime da Vercel não encontrou clusters nos últimos sete dias do projeto.
- A consulta de logs de runtime do deployment atual nos últimos 30 minutos não retornou entradas de erro/aviso.
- A ausência de logs não comprova ausência de erros no navegador nem a execução de todos os fluxos; o volume de requisições pode ser baixo.

## 8. Ordem recomendada

1. Confirmar que o novo build dividiu as rotas e isolou GSAP/Recharts do bundle público.
2. Fazer a matriz visual manual (320, 360, 390, 768, 1024 e 1440 px).
3. Otimizar as duas imagens do Hero e medir novamente.
4. Avaliar deduplicação/cache do catálogo com invalidação segura.
5. Completar teclado, foco, contraste e teste com leitor de tela.
6. Atualizar este relatório com screenshots e métricas reais, somente depois da execução.

## 9. Limites preservados

- Dados exclusivamente fictícios.
- Backend integrado apenas no Preview da branch `dev`.
- Nenhuma alteração ou promoção para `main`/Production.
- POC-04 permanece independente, desabilitada e fora do fluxo principal.
- O estado READY do deployment comprova build/publicação, não aprovação funcional ou visual integral.

## 10. Atualização — responsividade ultracompacta na `main` (14/12/2026)

**Base da implementação:** `main`, commit `262b50d4f109771d5e103f985df90803fb842037`.

**Arquivo alterado:** `src/index.css`. Foi adicionada uma camada específica em `@media (max-width: 349px)`, sem substituir os breakpoints existentes nem alterar a experiência acima de 349 px.

### Ajustes implementados

- **Homepage / pesquisa:** abaixo de 350 px, o campo de localização e o botão de busca passam a ocupar linhas próprias e a largura disponível. O texto auxiliar deixa de ser forçado a permanecer em uma única linha.
- **Cadastro profissional:** os três passos continuam visíveis, agora com número e rótulo empilhados dentro de cada coluna, reduzindo a compressão horizontal dos nomes.
- **Diretório de profissionais:** avatar ligeiramente menor, identidade separada da ação e botão de perfil em largura total; tipografia e espaçamento das informações foram reduzidos com moderação.
- **Dashboard profissional:** espaçamento lateral, cabeçalho, botão de menu, indicadores e ações receberam ajustes localizados para telas ultracompactas.

### Validação automatizada e publicação

- GitHub Actions — execução #1798 (`Validate Home Service`): **concluída com sucesso**.
- Passaram: auditoria bloqueante de dependências de produção, testes das POCs 01–04, autorização, cidades/CEP, imagens, catálogo público, serviços profissionais, orçamento, efeitos de interface, registro de ocorrências, ESLint e build de produção.
- Deployment Vercel Production: `dpl_54NjrmnBYX46V3wEak4q4EGqPopq` — **READY**, associado ao commit acima.
- Branch `dev` não foi alterada.

### Validação visual ainda pendente

A alteração foi baseada na inspeção estática dos estilos e passou pelo build/testes automatizados. **Não foram produzidas capturas de tela nem executada uma homologação visual em navegador nos viewports abaixo.** Portanto, os ajustes estão implementados e publicados, mas a responsividade ainda precisa ser conferida visualmente:

| Viewport | Verificações prioritárias |
|---|---|
| 349 × 643 | Pesquisa, três etapas de cadastro, cartão do profissional e menu |
| 340 × 620 | Quebras de texto, campos, botões e espaçamentos |
| 320 × 568 | Ausência de rolagem horizontal, legibilidade, alvos de toque e conteúdo dos cartões |

A validação complementar deve incluir a abertura do menu, resultados do seletor de cidades, cadastro nas três etapas, diretório de profissionais, dashboard e modais com teclado virtual. O deployment `READY` comprova publicação, não aprovação visual.


**Nota de leitura histórica:** a seção 9 registra os limites e o estado da auditoria original de 30/11/2026. As referências daquela seção a alterações exclusivas em `dev`, integração apenas em Preview e ausência de mudanças em `main` não descrevem o estado posterior. Para a revisão responsiva de 14/12/2026, prevalecem o escopo e as evidências da seção 10.

## 11. Correção do painel fixo `home-local-overview` em telas ultracompactas (14/12/2026)

**Arquivos alterados:**
- `src/components/home/local-service-overview.jsx`
- `src/index.css`

### Ajustes implementados

- O título animado passou a conter somente a mensagem principal: “Encontre serviços para cuidar da casa e da rotina sem complicar o caminho.”
- A frase explicativa sobre categorias, exemplos e catálogo foi movida para um parágrafo próprio. Com isso, deixa de ocupar a mesma hierarquia tipográfica e de participar da sequência de revelação do título.
- Para viewports com largura de até 380 px e altura de até 700 px, o painel sticky recebe altura limitada a `100svh`, composição em uma coluna, espaçamento reduzido e tipografia compactada com moderação.
- A galeria foi reduzida nessa faixa para liberar área vertical sem remover imagens ou desativar as animações.
- A trilha de rolagem e os efeitos GSAP/Framer Motion foram preservados. Não foi alterada a configuração global de movimento reduzido.

### Critério de validação

A mudança precisa ser conferida visualmente em navegador nos viewports:
- 349 × 643
- 340 × 620
- 320 × 568

Verificar se o painel inteiro cabe na viewport durante o sticky, se o pin começa sem o texto já ter saído da tela, se a revelação do título termina corretamente e se a galeria não encosta ou sobrepõe o texto.

**Estado:** implementação registrada; homologação visual manual ainda pendente. Build e CI verificam compilação, lint e testes automatizados, mas não comprovam o comportamento visual do sticky em cada viewport.

