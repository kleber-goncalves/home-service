# Área pública e área do profissional — protótipo funcional

> **Estado de referência:** 14/12/2026.  
> **Branch de integração:** `dev`, HEAD `ceab0420e9d2d6e46135962226bf94b33040c8eb` (último commit de código: `03acb17`).  
> **Preview:** https://home-service-64091fhrv-kleber-goncalves-s-projects.vercel.app/ (deployment `dpl_8HVFKuyWQ8zFD43qFDUjRktmyEd2`, `READY`).  
> **Persistência:** Google Sheets e Google Drive por Vercel Functions + Google Apps Script, no Preview configurado para `dev`.  
> **Production:** `main` permanece no commit `49354a46863d5a5eb36ce32e450b975d4087fe3b`, sem backend de negócio habilitado.

## Fluxos disponíveis

### Área pública

1. Homepage com pesquisa, categorias em destaque, serviços publicados e exemplos ilustrativos identificados.
2. Catálogo `/servicos`, com pesquisa lexical e filtros por categoria/cidade; os parâmetros de pesquisa são mantidos na URL.
3. Página `/categorias` com categorias ativas.
4. Detalhes `/servicos/:serviceId`, com categoria, descrição, nome público do profissional, cidades, galeria de até cinco imagens, preço, WhatsApp e FAQ.
5. Perfil público individual `/profissionais/:professionalId`, com projeção sanitizada, foto opcional, apresentação, localidade, WhatsApp público e serviços publicados paginados em lotes de até 12.
6. Diretório `/profissionais`, que agrupa perfis deduplicados identificados nos serviços reais disponíveis ao frontend. A fonte `public.services` limita a resposta atual a 100 serviços; perfis sem serviço publicado ou fora dessa amostra não aparecem necessariamente.
7. A página de perfil individual inclui **Outros profissionais** antes do FAQ, com até três recomendações. Os cards exibem somente dados públicos disponíveis; não há avaliações/notas de clientes.
8. Avatares públicos podem aparecer nos cartões de serviço; sem foto ou em caso de falha, a interface usa fallback visual.
9. Imagens são servidas por gateway same-origin; o token OAuth do Drive permanece no servidor e o backend revalida a elegibilidade.
10. A navegação SPA usa Lenis para rolagem suave, respeitando âncoras, movimento reduzido e voltar/avançar.
11. O catálogo usa cache em memória compartilhado e revalidação adaptativa a cada 15 segundos enquanto a aba está visível; suspende polling em segundo plano e reconcilia no retorno do foco/visibilidade. Falhas preservam o último snapshot válido.

### Área do profissional

1. Cadastro com nome, nome público, e-mail, WhatsApp, apresentação, cidade e senha.
2. Confirmação da conta por código demonstrativo exibido na interface.
3. Login, restauração de sessão e logout com cookie HttpOnly; a planilha armazena somente o hash do token de sessão.
4. Consulta e edição dos próprios dados de perfil: nome completo, nome público, WhatsApp, apresentação e cidade principal.
5. Upload, substituição e remoção da foto de perfil, com arquivo privado no Drive e entrega pelo gateway de imagens.
6. Criação e edição dos próprios serviços; pausa, publicação e remoção lógica.
7. O formulário atual de serviço recebe nome, categoria, descrição e municípios atendidos. A criação publica o serviço após a validação; a interface ainda não oferece salvar rascunho.
8. Associação de um ou mais municípios por serviço.
9. Upload, substituição e remoção de até cinco imagens por serviço, conforme as regras de elegibilidade.
10. Solicitação de alteração de e-mail com reautenticação e confirmação demonstrativa; após a confirmação, as sessões anteriores são revogadas e é necessário entrar novamente.
11. Dashboard profissional com resumo de serviços, distribuição por categoria/cidade, situação e cobertura de imagens. Os indicadores representam dados de gestão da conta, não audiência.
12. Em **Meus serviços**, existem filtros por situação (todos, publicados, em pausa, rascunhos, suspensos e removidos); ainda não existe pesquisa textual por nome, categoria ou cidade.
13. Criação e edição de serviços em modal reutilizável. O responsável confirmou manualmente que os dois fluxos principais passaram no Preview.

## Lacunas funcionais confirmadas

- O diretório público é derivado de até 100 serviços recebidos por `public.services`; não existe endpoint de listagem ilimitada de todos os perfis profissionais.
- O sistema não possui avaliações/notas/reviews de clientes; não simular estrelas ou contagens.
- Visualizações, cliques no WhatsApp e conversões não são coletados; os gráficos do dashboard representam dados de gestão, não audiência.
- Não há recuperação de senha, painel administrativo funcional, moderação de denúncias ou gestão administrativa de categorias/cidades.
- Os códigos de confirmação de cadastro e alteração de e-mail são demonstrativos; não há envio real de mensagens.
- A pesquisa com a comunidade ainda não foi aplicada; depende da orientação do professor/orientador.
- Agendamento, calendário, chat interno, pagamentos e contratação continuam fora do MVP.
- A PR [#87 — arrastar imagens no painel](https://github.com/kleber-goncalves/home-service/pull/87) está aberta e ainda não foi integrada à `dev`; o seletor atual de `dev` usa seleção tradicional de arquivos. A validação visual manual do drag-and-drop permanece pendente.
- A POC-04 continua independente do login principal e desabilitada.
- O protótipo não foi aprovado para produção ou escala comercial; usar somente dados fictícios.

## Onde estão as partes

- `src/pages/HomePage.jsx`: homepage.
- `src/pages/ServicesPage.jsx`, `src/pages/CategoriesPage.jsx` e `src/pages/ServiceDetailPage.jsx`: catálogo, categorias e detalhes.
- `src/pages/ProfessionalsPage.jsx` e `src/pages/PublicProfessionalPage.jsx`: diretório e perfil público individual.
- `src/components/public/professional-directory-card.jsx`, `professional-recommendations.jsx` e `src/lib/public-professionals.js`: cards, recomendações e agregação/deduplicação de perfis.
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
3. Entrar em um detalhe, navegar pela galeria, conferir o preço e demonstrar a solicitação de orçamento pelo WhatsApp de um serviço fictício.
4. Abrir `/profissionais`, acessar um perfil individual e demonstrar as recomendações. Explicar o limite de origem de até 100 serviços do diretório.
4. Entrar na área do profissional, editar o perfil e mostrar a foto de perfil.
5. Criar ou editar um serviço, alterar seu estado e mostrar a cobertura por cidades.
6. Demonstrar os filtros por situação em Meus serviços e o dashboard de gestão.
7. Mostrar o gerenciamento de imagens de um serviço.
8. Demonstrar a solicitação de alteração de e-mail, deixando claro que nenhum e-mail real é enviado.
9. Sair e entrar novamente para demonstrar persistência e sessão.

## Ativação e publicação

O ambiente integrado já está configurado para o Preview da branch `dev`. O código de `apps-script/conecta-local/Code.gs` não se sincroniza automaticamente com o Web App publicado: quando uma alteração futura modificar esse arquivo, sincronizar o código no projeto Apps Script existente e publicar uma nova versão da implantação Web App existente antes da validação integrada. Não criar uma implantação nova nem alterar o endpoint utilizado.

As variáveis Vercel que conectam o Apps Script/Sheets/Drive permanecem restritas a `gitBranch: dev`. Não duplicar nem ampliar o escopo dos segredos para branches de feature. Production permanece sem backend habilitado.