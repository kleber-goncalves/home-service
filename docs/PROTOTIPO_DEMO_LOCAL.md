# Área pública e área do profissional — protótipo funcional

> **Estado de referência:** 03/12/2026.
> **Branch de integração:** `dev`, commit `2e15e1780545bfeb7178539e63c05ebbc62b44e4`.
> **Preview:** https://home-service-git-dev-kleber-goncalves-s-projects.vercel.app/ (deployment `dpl_E88qGotTVjpT1Kdd6w6TL2GuCiXR`, READY).
> **Persistência:** Google Sheets e Google Drive por Vercel Functions + Google Apps Script, no Preview restrito à branch `dev`.
> **Production:** `main` permanece no commit `49354a46863d5a5eb36ce32e450b975d4087fe3b`, sem backend habilitado.

## Fluxos disponíveis

### Área pública

1. Homepage com pesquisa, categorias em destaque, serviços publicados e exemplos ilustrativos identificados.
2. Catálogo público em `/servicos`, com busca textual e filtros por categoria e cidade; os parâmetros de pesquisa são mantidos na URL.
3. Busca lexical por relevância: considera título, categoria, descrição, nome público do profissional e localidade. O vocabulário controlado inclui sinônimos para Limpeza, Elétrica, Hidráulica, Pintura, Jardinagem e Reformas; aceita prefixos e pequenos erros de digitação dentro dos limites implementados. Não é busca semântica por IA.
4. Página `/categorias` com categorias ativas.
5. Detalhes em `/servicos/:serviceId`, com categoria, nome, descrição, nome público do profissional, cidades atendidas, galeria de até cinco imagens, contato por WhatsApp e seção de FAQ compartilhada abaixo dos detalhes.
6. Imagens servidas por gateway same-origin; o token OAuth do Drive permanece no servidor e o backend revalida a elegibilidade.
7. A navegação SPA entre páginas usa Lenis para rolagem suave até o topo; âncoras, movimento reduzido e voltar/avançar do navegador recebem tratamento específico.
8. O catálogo possui cache em memória compartilhado entre rotas e skeletons contextuais durante carregamentos.

### Área do profissional

1. Cadastro com nome, nome público, e-mail, WhatsApp, apresentação, cidade e senha.
2. Confirmação da conta por código demonstrativo exibido na interface.
3. Login, restauração de sessão e logout com cookie HttpOnly; a planilha armazena somente o hash do token de sessão.
4. Consulta e edição dos próprios dados de perfil: nome completo, nome público, WhatsApp, apresentação e cidade principal.
5. Upload, substituição e remoção da foto de perfil, com arquivo privado no Drive e entrega pelo gateway de imagens.
6. Criação e edição dos próprios serviços; pausa, publicação e remoção lógica.
7. O formulário atual de serviço recebe nome, categoria, descrição e municípios atendidos. A criação publica o serviço após a validação; a interface ainda não oferece salvar rascunho.
8. Associação de um ou mais municípios por serviço.
9. Upload, substituição e remoção de até cinco imagens por serviço, conforme as regras de elegibilidade. No painel, as imagens podem ser adicionadas pela seleção tradicional de arquivos ou por arrastar e soltar na área de upload; ambos os caminhos usam a mesma validação de JPG/PNG/WebP, limite de 5 MB e fila de pré-visualização.
10. Solicitação de alteração de e-mail com reautenticação e confirmação demonstrativa; após a confirmação, as sessões anteriores são revogadas e é necessário entrar novamente.
11. Dashboard profissional com resumo de serviços, distribuição por categoria/cidade, situação e cobertura de imagens. Os indicadores representam dados de gestão da conta, não audiência.
12. Em **Meus serviços**, existem filtros por situação (todos, publicados, em pausa, rascunhos, suspensos e removidos); ainda não existe pesquisa textual por nome, categoria ou cidade.
13. Criação e edição de serviços em modal reutilizável. O responsável confirmou manualmente que os dois fluxos principais passaram no Preview.

