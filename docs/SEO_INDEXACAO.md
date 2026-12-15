# SEO e indexação — AgiPerto

## Escopo desta implementação

A aplicação permanece em React + Vite, com navegação SPA e deploy na Vercel. Esta etapa adiciona metadados por rota no cliente, imagem Open Graph padrão, canonical, controle de indexação, sitemap e dados estruturados institucionais. Ela não implementa SSR nem pré-renderização.

## Metadados por rota

O módulo `src/lib/page-metadata.js` define título, descrição, canonical e robots para:

- `/`
- `/servicos`
- `/categorias`
- `/profissionais`
- `/servicos/:id`
- `/profissionais/:id`

Parâmetros de filtros em `/servicos` recebem `noindex, follow` e canonical para `/servicos`, evitando indexação de combinações de filtros. Rotas demonstrativas com `auth` ou `poc` e rotas desconhecidas recebem `noindex, nofollow`.

As páginas de detalhe podem substituir título e descrição genéricos quando os dados reais forem carregados. Exemplos fictícios recebem `noindex`.

## Compartilhamento

A imagem padrão de compartilhamento é o arquivo original `/Logo AgiPerto com Ícone de Localização-sm-fund-soz.png`, servido diretamente de `public/`, sem cópia, conversão ou alteração. Ela mede 739 × 448 px e é referenciada tanto em Open Graph quanto em Twitter Cards. O endereço absoluto nos metadados usa codificação de URL para os espaços e caracteres acentuados do nome do arquivo.

O arquivo `public/preview.png` permanece no repositório, mas não é mais utilizado como imagem padrão de compartilhamento.

Metadados sociais são atualizados no navegador. Robôs de compartilhamento que não executam JavaScript podem receber apenas os metadados estáticos do `index.html`; portanto, prévias exclusivas por serviço/profissional ainda dependem de pré-renderização/SSR ou de uma camada de entrega específica para crawlers.

## Indexação

- `public/robots.txt` permite rastreamento e aponta para o sitemap.
- `public/sitemap.xml` inclui apenas as rotas públicas estáveis.
- URLs dinâmicas de serviços e profissionais não são incluídas porque o build atual não possui uma fonte pública completa e confiável para enumerar todos os IDs ativos.
- Não incluir autenticação, POCs, dashboards, dados fictícios ou resultados filtrados no sitemap.

## Limitações conhecidas e próximos passos

1. Adotar pré-renderização ou SSR para entregar conteúdo e metadados por rota no HTML inicial.
2. Gerar sitemap dinâmico somente a partir de serviços e perfis reais publicados e elegíveis.
3. Corrigir a resposta HTTP de rotas inexistentes para 404 real; a SPA atual usa rewrite para `index.html`.
4. Validar URLs no Google Search Console e as prévias no Facebook Sharing Debugger e LinkedIn Post Inspector.
5. Reavaliar os metadados e a política de indexação quando o projeto deixar de ser apenas uma demonstração acadêmica.

## Validação automatizada

Os testes em `tests/seo/page-metadata.test.js` verificam metadados das rotas estáveis, canonicalização de filtros, exclusão de rotas demonstrativas e tratamento de rotas desconhecidas.
