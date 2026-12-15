# Plano — catálogo público, navegação e apresentação de imagens

> **Atualizado em:** 14/12/2026  
> **Status:** catálogo, preço, WhatsApp, perfil público individual, avatar, diretório e recomendações de profissionais estão presentes no código integrado à `dev`. A revalidação adaptativa do catálogo foi integrada pela PR #88. A homologação visual completa de todas as rotas e viewports continua pendente.  
> **Branch de referência:** `dev`, HEAD `ceab0420e9d2d6e46135962226bf94b33040c8eb` (último commit de código: `03acb17`).  
> **Preview atual:** https://home-service-64091fhrv-kleber-goncalves-s-projects.vercel.app — deployment `dpl_8HVFKuyWQ8zFD43qFDUjRktmyEd2` (`READY`).  
> **Segurança:** dados fictícios; não duplicar nem ampliar escopo de segredos Vercel. Production permanece fora deste trabalho.

## Atualização — avatar público do profissional nos cards (presente em dev; origem em 2026-12-04)

- A implementação originalmente explorada na branch `feat/avatar-publico-profissional` está presente no código atual de `dev`.
- A operação `public.services` fornece `professionalPhoto` com metadados da foto ativa do perfil associado ao serviço; o frontend valida a imagem com `mapPublicImage()` e usa a rota same-origin `/api/public-images`.
- `HomeFeaturedServiceCard` apresenta o avatar junto ao nome público do profissional e usa `UserRound` quando não há foto ou quando o carregamento falha. O card é compartilhado pela Home e por outros contextos públicos.
- O fluxo não expõe ID do arquivo nem URL externa do Google Drive e não introduz endpoint, coluna, aba ou permissão adicional.
- O código está integrado em `dev`; a validação visual específica de todos os casos-limite (foto ausente, removida/ambígua e falha HTTP) não foi confirmada nesta revisão.

## Atualização — recomendações e diretório público de profissionais (implementado em dev; origem em 2026-12-11)

- A página de perfil público `/profissionais/:professionalId` ganhou a seção **Outros profissionais**, posicionada depois dos serviços do perfil e antes do FAQ. Ela mostra até três perfis diferentes do profissional atual.
- Cada card usa somente dados públicos disponíveis no catálogo: foto de perfil elegível, nome público, cidades atendidas, categorias associadas e quantidade de serviços publicados. A ação individual abre `/profissionais/:professionalId`; o CTA da seção abre `/profissionais`.
- A nova rota `/profissionais` lista os perfis públicos deduplicados por `professionalId`. A página compartilha a mesma função de agregação usada pelas recomendações, para manter contagem, categorias e localidade consistentes.
- Fonte: `usePublicCatalog().realServices`, alimentada pela operação pública existente `public.services`. A consulta atual retorna no máximo 100 serviços; portanto, o diretório representa os profissionais identificados nesses registros, e não perfis sem serviços publicados nem uma consulta ilimitada a toda a aba `PROFISSIONAIS`.
- O sistema ainda não possui avaliações/notas/reviews de clientes. Nenhuma estrela ou contagem de avaliações é simulada; o card apresenta a quantidade real de serviços publicados.
- Não houve alteração no schema da planilha, na operação Apps Script, no Gateway, nas permissões do Drive ou em dados privados. A implementação reutiliza o contrato público vigente.

## Refinamento das seções de perfil e recomendações (14/12/2026)

- O commit `03acb17` ajustou os títulos das seções de perfil/recomendações e removeu rótulos auxiliares e um fundo visual redundante na seção de recomendações.
- A alteração é exclusivamente de apresentação: não modifica rotas, consultas, agregação, contratos do Apps Script, dados persistidos ou autorização.
- A branch `dev` atual foi validada pelo workflow `Validate Home Service #1782` e o Preview associado está `READY`. A validação visual em navegador real continua sendo uma etapa manual.

## 1. Objetivo

Evoluir a vitrine pública do Conecta Local para que a pessoa consiga entender a proposta rapidamente, descobrir serviços por pesquisa e filtros e visualizar as imagens cadastradas por cada profissional.

O foco desta frente é a experiência pública: organização da homepage, catálogo, categorias, cartões e detalhes dos serviços. O cadastro/autenticação do profissional, o upload no Drive e as regras de segurança existentes devem ser preservados.

