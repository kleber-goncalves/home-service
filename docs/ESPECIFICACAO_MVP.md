# Especificação funcional do MVP — Conecta Local

> **Status:** versão 0.5 — requisitos e modelagem consolidados; demonstração acadêmica funcional integrada parcialmente em `dev`. Estado técnico revisado em 03/12/2026 na seção 2. Os requisitos das seções seguintes descrevem o escopo aprovado e não devem ser confundidos com funcionalidades já entregues.  
> **Versão:** 0.5  
> **Data da revisão:** 2026-12-03  
> **Escopo:** requisitos funcionais, regras de negócio, dados demonstrativos e critérios técnicos para o MVP acadêmico.  
> **Importante:** decisões registradas neste documento descrevem o comportamento desejado. Elas não significam que as funcionalidades já estejam implementadas.

## 1. Objetivo e contexto

O Conecta Local pretende aproximar pessoas que procuram serviços locais de profissionais autônomos e pequenos empreendedores.

**Jornada principal:** pesquisar → descobrir → conhecer → entrar em contato.

O projeto é uma demonstração acadêmica. O sistema deverá simular fluxos coerentes com uma aplicação real, incluindo cadastro, login, gestão de serviços e moderação, mas utilizará dados fictícios. Não deverá ser apresentado como plataforma operacional para receber cadastros, credenciais ou dados pessoais reais.

O MVP não será um marketplace transacional: não intermediará pagamentos, contratos, agendamentos ou conversas internas. O contato ocorrerá diretamente entre visitante e profissional, principalmente pelo WhatsApp público informado no perfil.

## 2. Estado atual do projeto — 03/12/2026

A branch `dev` contém uma demonstração acadêmica funcional, com dados fictícios, frontend React/Vite, gateway Vercel Functions, Google Apps Script, Google Sheets e Google Drive. A referência consultada nesta revisão é o commit `2e15e1780545bfeb7178539e63c05ebbc62b44e4`; o Preview associado estava `READY` no deployment `dpl_E88qGotTVjpT1Kdd6w6TL2GuCiXR`. A branch `main` permanece no commit `49354a46863d5a5eb36ce32e450b975d4087fe3b`, sem backend de negócio habilitado.

**Área pública implementada:**
- Homepage, catálogo `/servicos`, categorias `/categorias` e detalhes `/servicos/:serviceId`.
- Busca textual local nos campos título, categoria, descrição, nome público do profissional e localidade; filtros por categoria e cidade.
- PR #70 adicionou pontuação por relevância, vocabulário controlado de sinônimos para seis categorias, correspondência por prefixo e tolerância limitada a erros de digitação. A busca é lexical, não semântica por IA.
- Catálogo usa os dados de `public.services` já carregados no frontend (até 100 registros retornados pela operação atual); não há mecanismo de busca externo, geolocalização ou paginação de backend.
- Página de detalhes com categoria, título, descrição, nome público do profissional, municípios atendidos, galeria de até cinco imagens, preço, contato por WhatsApp e seção de FAQ compartilhada.
- Perfil público em `/profissionais/:professionalId`, com nome público, apresentação, foto opcional, cidade principal, regiões atendidas, WhatsApp e serviços publicados do profissional. O nome nos cards e detalhes direciona para esse perfil. A implementação está em andamento na branch `feat/public-professional-profile`.
- PR #69 integrou rolagem suave ao topo entre rotas com Lenis; âncoras, movimento reduzido e navegação do histórico têm tratamento próprio.
- PRs #62–#64 integraram skeletons contextuais e cache em memória compartilhado do catálogo entre rotas.

**Área profissional implementada:**
- Cadastro e confirmação demonstrativa, login/logout e sessão por cookie HttpOnly; alteração de e-mail com reautenticação e código demonstrativo.
- Edição do perfil, foto de perfil e gerenciamento dos próprios serviços e imagens.
- Criação e edição de serviço com nome, categoria, descrição e cidades atendidas; a criação atual publica o serviço após a validação. Não há formulário/ação para salvar rascunho.
- Pausar, republicar e remover logicamente os próprios serviços; filtros por situação e pesquisa textual local em Meus serviços, sem requisição por tecla.
- Dashboard com indicadores de gestão do catálogo, distribuição por categoria/cidade, situação e cobertura de imagens. Não representa audiência ou desempenho comercial.

