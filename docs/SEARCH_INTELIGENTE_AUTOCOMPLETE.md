# Busca inteligente com sugestões — AgiPerto

**Atualizado em:** 15/12/2026  
**Branch:** `main`  
**Escopo:** frontend público do protótipo.

## Objetivo

Oferecer sugestões relevantes durante a digitação no header (desktop e menu mobile) e no hero da homepage, reaproveitando a pesquisa por relevância do catálogo público.

## Arquitetura

- `src/components/public/service-search-input.jsx`: componente acessível e reutilizável para o campo, sugestões e ação de abrir todos os resultados.
- `src/lib/public-catalog.js`: `getPublicServiceSuggestions()` delega a `filterPublicServices()`, sem duplicar normalização, sinônimos, tolerância a pequenos erros ou pontuação.
- `src/hooks/use-public-catalog.js`: aceita `{ enabled }`; o header ativa a atualização do catálogo quando a busca recebe foco. O comportamento padrão dos outros consumidores continua habilitado.
- `src/services/public-catalog-store.js`: store/cache compartilhado existente; não foi alterado.
- `src/pages/HomePage.jsx`: fornece ao hero os serviços já carregados.
- `src/components/home/site-header.jsx`: integra desktop e mobile e sincroniza a query com a URL e a busca da página `/servicos`.

## Interações

1. A lista abre quando o campo está focado e possui ao menos dois caracteres.
2. Até cinco sugestões são exibidas por padrão, ordenadas pelo mesmo score da página de serviços.
3. As sugestões podem ser restringidas por categoria e cidade quando o contexto fornece esses filtros.
4. Selecionar serviço publicado abre `/servicos/:id`.
5. Selecionar exemplo ilustrativo abre a lista filtrada pelo texto; não cria URL de detalhe fictícia.
6. "Ver todos os resultados" submete a busca completa na rota `/servicos`.
7. Setas percorrem sugestões; Enter seleciona uma opção ativa (ou envia o formulário sem opção ativa); Escape fecha.
8. Clique/foco fora fecha a lista.
9. Header desktop/mobile compartilham o mesmo estado e acompanham a query aplicada em `/servicos`.

## Camadas dos dropdowns no hero

- O campo de localização mantém `z-index: 30` para que as sugestões do CityPicker tenham prioridade quando ele estiver em uso.
- O autocomplete de serviços sobe para `z-index: 31` por meio de `:focus-within`, somente enquanto o usuário interage com o campo ou com suas sugestões.
- Essa elevação contextual evita que a camada da localização cubra o dropdown de serviços, sem remover a prioridade do CityPicker quando o foco está na localização.

## Pesquisa e dados

- Pesquisa local sobre `catalog.services`, que contém serviços publicados e exemplos demonstrativos.
- O hero considera também a cidade digitada; exemplos sem cidade real não aparecem quando esse filtro está preenchido.
- Sem debounce nem requisição de autocomplete: os dados já estão no store em memória e a coleção atual é limitada a até 100 serviços.
- Não é busca semântica por IA. A inteligência é lexical, baseada em regras explícitas, sinônimos e pontuação.
- Nenhuma alteração em Apps Script, Google Sheets, banco, contrato API ou autenticação.

## Acessibilidade e responsividade

- Rótulo acessível, `role=combobox`, `aria-autocomplete=list`, `aria-expanded`, `aria-controls` e `aria-activedescendant`.
- Sugestões apresentadas como `listbox`/`option`, com estado ativo visível e foco de teclado perceptível.
- Dropdown com altura limitada e rolagem própria para telas menores.
- Header preserva a apresentação compacta; hero preserva serviço + localização + botão.

## Testes e validação

- `tests/public-catalog/public-catalog.test.js`: limite, ordenação, filtros de categoria/cidade e exemplos demonstrativos.
- Workflow valida `test:public-catalog`, lint e build.
- Ainda é necessária conferência visual manual em desktop, menu mobile e hero em larguras pequenas, incluindo toque, clique fora e teclado.

## Limitações

- As sugestões representam somente serviços contidos na resposta atual do catálogo (até 100 registros).
- Sinônimos e tolerância a erros dependem do vocabulário explícito em `public-catalog.js`.
- Não são inferidos serviços inexistentes nem gerados resultados fictícios.