Este documento registra o escopo e o estado de implementação. As rotas públicas foram integradas em `dev` pela PR #28 e corrigidas pela PR #29. A validação integrada com Apps Script/Sheets/Drive foi executada no Preview fixo da branch `dev`; os Preview de outras branches não recebem as variáveis restritas a `gitBranch: dev`.

### Estado consolidado em 14/12/2026

As rotas `/`, `/servicos`, `/categorias` e `/servicos/:serviceId` estão integradas em `dev`. O catálogo usa a operação pública atual, com até 100 serviços por resposta, e filtra os dados carregados no frontend. As PRs #62–#64 adicionaram skeletons e cache compartilhado em memória; a PR #69 integrou rolagem suave entre rotas; a PR #70 melhorou a busca lexical por relevância e sinônimos.

A integração de imagens do Drive pelo gateway same-origin foi validada manualmente em 21/11/2026 com arquivos de teste, incluindo bloqueio durante pausa, recuperação após republicação e remoção individual. Essa evidência é específica aos cenários executados; não representa homologação visual completa de todos os filtros, dispositivos e fluxos.

**Estado atual:** preços, perfil público individual, seleção de serviços em destaque, solicitação de orçamento por WhatsApp, avatar, diretório e recomendações de profissionais estão presentes em `dev`. Permanecem fora do escopo geolocalização, paginação de backend para o diretório geral, busca textual na lista de profissionais e avaliações de clientes.

## 2. Diagnóstico do comportamento atual

A análise do código atual de `dev` confirma:

- A homepage usa `HeroSearch` para receber o termo e a cidade e encaminhar a consulta para `/servicos`.
- A página `/servicos` possui campo textual, filtro por categoria, filtro por cidade, limpeza de filtros, contador de resultados e estados de carregamento/erro/vazio. Os filtros são refletidos nos parâmetros da URL.
- `filterPublicServices` normaliza acentos e caixa, divide a frase em termos úteis, ignora palavras funcionais, pontua correspondências por campo e ordena por relevância. Considera título, categoria, descrição, nome público do profissional e localidade.
- O vocabulário controlado relaciona termos a Limpeza, Elétrica, Hidráulica, Pintura, Jardinagem e Reformas. Há correspondência exata, prefixos a partir de três caracteres e tolerância limitada a um erro de edição em palavras com pelo menos quatro caracteres. A busca é lexical e não usa IA semântica.
- Os filtros de categoria e cidade continuam independentes e são combinados com a pesquisa textual. A cobertura por cidade considera as cidades associadas ao serviço; exemplos demonstrativos não recebem uma cidade real.
- A operação `public.services` devolve no máximo 100 registros; o filtro ocorre localmente sobre essa coleção. Não há paginação de backend, geolocalização, cálculo de distância nem mecanismo externo de busca.
- Os cartões apresentam imagem principal, indicador de fotos adicionais, categoria, nome/descrição do serviço, localidade e profissional. A página de detalhes possui galeria, descrição, cidades, nome do profissional, preço e WhatsApp. O card compartilhado também exibe o avatar público elegível do profissional, quando disponível.
- O contrato integrado em `dev` fornece `priceMode`/`priceCents` e `professionalPhoto`; os cards/detalhes apresentam preços públicos e o avatar usa metadados sanitizados, sem expor URLs ou IDs privados do Drive.
- A rota pública dedicada `/profissionais/:professionalId` apresenta dados sanitizados, foto opcional e serviços publicados em páginas de até 12 itens. A rota `/profissionais` reúne perfis encontrados na amostra de até 100 serviços retornada por `public.services`; por isso não equivale a uma consulta ilimitada de todos os registros de `PROFISSIONAIS`.
- O cache do catálogo compartilhado entre rotas é em memória, com validade de dois minutos; os skeletons são apresentados durante carregamentos iniciais. A rolagem suave entre rotas usa Lenis e respeita `prefers-reduced-motion`.
- O gateway same-origin `/api/public-images` entrega imagens elegíveis do Drive após validação server-side. Pausa, suspensão, remoção ou inelegibilidade bloqueiam a imagem.

### 2.1. Atenção: galeria ausente e falha de carregamento são problemas diferentes