## Lacunas funcionais confirmadas

- **Preço:** a branch `feat/service-pricing` implementa formulário de criação/edição, validação no Apps Script, gravação nas colunas existentes, listagem privada, contrato público e exibição em cards/detalhes. Ainda aguarda merge, sincronização/publicação da implantação Apps Script existente e validação manual no Preview integrado da `dev`.
- A página de detalhes ainda não exibe preço.
- Não existe perfil público dedicado do profissional com lista de todos os seus serviços.
- O dashboard não coleta visualizações dos serviços, cliques no WhatsApp ou conversões.
- Não há recuperação de senha, painel administrativo funcional, moderação de denúncias ou gestão administrativa de categorias/cidades.
- Os códigos de confirmação de cadastro e alteração de e-mail são demonstrativos; não há envio real de mensagens.
- A pesquisa com a comunidade ainda não foi aplicada; depende da orientação do professor/orientador.
- Agendamento, calendário, chat interno, pagamentos, contratação e avaliações continuam fora do MVP.
- A POC-04 continua independente do login principal e desabilitada.
- O protótipo não foi aprovado para produção ou escala comercial; usar somente dados fictícios.

## Onde estão as partes

- `src/pages/HomePage.jsx`: homepage.
- `src/pages/ServicesPage.jsx`, `src/pages/CategoriesPage.jsx` e `src/pages/ServiceDetailPage.jsx`: catálogo, categorias e detalhes.
- `src/lib/public-catalog.js`: normalização, sinônimos, pontuação e filtragem da busca pública.
- `src/pages/AuthDemoPage.jsx` e `src/pages/ProfessionalDashboardPage.jsx`: autenticação, estado da conta e painel profissional.
- `src/components/professional/services/`: filtros, lista, cartões e formulário de serviços.
- `src/components/professional/`: gerenciadores de foto de perfil e imagens de serviços.
- `src/contexts/smooth-scroll-provider.jsx` e `src/lib/navigation.js`: rolagem e navegação SPA.
- `src/services/app-api.js` e `src/services/image-api.js`: comunicação do frontend com as Functions.
- `api/app.js`, `server/app-gateway.js` e gateways de imagem: camada server-side.
- `apps-script/conecta-local/Code.gs`: regras, validações e persistência nas abas do Sheets.

## Roteiro de apresentação

1. Mostrar a homepage e realizar uma pesquisa pública por sinônimo (por exemplo, `faxina`) e por nome de profissional.
2. Abrir o catálogo, combinar pesquisa com categoria/cidade e verificar os resultados.
3. Entrar em um detalhe, navegar pela galeria e demonstrar o contato pelo WhatsApp de um serviço fictício.
4. Entrar na área do profissional, editar o perfil e mostrar a foto de perfil.
5. Criar ou editar um serviço, alterar seu estado e mostrar a cobertura por cidades.
6. Demonstrar os filtros por situação em Meus serviços e o dashboard de gestão.
7. Mostrar o gerenciamento de imagens de um serviço.
8. Demonstrar a solicitação de alteração de e-mail, deixando claro que nenhum e-mail real é enviado.
9. Sair e entrar novamente para demonstrar persistência e sessão.

## Ativação e publicação

O ambiente integrado já está configurado para o Preview da branch `dev`. O código de `apps-script/conecta-local/Code.gs` não se sincroniza automaticamente com o Web App publicado: quando uma alteração futura modificar esse arquivo, sincronizar o código no projeto Apps Script existente e publicar uma nova versão da implantação Web App existente antes da validação integrada. Não criar uma implantação nova nem alterar o endpoint utilizado.

As variáveis Vercel que conectam o Apps Script/Sheets/Drive permanecem restritas a `gitBranch: dev`. Não duplicar nem ampliar o escopo dos segredos para branches de feature. Production permanece sem backend habilitado.