**Lacunas funcionais verificadas no código em 04/12/2026:**
- Preço e busca local em Meus serviços estão integrados e validados no Preview de `dev` (PRs #72 e #73).
- O perfil público do profissional está em implementação na branch `feat/public-professional-profile`; ainda depende de CI, merge, sincronização/publicação do Apps Script existente e validação manual no Preview.
- Visualizações, cliques no WhatsApp e conversões não são coletados; os gráficos atuais não devem ser interpretados como métricas de audiência.
- Envio real de e-mail, recuperação de senha, painel administrativo funcional, denúncias/moderação e gestão administrativa de categorias/cidades continuam pendentes.

**Persistência e limites:** o backend utiliza dez abas operacionais: `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CATEGORIAS`, `CIDADES`, `SERVICOS`, `SERVICO_CIDADES`, `IMAGENS` e `AUDITORIA`. A modelagem de referência prevê 12 abas; `CONTROLE_AUTENTICACAO` e `DENUNCIAS` ainda não possuem fluxos operacionais integrados.

A demonstração continua restrita ao Preview da `dev`, usa somente dados fictícios e não foi aprovada para Production, escala comercial ou recebimento de dados pessoais/credenciais reais.

## 3. Classificação e leitura dos requisitos

- **Decisão funcional aprovada:** comportamento escolhido para o MVP nesta rodada de levantamento.
- **Validação técnica pendente:** requisito aprovado conceitualmente, mas cuja viabilidade, segurança ou comportamento ainda precisa ser comprovado.
- **Implementado na demonstração integrada em `dev`:** funcionalidade presente no código e, quando indicado, validada manualmente no Preview. A evidência de validação é específica ao fluxo e à data informados; não presume que todas as alterações posteriores tenham sido retestadas.
- **Fora do MVP:** funcionalidade explicitamente excluída da primeira entrega.

A especificação deve ser usada como referência para a modelagem. Não transformar uma pendência técnica em decisão por conveniência nem apresentar propostas futuras como comportamento já existente.

## 4. Decisões de produto e arquitetura consolidadas

1. Visitantes podem pesquisar e visualizar serviços públicos sem criar conta.
2. Um profissional poderá manter vários serviços, sem limite numérico fixo no MVP.
3. O backend de negócio inicial será Google Apps Script; os dados ficarão em Google Sheets e as imagens em Google Drive. A Vercel Function atuará como gateway HTTP server-side entre React e Apps Script, sem assumir as regras de domínio ou a autoridade dos dados. Não foi escolhido Firebase ou outro provedor de autenticação.
4. O login pretendido utilizará e-mail e senha próprios do Conecta Local, com a lógica no Apps Script. Essa decisão é para a demonstração acadêmica com dados fictícios, não uma aprovação para receber credenciais reais ou colocar o serviço em produção.
5. A confirmação de e-mail e a recuperação de senha serão simuladas durante a demonstração, com códigos apresentados na própria interface. Não haverá envio real de e-mails nesta etapa. O fluxo deverá permitir futura integração de envio por e-mail sem redesenhar a experiência.
6. A autenticação própria só poderá ser implementada depois de provas de conceito que validem a comunicação React → Vercel Function → Apps Script, assinatura da chamada servidor-servidor, armazenamento de senha, cookie/sessão, expiração e revogação.
7. A publicação de serviços será automática após validação do backend e confirmação de que a conta está ativa.
8. Denúncias serão analisadas por administrador; o recebimento de uma denúncia não removerá automaticamente o conteúdo.
9. Não expor endereço residencial completo. Utilizar cidades e áreas de atendimento.
10. Todos os registros usados na demonstração serão fictícios e identificados como dados de exemplo.
11. Google Sheets não é banco relacional. Considerar concorrência, cotas, latência e integridade; não prometer escala de produção.

## 5. Atores e permissões

| Ator | Permissões |
|---|---|
| Visitante | Pesquisar, filtrar, visualizar serviços e perfis públicos e iniciar contato pelos canais divulgados |
| Profissional | Gerenciar o próprio perfil e somente os próprios serviços, após autenticação |
| Administrador | Gerenciar profissionais, serviços, categorias, localidades e denúncias; consultar a auditoria |

A autorização deve ser verificada no Apps Script em toda operação protegida. Nunca confiar em `role`, `userId`, `ownerId` ou estado enviados pelo navegador sem validar a identidade e a permissão no backend.

## 6. Requisitos funcionais aprovados

### 6.1. Área pública, pesquisa e resultados

- Acesso sem login.
- Pesquisa textual por nome do serviço, nome público do profissional e palavras presentes na descrição.
- Filtros por categoria, cidade e bairro/região de atendimento.
- Ordenação por relevância (quando houver termo de pesquisa) e por data de publicação mais recente.
- Não haverá filtro de preço obrigatório no escopo inicial.
- Exibir somente serviços publicados e elegíveis: o profissional precisa estar ativo e o serviço não pode estar pausado, suspenso ou removido.
- Perfis públicos devem mostrar somente os campos definidos como públicos; nome completo, e-mail e telefone alternativo permanecem privados.
- A consulta do perfil público retorna no máximo 12 serviços por página e permite carregar os seguintes sem ampliar indefinidamente a resposta do gateway.
- O visitante poderá iniciar contato pelo WhatsApp do profissional. O sistema não deve inventar, completar ou divulgar um número alternativo não autorizado.

### 6.2. Perfil do profissional

O visitante poderá abrir `/profissionais/:professionalId` a partir do nome público nos cartões e detalhes de serviços. A página apresenta somente os campos públicos definidos abaixo e a lista paginada de serviços publicados do profissional. A conta precisa estar ativa; serviços pausados, suspensos, removidos ou em rascunho não serão exibidos. A consulta retorna até 12 serviços por chamada.

| Campo | Obrigatoriedade | Visibilidade |
|---|---|---|
| Nome completo | Obrigatório; 2 a 120 caracteres | Privado, para uso interno |
| Nome público | Obrigatório; 2 a 80 caracteres | Público |
| Apresentação/descrição | Obrigatória; até 500 caracteres | Pública |
| Foto de perfil | Opcional; no máximo 1 imagem | Pública quando o perfil estiver elegível |
| Cidade principal | Obrigatória; selecionada de lista cadastrada | Pública |
| Bairros/regiões atendidos | Opcionais; texto livre | Públicos |
| WhatsApp | Obrigatório | Público |
| Telefone alternativo | Opcional | Privado por padrão |
| E-mail de acesso | Obrigatório e único | Privado; não será exibido publicamente |

A conta poderá atender várias cidades e bairros. O endereço residencial completo não será solicitado nem exibido. A normalização do e-mail removerá espaços externos e tratará letras maiúsculas/minúsculas como equivalentes para fins de unicidade e login.

### 6.3. Cadastro, autenticação e conta

**Modelo escolhido para a demonstração:** autenticação própria com e-mail e senha, usando Apps Script como autoridade de negócio e Vercel Function como gateway de confiança. A implementação foi integrada em `dev` pelo PR #15 e validada manualmente em Preview em 16/11/2026, com dados fictícios. Isso não representa aprovação para produção.

**Cadastro e ativação**
1. O visitante informa os dados exigidos e uma senha.
2. A conta é criada como `pending_activation`.
3. O backend gera um código de confirmação de 6 dígitos.
4. Na demonstração, o código é exibido na interface, sem envio de e-mail.
5. O código expira em 10 minutos, aceita no máximo 5 tentativas e só pode ser utilizado uma vez.
6. Solicitações de novo código respeitam intervalo mínimo de 60 segundos e invalidam o código anterior.
7. Após confirmação válida, a conta profissional passa para `active` somente se já possuir exatamente um perfil válido em `PROFISSIONAIS`; caso contrário, permanece `pending_activation` até concluir o perfil. Contas `admin` não exigem perfil profissional. A mudança de papel que gere vínculos incompatíveis será bloqueada até tratamento seguro e auditado.

**Política de senha aprovada**
- Mínimo de 15 caracteres.
- A implementação deverá aceitar pelo menos 64 caracteres.
- Letras maiúsculas, minúsculas, números, símbolos e espaços permitidos; não exigir classes específicas.
- Rejeitar senhas comuns ou conhecidamente comprometidas.
- Não exigir troca periódica sem motivo.
- Nunca armazenar senha em texto puro, nem registrar senha em logs.
- A implementação da demonstração utiliza Argon2id via `hash-wasm@4.13.0` no gateway Node.js, com perfil `m=19456 KiB,t=2,p=1` investigado na POC-03 (mediana aproximada de 130 ms nas medições registradas). Hash, salt e identificador do algoritmo são enviados ao Apps Script; a comparação é feita no servidor com `timingSafeEqual`. Não tratar esses resultados como auditoria independente ou aprovação para produção.

**Login e tentativas**
- Respostas de erro genéricas, sem revelar se o e-mail está cadastrado.
- Contabilizar tentativas incorretas no backend.
- Após 5 falhas dentro de uma janela de contabilização de 15 minutos, aplicar bloqueio temporário de 15 minutos. O contador é controlado no backend por identificador HMAC do e-mail normalizado; login bem-sucedido reinicia o controle. Testar abuso de bloqueio malicioso contra contas.
- Login correto reinicia a contagem.
- A estratégia precisa ser testada contra bloqueio malicioso de contas; o contador não pode ser confiado ao frontend.

**Sessões**
- Expiração por 30 minutos de inatividade.
- Duração máxima de 8 horas.
- Logout invalida a sessão imediatamente.
- Alteração/recuperação de senha, suspensão ou encerramento da conta invalidam todas as sessões existentes.
- A demonstração principal utiliza o cookie `__Host-conecta_local_session` emitido pela Vercel Function com `HttpOnly; Secure; SameSite=Strict; Path=/`, sem `Domain`. O token original não é exposto ao React; o Apps Script recebe e valida seu hash. CSRF, Origin, HMAC, logout e revogação fazem parte do fluxo integrado. Em 20/11/2026, o responsável confirmou os testes do fluxo no Preview atualizado de `dev`. A POC-04 é outro experimento, independente e desabilitado; não participa dessa sessão.

**Recuperação de senha — requisito futuro, ainda não implementado**
- O profissional informa o e-mail; a resposta não deve permitir enumerar contas.
- Código de 6 dígitos, validade de 10 minutos, até 5 tentativas, uso único e intervalo de 60 segundos entre solicitações.
- Um novo código invalida o anterior.
- Durante a demonstração, o código aparece na interface. No futuro, poderá ser enviado por e-mail.
- Após validar o código, o profissional cadastra nova senha conforme a política aprovada; as sessões anteriores são invalidadas.

**Alteração de senha — requisito futuro, ainda não implementado**
- Exigir senha atual, nova senha e confirmação.
- Validar a nova senha no backend.
- Invalidar todas as sessões anteriores.
- Registrar o evento de auditoria sem armazenar senhas.

**Alteração de e-mail — integrada em `dev` pela PR #34**
- Exigir reautenticação com a senha atual; a verificação Argon2id ocorre no gateway server-side.
- Normalizar e validar o novo endereço e verificar unicidade e reserva concorrente no Apps Script.
- Gerar código demonstrativo com HMAC vinculado ao usuário e ao destino, validade de 10 minutos, até cinco tentativas e intervalo mínimo de 60 segundos.
- Manter o endereço atual até a confirmação válida.
- No sucesso, consumir o código, atualizar o e-mail verificado, invalidar outros códigos, registrar auditoria e revogar todas as sessões; novo login é exigido.
- A confirmação foi testada manualmente pelo responsável no Preview em 24/11/2026 após sincronização/publicação do Apps Script.
- **Limite:** o código é exibido na interface e nenhum e-mail real é enviado.

**Envio real de e-mail no futuro**
- Não enviar e-mails nesta etapa.
- Planejar a futura ativação para confirmação e recuperação de acesso por e-mail, mantendo os mesmos prazos e regras.
- A implementação futura deverá observar as cotas vigentes do Apps Script/MailApp e não poderá exibir códigos na interface ou registrá-los em logs.

### 6.4. Serviços

Um profissional poderá cadastrar vários serviços, sem limite numérico fixo no MVP.

**Estado de implementação em 03/12/2026:** o formulário atual recebe nome, categoria, descrição e municípios atendidos. A criação grava o serviço como `published`; embora o domínio aceite o estado `draft`, a interface não oferece salvar rascunho. Os campos de preço permanecem previstos no modelo, mas não são editáveis nem expostos publicamente (detalhe na seção 2).

**Estado atual da demonstração em `dev`:** criação, edição, pausa, publicação e remoção lógica estão integradas ao Sheets. A PR #23 adicionou `service.update` e `service.remove`, com validação de sessão/papel/propriedade no Apps Script, preservação do registro na remoção e auditoria. Em 20/11/2026, após o responsável sincronizar e publicar a versão atualizada do Apps Script, ele confirmou que os testes manuais passaram no Preview fixo atualizado de `dev`.

**Etapa 3 integrada e validada no Preview de `dev` pela PR #25 em 20/11/2026:** o fluxo usa `SERVICO_CIDADES` para múltiplos municípios, valida IDs/cidades no Apps Script e mantém fallback para serviços legados. O responsável confirmou sincronização/publicação do Apps Script, persistência do vínculo múltiplo e descoberta pública pelos dois municípios durante a validação manual registrada no roadmap. Os cenários manuais adicionais não compartilhados permanecem sem afirmação de teste.

| Campo | Regra |
|---|---|
| Nome do serviço | Pode ficar ausente/incompleto em `draft`; obrigatório na publicação, 5 a 100 caracteres |
| Descrição | Pode ficar ausente/incompleta em `draft`; obrigatória na publicação, até 1.000 caracteres |
| Categoria | Pode ficar ausente em `draft`; obrigatória e ativa na publicação. Uma categoria desativada posteriormente não oculta serviços já associados. |
| Cidades de atendimento | `draft` pode não ter cidade; a publicação exige pelo menos uma cidade ativa associada por `SERVICO_CIDADES`; múltiplas cidades permitidas |
| Bairros/regiões | Opcionais; texto livre |
| Preço | Modalidade obrigatória na publicação; valor obrigatório somente para preço fixo e a partir de |
| Imagens | Opcionais; até 5 por serviço; cada arquivo até 5 MB |

**Modalidades de preço**
- Preço fixo — exige valor.
- A partir de — exige valor inicial.
- Negociável — exibe “Preço a combinar”.
- Sob consulta — orienta o visitante a consultar pelo WhatsApp.
- Não informado — não exibe preço.

Valores monetários devem ser numéricos e não negativos quando a modalidade exigir valor.

**Imagens**
- Perfil: no máximo 1 imagem ativa, na posição 1.
- Serviço: até 5 imagens ativas, com posições exclusivas de 1 a 5.
- Formatos permitidos: JPG/JPEG, PNG e WebP.
- Tamanho máximo exato: 5.000.000 bytes (5 MB) por arquivo.
- Imagens removidas não ocupam posição; uma posição liberada pode ser reutilizada.
- Validar conteúdo real, tamanho, autorização, quantidade e posição no backend; não confiar apenas na extensão ou no MIME enviado pelo navegador.

**Rascunho, publicação e estados**
- Um serviço pode ser salvo como `draft` incompleto, sem cidade associada e sem categoria, nome, descrição ou modalidade de preço completos. O rascunho não aparece publicamente.
- Na publicação, nome (5–100), descrição (até 1.000), categoria ativa, modalidade/preço coerentes, conta ativa, perfil válido e pelo menos uma cidade ativa são obrigatórios. Após a validação do backend, a publicação ocorre automaticamente no fluxo de conclusão.
- `draft`: em elaboração, privado e não pesquisável.
- `published`: visível publicamente quando a conta estiver ativa e as demais regras forem satisfeitas.
- `paused`: oculto; o profissional pode reativar se não houver bloqueio administrativo.
- `suspended`: oculto por decisão administrativa; somente administrador pode reativar ou remover, com justificativa auditada.
- `removed`: removido logicamente pelo profissional ou administrador; não aparece publicamente e permanece no histórico.
- O profissional pode editar, pausar, reativar ou remover somente seus próprios serviços.
- Uma suspensão administrativa não pode ser ignorada pelo profissional.
- A suspensão/fechamento da conta oculta os serviços e restringe imagens, mas não sobrescreve o estado individual do serviço. Na reativação, somente serviços cujo estado individual continue `published` poderão voltar a aparecer.
- `publicado_em` registra a primeira publicação e é preservado em pausas e reativações.

### 6.5. Localidades e categorias

**Localidades**
- Cidade e estado serão selecionados de lista pré-cadastrada.
- O profissional poderá informar mais de uma cidade e bairros/regiões atendidos.
- Bairro/região será texto livre.
- O administrador poderá consultar e cadastrar cidades.
- Não haverá GPS, rastreamento ou divulgação de endereço residencial.

**Categorias iniciais**
1. Construção e reformas
2. Elétrica
3. Hidráulica
4. Limpeza
5. Beleza e estética
6. Tecnologia
7. Aulas e educação
8. Transporte
9. Outros

O administrador poderá cadastrar, editar, desativar e reativar categorias. Categoria inativa não poderá ser escolhida em novos serviços. Serviços existentes nessa categoria continuarão disponíveis. Exclusão definitiva somente quando não houver serviços vinculados.

### 6.6. Imagens e visibilidade no Google Drive

O fluxo de upload e gerenciamento de imagens no Drive está integrado em `dev` pela PR #26. A implementação aceita JPG/JPEG/PNG/WebP até 5.000.000 bytes, limita a cinco imagens ativas por serviço, utiliza upload retomável e mantém metadados em `IMAGENS`. A foto de perfil tem fluxo próprio integrado pela PR #33.

- Serviço publicado e conta ativa: a imagem elegível pode ser visualizada pelo gateway público.
- Serviço pausado, suspenso ou removido: a entrega é bloqueada.
- Conta suspensa ou encerrada: as imagens associadas deixam de ser elegíveis.
- Arquivos permanecem privados no Drive; o navegador recebe o conteúdo pela rota same-origin `/api/public-images?id=<imageId>`.
- O token OAuth permanece no servidor; o Apps Script revalida a elegibilidade, MIME e tamanho do arquivo.
- A validação manual no Preview de `dev` em 21/11/2026 confirmou cinco imagens elegíveis com HTTP 200, bloqueio durante pausa, recuperação após republicação e bloqueio individual após remoção.

A integração foi confirmada pelo responsável com Apps Script, Sheets e Drive de teste. Isso não constitui auditoria independente, teste de carga ou aprovação para Production. A limitação permanece: revogar acesso no Drive não apaga cópias já baixadas ou capturadas.

**Limitação conhecida:** uma pessoa pode copiar ou baixar uma imagem enquanto ela estiver pública. Revogar o acesso no Drive não apaga cópias já baixadas, capturas de tela ou arquivos redistribuídos. A mudança de permissão também deve ser verificada em testes de transição e falha parcial.

### 6.7. Denúncias

Qualquer visitante poderá denunciar um perfil ou serviço sem criar conta. **O recebimento e a gestão de denúncias ainda não estão implementados.**

**Motivos**
- Informações falsas.
- Serviço inexistente.
- Conteúdo inadequado.
- Suspeita de fraude.
- Anúncio duplicado.
- Outro motivo.

**Dados da denúncia**
- Alvo: perfil ou serviço (obrigatório).
- Motivo (obrigatório).
- Descrição complementar (opcional; até 500 caracteres).
- Se o motivo for “Outro”, a descrição será obrigatória.
- Anexos/imagens não serão permitidos no MVP.
- Identificação do denunciante não será obrigatória.
- Data/hora e identificador serão gerados pelo backend.

**Estados:** `received`, `in_analysis`, `valid`, `invalid`, `closed`. Os estados `valid`, `invalid` e `closed` são finais no MVP.

Cada denúncia aponta para exatamente um alvo: profissional ou serviço. O motivo `nonexistent_service` só se aplica ao alvo serviço; `other` exige descrição. `analisado_em` fica nulo em `received`/`in_analysis` e é preenchido pelo backend ao alcançar qualquer estado final (`valid`, `invalid` ou `closed`). O recebimento de denúncia não remove nem suspende automaticamente o conteúdo. Um administrador analisa, registra a decisão e aplica a ação cabível.

### 6.8. Painel administrativo e governança

O painel administrativo mínimo permitirá:
- listar, pesquisar e consultar profissionais; suspender e reativar contas;
- listar e pesquisar serviços; suspender, reativar ou remover serviços;
- consultar denúncias, analisar e registrar decisões;
- cadastrar, editar, desativar e reativar categorias;
- consultar e cadastrar cidades;
- consultar o histórico de auditoria.

**Primeiro administrador**
- Será criado manualmente pelo responsável pelo projeto, por procedimento controlado.
- O formulário público não permitirá escolher ou enviar o papel de administrador.
- Somente administrador autorizado poderá conceder esse papel a outra conta.
- Toda autorização administrativa será validada no Apps Script, nunca apenas pela interface.

**Suspensão da conta**
- A conta recebe `suspended`.
- O acesso ao painel é bloqueado e todas as sessões são invalidadas.
- Serviços ficam ocultos e imagens associadas deixam de ter acesso público.
- A reativação pelo administrador restaura a visibilidade apenas dos serviços que eram publicados e não possuem bloqueio individual.

**Suspensão individual**
- O administrador pode suspender um serviço sem suspender o profissional.
- A justificativa é obrigatória e auditada.
- O profissional não pode remover a suspensão.
- O administrador decide entre reativar ou remover o serviço.

### 6.9. Encerramento de conta e retenção

- O profissional poderá solicitar o encerramento da própria conta.
- A conta recebe `closed`; as sessões são invalidadas.
- Seus serviços deixam de aparecer publicamente e as imagens são restringidas.
- Na demonstração, os registros permanecem armazenados enquanto o projeto estiver ativo, para preservar histórico e relacionamentos.
- O administrador poderá limpar os dados fictícios por procedimento controlado.
- Essa retenção foi definida para a demonstração; uma futura versão com dados reais exigirá política própria de privacidade, retenção e exclusão, considerando a LGPD.

### 6.10. Auditoria

Registrar, no mínimo, eventos relevantes como:
- login e eventos de autenticação relevantes;
- criação de conta;
- alteração de perfil;
- criação, alteração, pausa, reativação ou remoção de serviço;
- suspensão/reativação de conta ou serviço;
- recebimento e análise/decisão de denúncia;
- alteração de categoria/localidade;
- encerramento de conta;
- ações de concessão/revogação de papel administrativo.

Cada evento deverá conter identificador, ator, ação, entidade afetada, resultado e data/hora; detalhes complementares serão estruturados e sanitizados. A aplicação tratará `AUDITORIA` como append-only: somente o backend escreve e a interface administrativa consulta sem editar. Isso não torna a planilha inviolável contra editores com acesso direto. Não registrar senhas, hashes de senha, salts, códigos, tokens, hashes de tokens, chaves ou dados pessoais desnecessários. Alterações de dados e inclusão do evento correspondente serão agrupadas no mesmo `spreadsheets.batchUpdate` do arquivo de dados. Falhas de lote não serão consideradas sucesso; tentar registrar a falha em gravação separada.

### 6.11. Comportamento e tratamento de falhas

- Exibir estados de carregamento, sucesso, vazio e erro.
- Não apresentar sucesso antes de receber confirmação do backend.
- Em falha de comunicação, preservar os dados preenchidos no formulário.
- Impedir envios duplicados por duplo clique.
- Confirmar antes de ações destrutivas ou administrativas.
- Após expiração de sessão, solicitar novo login.
- Mostrar mensagens amigáveis; detalhes técnicos ficam no log, sem segredos ou dados pessoais desnecessários.
- Cadastro, login e administração não terão funcionamento offline no MVP.

## 7. Regras gerais de validação

- Validar campos obrigatórios e limites de caracteres no React e novamente no Apps Script.
- Remover espaços externos e normalizar e-mail.
- Impedir e-mails duplicados considerando a normalização definida.
- Validar formato plausível de WhatsApp com DDD e número; o backend não pode confiar apenas em máscara visual.
- Validar categoria ativa e cidade cadastrada no momento da operação.
- Rejeitar preços negativos e valores ausentes em modalidades que exigem valor.
- Validar quantidade, tamanho e conteúdo real dos arquivos.
- Tratar descrições como texto simples; não renderizar HTML fornecido pelo usuário como conteúdo confiável.
- Verificar identidade, papel, propriedade e estado da conta no backend a cada operação protegida.
- Aplicar controle de concorrência nas operações críticas para evitar duplicidade, inconsistência de estado ou corrida entre atualizações.
- Validar unicidade simples/composta, FKs lógicas e regras condicionais no backend; Sheets não impõe integridade relacional automaticamente.
- Usar lock em operações críticas de leitura–validação–gravação; o lock não substitui atomicidade de lote.
- Operações com Drive são etapas separadas do Sheets; confirmar permissões e reconciliar falhas antes de apresentar conclusão integral.

## 8. Estados de domínio consolidados

| Entidade | Estados |
|---|---|
| Conta profissional | `pending_activation`, `active`, `suspended`, `closed` |
| Serviço | `draft`, `published`, `paused`, `suspended`, `removed` |
| Denúncia | `received`, `in_analysis`, `valid`, `invalid`, `closed` |
| Categoria | ativa / inativa |
| Arquivo de imagem | `active`, `removed`; acesso público/privado é calculado pela imagem e pelos estados do proprietário/serviço |

A conta funciona como condição superior de visibilidade. A suspensão/fechamento oculta serviços e imagens sem sobrescrever `SERVICOS.status`; na reativação, somente serviços cujo estado individual continue `published` são elegíveis. `draft` nunca é público. Categorias/cidades inativadas não retiram automaticamente serviços e vínculos existentes.

## 9. Dados da demonstração

Preparar uma base inicial fictícia, com referência sugerida:
- 8 profissionais fictícios;
- 16 a 24 serviços;
- todas as categorias iniciais;
- 3 a 5 cidades cadastradas;
- alguns exemplos de denúncias e decisões administrativas;
- 1 administrador criado manualmente.

As quantidades são uma base inicial para demonstração, não um limite de arquitetura. Identificar claramente os dados como fictícios na interface e na documentação. Não utilizar nomes, telefones, e-mails, fotos ou senhas de pessoas reais sem necessidade e autorização; preferir dados sintéticos e imagens licenciadas/adequadas.

## 10. Requisitos não funcionais

| ID | Requisito | Orientação |
|---|---|---|
| RNF-01 | Responsividade | Fluxos utilizáveis em celular e desktop |
| RNF-02 | Acessibilidade | HTML semântico, foco visível, teclado, rótulos e contraste |
| RNF-03 | Desempenho | Carregar listas e imagens proporcionalmente; evitar leituras integrais repetidas das planilhas |
| RNF-04 | Segurança | Validar entrada, identidade, propriedade e permissões no Apps Script |
| RNF-05 | Privacidade | Minimizar dados, identificar a finalidade e não expor dados privados |
| RNF-06 | Resiliência | Tratar estados de erro, falhas parciais e concorrência |
| RNF-07 | Manutenibilidade | Separar interface, API, validação e regras de negócio |
| RNF-08 | Compatibilidade | Priorizar navegadores modernos e validar a comunicação real com o Web App |

## 11. Fora do escopo do MVP

- pagamentos ou intermediação financeira;
- contratação e assinatura de contratos;
- agendamento e calendário de disponibilidade;
- chat interno;
- orçamentos complexos;
- avaliações, notas ou comentários públicos;
- favoritos e recomendações personalizadas;
- rastreamento/geolocalização em tempo real;
- aplicativo nativo Android/iOS;
- anexos em denúncias;
- envio real de e-mails durante a demonstração atual;
- funcionamento offline para operações privadas ou administrativas;
- limites de volume, analytics e relatórios avançados sem necessidade acadêmica.

## 12. Estado das validações técnicas e pendências

As provas de conceito de transporte, assinatura, armazenamento de senha e o fluxo de autenticação principal foram executadas em ambiente controlado com dados sintéticos. A existência desses controles não equivale a auditoria independente, certificação ou aprovação para Production.

1. **Comunicação e HMAC — integrados:** POC-01 e POC-02 foram integradas a `dev`; assinatura HMAC-SHA-256, timestamp, nonce e proteção contra replay possuem ensaios automatizados e manuais registrados.
2. **Armazenamento de senha — integrado à demonstração:** Argon2id via `hash-wasm@4.13.0`, perfil `m=19456 KiB,t=2,p=1`, e comparação no gateway com `timingSafeEqual`. O valor de desempenho da POC é uma medição pontual, não uma garantia de capacidade ou certificação.
3. **Sessão principal — integrada:** cookie HttpOnly/Secure/SameSite, CSRF, Origin, hash de token no Sheets, logout e revogação fazem parte do fluxo principal. O responsável confirmou a revalidação manual do fluxo principal no Preview atualizado de `dev` em 20/11/2026.
4. **POC-04 — sessão sintética independente:** integrada pela PR #14, mas permanece desabilitada e não integra o login principal. Os ensaios sintéticos foram concluídos; recursos temporários foram limpos. Dois pontos de hardening bloqueiam qualquer reativação: leitura de corpos/respostas limitada somente após leitura integral e ausência de rate limiting/limite de emissão. Não reativar.
5. **Autorização — integrada e validada em `dev`:** a PR #22 integrou autorização por papel confiável e propriedade no Apps Script. A suíte `tests/authorization/` usa o `Code.gs` real em harness Node/VM com Sheets/Properties/LockService simulados. Validações manuais registraram recusa de acesso cruzado (`SERVICE_NOT_FOUND`, HTTP 404) e de papel inadequado (`ROLE_FORBIDDEN`, HTTP 403).
6. **Ciclo de vida dos serviços — integrado:** a PR #23 integra `service.update` e `service.remove`; o proprietário é derivado da sessão, mass assignment é recusado e estados administrativos são protegidos. A remoção lógica preserva a linha em `SERVICOS` e registra evento em `AUDITORIA`. O responsável confirmou a validação manual no Preview em 20/11/2026.
7. **Persistência e integridade:** Google Sheets é utilizado para a demonstração. Não presumir transação relacional ou atomicidade entre serviços distintos. As dez abas operacionais atuais estão listadas na seção 2; `CONTROLE_AUTENTICACAO` e `DENUNCIAS` permanecem sem fluxo integrado. Gravações de negócio e auditoria não devem ser descritas como atômicas sem evidência específica.
8. **Google Drive — imagens integradas:** upload retomável e gerenciamento de até cinco imagens por serviço; foto de perfil com fluxo próprio. Arquivos privados são entregues por gateway same-origin, que mantém OAuth no servidor e revalida elegibilidade. O responsável confirmou os fluxos manuais principais de imagens de serviço e foto de perfil no Preview; a validação não representa teste de carga ou auditoria independente.
9. **Conta e e-mail — alteração integrada de forma demonstrativa:** a PR #34 implementa reautenticação com senha atual, confirmação de novo endereço, unicidade, expiração/limite de tentativas, auditoria e revogação de sessões. O responsável confirmou os testes manuais em 24/11/2026 após atualização do Apps Script. O código é exibido na interface e não há envio real de e-mail. Recuperação de senha ainda não está implementada.
10. **Catálogo público — integrado:** PRs #28 e #29 implementam homepage, catálogo, categorias, detalhes, galeria e entrega segura das imagens. A integração real de imagens foi validada manualmente no Preview em 21/11/2026. Os detalhes da evidência e os critérios de interface ainda não homologados estão em `docs/PLANO_CATALOGO_PUBLICO_E_NAVEGACAO.md`.
11. **Design visual — em andamento:** a consolidação visual foi iniciada e recebeu code splitting, carregamento sob demanda, tokens semânticos, skeletons, cache, preenchimento radial e rolagem suave. A validação visual completa por viewport e as medições reais de Web Vitals continuam pendentes; consultar `docs/PLANO_REDESIGN_INTERFACE.md` e `docs/AUDITORIA_VISUAL_PERFORMANCE_ACESSIBILIDADE.md`.
12. **Limites operacionais:** não há auditoria independente, teste de carga ou aprovação de segurança para produção. Antes de qualquer uso fora da demonstração, seriam necessárias revisões de cotas, latência, concorrência, backup, monitoramento, privacidade, retenção e resposta a incidentes.
13. **Busca inteligente — integrada pela PR #70:** pesquisa lexical por relevância, sinônimos, prefixos e tolerância limitada a erros; testes automatizados foram incluídos. Não é IA semântica e opera sobre a lista pública carregada no cliente.
14. **Rolagem entre rotas — integrada pela PR #69:** usa Lenis para rolar suavemente ao topo em navegação programática e mantém tratamento separado para âncoras, movimento reduzido e histórico do navegador.
15. **Preço — implementação na branch `feat/service-pricing`, aguardando integração:** cinco modalidades, valores em centavos na fronteira da aplicação, validação server-side, persistência em `modalidade_preco`/`valor_preco`, leitura privada e exposição pública sanitizada foram adicionadas em código e testes. A conclusão operacional depende de CI, merge, sincronização/publicação da implantação Apps Script existente e validação manual integrada na `dev`.


**Critério de bloqueio:** manter a demonstração restrita ao Preview, com dados fictícios. Não habilitar o backend em Production nem aceitar credenciais/dados pessoais reais. Registrar evidências por ambiente e data; não declarar testes manuais concluídos sem executá-los.

## 13. Pesquisa de campo e limitações acadêmicas

A hipótese de problema local ainda deve ser validada, se o prazo permitir, por conversas simples com profissionais e pessoas que contratam serviços. Registrar quantidade de participantes, perguntas, respostas resumidas e limitações, sem publicar dados pessoais.

Se a pesquisa não for realizada, registrar essa limitação no trabalho e apresentar os requisitos como hipóteses de projeto, não como necessidades locais comprovadas.

## 14. Fase 3 — Modelagem lógica consolidada

A modelagem lógica está consolidada em [`MODELAGEM_DADOS.md`](./MODELAGEM_DADOS.md). O documento define 12 entidades e 102 campos, UUIDs, relacionamentos, cardinalidades, estados, unicidade, integridade, visibilidade, auditoria e estratégia de persistência no Sheets/Drive.

## 15. Fase 4 — Esquema físico consolidado

O esquema físico das 12 abas foi aprovado conceitualmente e também está documentado em [`MODELAGEM_DADOS.md`](./MODELAGEM_DADOS.md), na seção 11. Foram definidos o nome e a ordem das abas, a ordem e o nome das 102 colunas, os tipos de célula, os campos opcionais, os valores controlados, os relacionamentos, as validações e as regras de proteção.

A estrutura planejada contém um único arquivo Google Sheets com 12 abas. O arquivo estrutural foi criado pelo responsável pelo projeto e sua exportação foi conferida; as abas e cabeçalhos estão presentes. Isso não significa que os registros sintéticos, o backend Apps Script ou as integrações com Drive tenham sido implementados.

**Estado em 03/12/2026:** a modelagem estrutural de 12 abas está documentada; o fluxo operacional da demonstração utiliza dez abas: `USUARIOS`, `PROFISSIONAIS`, `SESSOES`, `CODIGOS_VERIFICACAO`, `CATEGORIAS`, `CIDADES`, `SERVICOS`, `SERVICO_CIDADES`, `IMAGENS` e `AUDITORIA`. As abas `CONTROLE_AUTENTICACAO` e `DENUNCIAS` ainda não têm fluxos operacionais integrados. O catálogo público, imagens, perfil e alteração demonstrativa de e-mail estão integrados em `dev`. A revisão funcional prioriza agora a integração de preço de ponta a ponta, a pesquisa textual em Meus serviços e a apresentação do preço nos detalhes. A Etapa 6 de redesign/consolidação visual continua em andamento; a pesquisa comunitária permanece pendente de orientação do professor/orientador. Consulte `docs/ROADMAP_ESTUDOS.md`.