A existência de múltiplas imagens no serviço e a falha de carregamento da imagem principal são problemas distintos. A primeira exige preservar e apresentar a coleção `images[]`; a segunda deve ser diagnosticada pela URL retornada, resposta HTTP, permissões do Drive e decodificação no navegador.

Não alterar permissões do Drive, não tornar a pasta pública e não introduzir URLs alternativas sem identificar a causa. Se a URL falhar, o cartão deverá apresentar placeholder neutro e acessível, nunca uma fotografia de outro serviço.

### 2.2. Estado da implementação

- O backend Apps Script retorna metadados das imagens ativas; a camada frontend preserva `images[]`, valida o contrato da URL pública e ordena imagens.
- O cartão mostra uma imagem principal e `+N fotos`; a página de detalhes apresenta galeria e controles. Imagem ausente/quebrada recebe placeholder neutro.
- A entrega utiliza gateway same-origin Vercel + Apps Script HMAC. A validação manual no Preview de `dev` em 21/11/2026 registrou HTTP 200 para imagens elegíveis, HTTP 404 para imagens bloqueadas/removidas e recuperação após republicação. O gateway não expõe token OAuth ao navegador.
- PR #70 ampliou a busca pública sem criar serviço externo ou dependência de busca.


## 3. Estrutura pública integrada e decisões mantidas

A navegação pública atual possui seis destinos principais:

| Rota | Finalidade |
|---|---|
| `/` | Homepage compacta de apresentação e destaque |
| `/servicos` | Catálogo completo com pesquisa e filtros |
| `/categorias` | Relação de todas as categorias ativas |
| `/profissionais` | Diretório dos perfis com serviços publicados |
| `/profissionais/:professionalId` | Perfil público individual e serviços publicados |
| `/servicos/:serviceId` | Detalhes do serviço e galeria de imagens |

A implementação atual usa navegação SPA com suporte a URL direta, voltar/avançar do navegador e atualização da página. A navegação programática publica um evento tratado pelo `SmoothScrollProvider`, que usa Lenis para o movimento suave ao topo; âncoras e preferência por movimento reduzido permanecem respeitadas. Os acessos `?auth=demo` e `?poc=01` continuam reservados às experiências demonstrativas.

### 3.1. Homepage — apresentação enxuta

A homepage funciona como apresentação e ponto de entrada para as páginas especializadas; ela não substitui o catálogo completo.

Composição atual identificada no código:

1. **Cabeçalho e hero:** marca, navegação e `HeroSearch`; a pesquisa encaminha o termo e a cidade para `/servicos`.
2. **Categorias por destaque:** `CategoryFeaturedServices` apresenta abas para as categorias disponíveis e seleciona um serviço para destacar (prioriza um cadastro publicado quando existe).
3. **Visão local:** `LocalServiceOverview` mostra indicadores dos serviços publicados, exemplos demonstrativos, categorias e localidades; a galeria visual usa uma seleção de até três imagens/serviços.
4. **Vitrine de serviços:** a grade final apresenta até três serviços publicados e até três exemplos ilustrativos, com identificação explícita dos exemplos e link para o catálogo/detalhe.
5. **Conteúdo institucional e FAQ:** complementa a orientação do visitante sem substituir a pesquisa/catálogo.

Os exemplos são identificados como fictícios; não devem ser confundidos com cadastros publicados nem ganhar cidade ou contato real. A homepage é uma amostra e não limita a quantidade de serviços cadastrados ou retornados no catálogo.

### 3.2. Página `/servicos` — catálogo completo

A página `/servicos` atualmente oferece:

- Campo de pesquisa textual.
- Filtro por categoria.
- Filtro por cidade atendida.
- Ação para limpar filtros.
- Quantidade de resultados encontrados.
- Cartões reutilizáveis de serviço.
- Estados de carregamento, vazio e erro.
- A operação atual retorna até 100 registros e não há paginação; só adicionar paginação se esse limite se tornar uma restrição comprovada.

A pesquisa atual considera título, categoria, descrição, nome público do profissional e localidade, todos presentes no contrato público. O vocabulário de sinônimos e a pontuação são mantidos em `src/lib/public-catalog.js`; não chamar essa solução de busca semântica por IA. O filtro de cidade considera os municípios associados ao serviço, não apenas a cidade principal.

Os filtros devem ser refletidos nos parâmetros da URL, por exemplo:

- `/servicos?q=eletrica`
- `/servicos?categoria=<categoryId>`
- `/servicos?cidade=<cityId>`

Os nomes e IDs válidos devem vir dos dados do catálogo; não codificar categorias ou cidades específicas como se fossem universais.

**Estratégia inicial:** reutilizar `public.services` e filtrar no cliente os serviços públicos carregados, respeitando o limite atual de retorno (até 100 registros). Não criar um mecanismo de busca externo ou uma nova infraestrutura. Se o limite, o tamanho da resposta ou a necessidade de paginação real se tornar uma restrição comprovada, avaliar uma operação pública específica e paginada em trabalho separado.

### 3.3. Página `/categorias` — catálogo de categorias

- A página atual exibe as categorias ativas retornadas pelo catálogo.
- Cada categoria encaminha para `/servicos?categoria=<categoryId>`.
- A homepage destaca categorias e oferece acesso à página completa.
- Não duplicar a lista de categorias no frontend quando o catálogo ativo já for a fonte de dados.

A regra de seleção/ordenação deve respeitar a ordem do catálogo retornado. Uma curadoria manual só será adicionada se houver um campo/regra de ordenação real e documentado.

### 3.4. Página `/servicos/:serviceId` — detalhes e galeria

A página de detalhes é a principal área pública de apresentação das informações e imagens do serviço.

Conteúdo atualmente apresentado:

- Galeria com até cinco imagens ativas.
- Imagem principal em destaque, controles para avançar/voltar e miniaturas quando houver mais de uma imagem.
- Indicador de posição, por exemplo, `2 de 5`.
- Categoria, nome do serviço e descrição completa.
- Cidades atendidas, incluindo todas as associações disponíveis.
- Nome público do profissional.
- Ação **Entrar em contato** pelo WhatsApp público cadastrado.
- Seção de FAQ compartilhada abaixo do conteúdo do serviço, adicionada no commit `e6a32b9`.

**Estado da branch de trabalho:** a apresentação de modalidade/valor já está implementada no detalhe e nos cards em `feat/service-pricing`; em `dev` integrado, continua pendente até merge e atualização/publicação do Apps Script.

O acesso direto à URL funciona após recarregar a página. A implementação reutiliza o contrato de dados públicos existente sempre que ele atende à consulta. Só criar uma operação `public.service` por ID se a leitura do catálogo atual não for suficiente ou se o limite de 100 registros impedir localizar um serviço válido. A operação, se necessária, deverá retornar somente campos públicos e respeitar as mesmas regras de publicação e elegibilidade já aplicadas pelo backend.

Não exibir endereço residencial, e-mail privado, telefone alternativo ou qualquer dado que não faça parte do contrato público.

## 4. Padrão dos cartões de serviço

Os cartões reutilizáveis atuais atendem à homepage e à página `/servicos`; manter uma apresentação consistente sem duplicar componentes ou introduzir dados que não estejam no contrato público.

### 4.1. Conteúdo do cartão

- Uma imagem principal.
- Indicador `+N fotos` quando existirem outras imagens ativas.
- Categoria.
- Nome do serviço.
- Descrição curta, limitada visualmente a aproximadamente duas linhas.
- Cidade principal e indicação de outras cidades atendidas quando existirem.
- Nome público do profissional.
- Ação principal **Ver detalhes**, abrindo `/servicos/:serviceId`.

O contato pelo WhatsApp fica na página de detalhes, evitando sobrecarregar cada cartão com várias ações. Não criar avaliações, estrelas, depoimentos, selo de verificação ou disponibilidade fictícios. O contrato público atual ainda não disponibiliza preço; somente exibir modalidade/valor depois que formulário, backend e resposta pública estiverem integrados e testados.

### 4.2. Tratamento das imagens no cartão

- O cartão apresenta somente uma imagem para manter altura, leitura e alinhamento consistentes.
- Se o serviço tiver mais imagens, um indicador informa a quantidade restante; as outras fotos ficam na galeria de detalhes.
- Se não houver imagem, usar placeholder neutro e acessível.
- Se a imagem principal falhar, mostrar o mesmo placeholder e registrar/permitir diagnosticar a falha; não substituir silenciosamente por imagem de outro serviço ou categoria.
- Usar texto alternativo coerente com o serviço, sem repetir conteúdo excessivo.
- Preservar proporção e recorte consistentes, com imagem responsiva e sem distorção.

### 4.3. Dados reais e dados ilustrativos

Serviços cadastrados e exemplos estáticos não podem ser misturados sem identificação.

- A página `/servicos` mostrará somente serviços públicos elegíveis retornados pelo backend.
- Os destaques da homepage priorizarão serviços publicados reais do catálogo.
- A homepage mantém os exemplos locais sempre em uma área separada, identificada como **Exemplos ilustrativos**, inclusive quando há serviços publicados reais.
- Exemplos ilustrativos nunca contarão como resultados da pesquisa, filtros ou quantidade total de serviços cadastrados.
- Não associar imagens de banco a profissionais fictícios como se fossem fotografias enviadas por eles.

## 5. Dados e integração

O primeiro ciclo deverá aproveitar a estrutura já existente:

- `public.services` como fonte dos serviços públicos.
- `CATEGORIAS` e `CIDADES` como fonte dos filtros.
- `SERVICO_CIDADES` para cobertura de municípios.
- `IMAGENS` e o gateway same-origin `/api/public-images?id=<imageId>` para entregar conteúdo do Drive após validação server-side de elegibilidade.

O frontend precisa preservar os metadados de `images` como uma lista, em vez de reduzir o conteúdo à primeira URL. Também deverá preservar `categoryId`, IDs do serviço e listas de cidades ao mapear a resposta da API.

Não alterar o esquema do Google Sheets nem a estrutura da aba `IMAGENS` apenas para viabilizar a galeria: a integração atual já armazena até cinco imagens por serviço. Qualquer mudança no contrato público deverá ser justificada, testada no gateway e no Apps Script e documentada.

## 6. Responsividade, acessibilidade e desempenho

- Projetar primeiro para telas pequenas e testar larguras maiores.
- Manter cartões consistentes em grade responsiva, evitando que descrição, nome ou botão causem desalinhamento.
- Permitir navegação por teclado na pesquisa, filtros, galeria e links.
- Dar rótulos acessíveis aos controles de próxima/anterior imagem.
- Não depender apenas de cor ou de um ícone para comunicar estado.
- Respeitar `prefers-reduced-motion`.
- Carregar imagens fora da área inicial sob demanda e definir dimensões/aspect ratio para reduzir deslocamento do layout.
- Evitar carregar todas as imagens de todos os serviços na grade: o catálogo usa apenas a imagem principal; a galeria carrega/mostra as demais no detalhe.
- Manter mensagens explícitas para carregamento, ausência de resultados, falha de API e falha de imagem.

## 7. Ordem de implementação e estado atual

**Atualização de 03/12/2026:** as etapas estruturais do catálogo e da galeria estão integradas; PR #70 adicionou busca por relevância/sinônimos, PR #69 adicionou rolagem suave entre rotas, PR #64 adicionou cache compartilhado do catálogo e PRs #62–#63 adicionaram skeletons. A busca continua local, sobre até 100 serviços carregados. Não reabrir essas entregas como funcionalidades novas sem bug reproduzível.

**Próximas lacunas funcionais relacionadas a este plano:** concluir merge e homologação integrada do preço em `feat/service-pricing`; depois avaliar perfil público dedicado em etapa separada. A pesquisa textual em Meus serviços pertence à gestão profissional, não a este plano público.

**Histórico de implementação:** os passos originais de diagnóstico de imagem, preparação do modelo, rotas, catálogo, categorias, detalhes e homepage foram realizados e estão registrados na seção 7.1. A validação visual completa em diferentes viewports permanece pendente e será tratada no plano de redesign.

### 7.1. Implementação e validação integrada

**Implementado e integrado em `dev`:**
- Homepage com `HeroSearch`, destaques de categorias, seção de serviços e blocos institucionais/FAQ; a seleção visual de destaques não limita a quantidade de serviços cadastrados.
- Catálogo `/servicos` com pesquisa lexical por relevância/sinônimos, filtros de categoria/cidade, contador, limpeza e estados de interface.
- Página `/categorias` com categorias ativas.
- Detalhes `/servicos/:serviceId` com categoria, nome, descrição, cidades, nome público do profissional, galeria de até cinco imagens, contato por WhatsApp e seção de FAQ compartilhada. A branch `feat/service-pricing` acrescenta a modalidade/valor; aguarda merge e atualização do Apps Script.
- Modelo do catálogo preserva `images[]`, `categoryId`, IDs e cidades; os cartões exibem a imagem principal e a quantidade de fotos adicionais.
- Placeholder neutro para imagens ausentes ou quebradas; exemplos demonstrativos são identificados e não entram na pesquisa real.
- Rewrite SPA em `vercel.json` para suportar URLs diretas.
- Entrega de imagens por gateway same-origin; token OAuth permanece no servidor.
- Cache compartilhado do catálogo, skeletons contextuais e rolagem suave entre rotas.

**Integração real confirmada:**
- PR #28: merge commit `22ba720c6fdd22f3bef4cc5b29963279c5119ff9`.
- PR #29: merge commit `77e88be6d9d20151a178f7fe31ea76509299becb`.
- CI pós-merge [#44937440114](https://github.com/kleber-goncalves/home-service/actions/runs/44937440114) e AI Context [#44937440122](https://github.com/kleber-goncalves/home-service/actions/runs/44937440122): SUCCESS.
- Apps Script sincronizado e nova versão publicada pelo responsável na implantação Web App existente.
- Cinco imagens do serviço fictício de teste carregaram no Preview com HTTP 200; a pausa bloqueou 5/5 com HTTP 404; a republicação restaurou 5/5; a remoção de uma imagem tornou seu ID inelegível (HTTP 404), preservando as outras quatro.

**Homologação visual e de navegação:** os critérios abaixo permanecem como itens a verificar, e não devem ser marcados como concluídos sem confirmação real. Serão revisitados dentro da etapa de redesign para evitar validar a aparência atual duas vezes e, em seguida, alterá-la.

**Operação:** o Preview fixo de `dev` é o único ambiente ligado às variáveis de Apps Script/Sheets/Drive. Não copiar segredos para branches de feature nem ampliar o escopo dos ambientes. O código Apps Script não se publica automaticamente: mudanças futuras no `Code.gs` exigem sincronização e nova versão na implantação Web App existente. Uma alteração exclusivamente visual, sem mudança no Apps Script, não exige nova publicação desse backend.

## 8. Critérios de aceitação

- [ ] A homepage apresenta a proposta com menos seções e sem listas estáticas que aparentem ser resultados de busca.
- [ ] A homepage mostra três categorias e permite abrir a página com todas as categorias.
- [ ] A homepage mostra no máximo quatro ou cinco serviços de destaque e oferece acesso ao catálogo completo.
- [ ] `/servicos` lista os serviços públicos e permite pesquisar, filtrar por categoria e cidade e limpar os filtros.
- [ ] Filtros e pesquisa podem ser compartilhados pela URL e continuam aplicados após recarregar a página.
- [ ] `/categorias` lista as categorias ativas e direciona para os serviços filtrados.
- [ ] Cada cartão mostra a imagem principal e informa quando existem outras fotos.
- [ ] A página de detalhes apresenta todas as imagens ativas (até cinco) com navegação acessível.
- [ ] Uma imagem ausente ou quebrada apresenta placeholder neutro, sem imagem de outro serviço.
- [x] A entrega de imagem usa rota same-origin autenticada no backend; a integração real foi testada no Preview de `dev`, incluindo pausa, republicação e remoção.
- [x] Serviços ilustrativos aparecem em seção própria da homepage, mesmo quando existem serviços publicados, e não entram nos resultados reais nem nos totais.
- [ ] Os fluxos `?auth=demo` e `?poc=01` continuam funcionando.
- [ ] Cadastro, edição, pausa/publicação, remoção e upload de imagens continuam funcionando.
- [ ] Lint, testes pertinentes e build passam; as validações manuais do Preview são registradas separadamente.
- [x] Nenhuma alteração foi promovida a `main`/Production neste ciclo; `main` permanece em `49354a46863d5a5eb36ce32e450b975d4087fe3b`.

## 9. Fora do escopo

- Novo banco de dados, serviço externo de busca ou geolocalização.
- Paginação backend e busca avançada sem necessidade medida.
- Avaliações, estrelas, comentários, reputação ou selos de verificação.
- Pagamentos, agendamento, contratação ou chat interno.
- Foto de perfil e gestão de mídia administrativa.
- Compressão/otimização de imagens no servidor.
- Habilitação do backend em Production ou uso de dados pessoais reais.

## 10. Referências internas

- `src/pages/HomePage.jsx`
- `src/components/home/home-sections.jsx`
- `src/data/homepage.js`
- `src/services/app-api.js`
- `apps-script/conecta-local/Code.gs`
- `docs/ETAPA_4_IMAGENS_DRIVE.md`
- `docs/ROADMAP_ESTUDOS.md`
- `docs/PLANO_REDESIGN_INTERFACE.md`

## 11. Correções pós-integração da PR #28 — 21/11/2026

Após a integração da PR #28 em `dev` e o teste do responsável, três ajustes foram solicitados: imagens reais ainda não apareciam; os serviços fictícios deveriam continuar visíveis junto dos cadastros reais; e as seções `FAQSection`, `PopularServices` e `AboutSection` deveriam permanecer na homepage.

### 11.1. Entrega segura das imagens

- O frontend passa a gerar a URL same-origin `/api/public-images?id=<imageId>` em `src/lib/public-catalog.js`; deixa de depender da URL direta `drive.google.com/uc?export=view`.
- A Function `api/public-images.js` (ID na query string) usa `server/public-image-gateway.js`.
- O gateway chama a ação interna HMAC `public.image.resolve`, aguarda confirmação de elegibilidade e recebe o token OAuth somente no servidor.
- O Apps Script verifica que a imagem está ativa, pertence a um serviço publicado, o usuário está ativo e o MIME/tamanho do arquivo Drive correspondem aos metadados de `IMAGENS`.
- O gateway baixa `files.get?alt=media` com o token OAuth e transmite o stream binário ao navegador; não devolve o token ou o identificador do arquivo Drive ao cliente. Respostas não são armazenadas em cache.
- A rota só funciona em Preview e recusa requisições cross-site. A elegibilidade é revalidada a cada pedido de imagem, inclusive após pausa ou remoção lógica.
- A ação `public.image.resolve` foi adicionada a `APP_ALLOWED_ACTIONS` e `appDispatch_` em `apps-script/conecta-local/Code.gs`.
- **Sincronização operacional concluída:** após o merge da PR #29 em `dev`, o responsável sincronizou o `Code.gs` atualizado com o projeto Apps Script existente e atualizou a implantação Web App usada pelo Preview. O código no GitHub não atualiza automaticamente a implantação remota.
- **Validação manual integrada — PASS:** a entrega com OAuth real server-side, arquivo real do Drive, Apps Script e dados de `IMAGENS` foi confirmada pelo responsável no Preview fixo de `dev`; ver a seção 11.5 para os resultados detalhados.

### 11.2. Serviços reais e exemplos

- A homepage mostra até cinco serviços publicados na seção `Serviços em destaque`.
- Os cinco cartões fictícios de `src/data/homepage.js` aparecem sempre em seção separada `Conheça outros exemplos de serviços`, inclusive quando existem cadastros reais.
- Os exemplos estão marcados como fictícios/ilustrativos e não entram na página `/servicos`, na busca, nos filtros ou na contagem de cadastros reais.
- Os exemplos não têm contato WhatsApp nem página individual de serviço publicada.

### 11.3. Seções institucionais restauradas

- `PopularServices`, `AboutSection` e `FAQSection` voltaram a ser renderizadas em `HomePage.jsx`.
- O id de `PopularServices` foi alterado para `servicos-populares` para não duplicar o id da seção de serviços cadastrados.
- O FAQ foi atualizado para não afirmar incorretamente que busca pública, detalhes e contato ainda não existem; também explica que os cartões de exemplo não representam profissionais reais e que a aplicação permanece demonstrativa.

### 11.4. Testes adicionados

- `tests/images/public-image-gateway.test.js`: valida resolução HMAC, token exclusivamente server-side, transmissão do conteúdo, bloqueio cross-site, rejeição de imagem não elegível, MIME e tamanho.
- `tests/public-catalog/public-catalog.test.js`: valida conversão para URL interna e rejeição de imagem removida/ID inválido.
- `npm run test:images` inclui a nova suíte.
- **CI pós-merge — PASS:** Validate Home Service [#44937440114](https://github.com/kleber-goncalves/home-service/actions/runs/44937440114) e AI Context — Synchronize [#44937440122](https://github.com/kleber-goncalves/home-service/actions/runs/44937440122) concluíram SUCCESS após a integração da PR #29.

### 11.5. Validação manual integrada no Preview de `dev` — PASS (21/11/2026)

Ambiente: Preview fixo da branch `dev`, deployment `dpl_3me1dDL9tjaeQveKPFx8YXYfrDm3` (`READY`, commit `cf0e932b854a48e67c0d69e84136bbae1e40f189`), com integração real ao Apps Script, Google Sheets e Google Drive de teste. O responsável confirmou a atualização do `Code.gs` e da implantação Web App existente.

| Cenário executado | Resultado observado | Estado |
|---|---|---|
| Catálogo `public.services` | Cinco imagens retornadas para `Aparar grama`: 3 JPEG e 2 PNG | PASS |
| Entrega das cinco imagens elegíveis | HTTP 200, Content-Type de imagem e corpo não vazio para 5/5 | PASS |
| Serviço pausado | HTTP 404 para 5/5 imagens | PASS |
| Serviço republicado | HTTP 200, MIME correto e bytes recebidos para 5/5 | PASS |
| Uma imagem removida pela interface | ID antigo retorna HTTP 404 e a imagem não aparece mais no catálogo público | PASS |
| Demais imagens após a remoção | As outras 4 imagens continuam entregues com HTTP 200 | PASS |

Os testes exercitaram o gateway com IDs reais de metadados do catálogo e conteúdo real do Drive; o teste de remoção confirmou a revogação no servidor, não apenas o desaparecimento visual da miniatura. A validação foi executada pelo responsável e documentada como teste funcional manual. Não equivale a auditoria de segurança independente, teste de carga, ensaio de falhas distribuídas ou autorização para uso em produção.


## 12. Busca inteligente com sugestões — 15/12/2026

A busca do catálogo oferece sugestões no header (desktop e menu mobile) e no campo de serviço do hero. A implementação reutiliza o mecanismo de relevância existente em `src/lib/public-catalog.js`, sem IA, serviço externo ou novas chamadas por tecla.

- Componente compartilhado: `src/components/public/service-search-input.jsx`.
- Fonte: catálogo público mantido pelo store compartilhado de `usePublicCatalog`.
- Motor: `getPublicServiceSuggestions()`, que delega a filtragem e ordenação a `filterPublicServices()` e limita a lista a cinco sugestões por padrão.
- As sugestões aparecem após dois caracteres; sinônimos, prefixos, tolerância a pequenos erros e pesos de relevância continuam definidos pelo vocabulário explícito do catálogo.
- Selecionar um serviço publicado abre seu detalhe. Selecionar exemplo ilustrativo encaminha para `/servicos?q=<título>`, sem criar rota de detalhe fictícia.
- No hero, a cidade digitada restringe as sugestões; exemplos demonstrativos sem municípios reais não aparecem quando há filtro de cidade.
- "Ver todos os resultados" abre `/servicos`; o header preserva categoria e cidade presentes na URL.
- Teclado: setas percorrem opções, Enter seleciona opção ativa ou submete o formulário, Escape fecha.
- O texto do header sincroniza com a pesquisa da página `/servicos`, inclusive ao limpar o campo.
- O refresh do catálogo pelo header começa ao focar a busca; homepage e página de serviços reutilizam o mesmo store.
- O protótipo segue limitado à resposta atual do catálogo (até 100 serviços). Não garante sugestões fora desse conjunto.
- Alteração somente em frontend/documentação/testes: sem mudanças em Apps Script, Sheets, contratos públicos, autenticação ou armazenamento.

Testes em `tests/public-catalog/public-catalog.test.js` cobrem limite, ordenação compartilhada, filtros por cidade/categoria e exemplos demonstrativos.
