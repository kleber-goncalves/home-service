# Conectar o AgiPerto ao Google Sheets

> **Finalidade:** integração de uma demonstração acadêmica com dados fictícios.
> **Frontend:** React/Vite hospedado na Vercel.
> **Gateway HTTP:** Vercel Functions.
> **Backend de negócio:** um único projeto Google Apps Script.
> **Persistência:** uma planilha Google Sheets e uma pasta Google Drive.
> **Ambientes Vercel:** Preview (`dev`) e Production (`main`), compartilhando o mesmo backend e os mesmos dados.

## 1. Modelo de integração escolhido

A branch `dev` e a branch `main` usam o mesmo projeto Apps Script, a mesma implantação Web App, a mesma chave HMAC, a mesma planilha e a mesma pasta do Drive.

```text
Vercel Preview (branch dev) ───────┐
                                  ├── mesmo Apps Script (/exec)
Vercel Production (branch main) ──┘       │
                                          ├── mesma planilha Google Sheets
                                          └── mesma pasta Google Drive
```

**Não crie outro projeto Apps Script, outra implantação ou outra planilha para conectar a `main`.** A decisão é compartilhar a infraestrutura existente enquanto o projeto permanecer uma demonstração acadêmica em desenvolvimento.

O código de `apps-script/conecta-local/Code.gs` nas branches `dev` e `main` foi conferido e possui o mesmo SHA de arquivo. Portanto, a implementação de negócio presente no Apps Script atual é compatível com o código versionado nas duas branches.

## 2. O que a integração permite

Quando configurado, o protótipo pode:

- Ler catálogo público, categorias, serviços, perfis e municípios.
- Cadastrar e autenticar contas demonstrativas.
- Criar, editar, publicar, pausar e remover logicamente os próprios serviços.
- Atualizar perfis e fotos de perfil.
- Fazer upload, gerenciamento e entrega controlada de imagens.
- Registrar eventos relevantes na aba `AUDITORIA`.
- Resolver municípios e consultar CEP.

A confirmação e a alteração demonstrativa de e-mail exibem códigos na própria interface. **Não existe envio real de e-mail.** Utilize somente dados sintéticos.

## 3. Dados e credenciais compartilhados

O projeto Apps Script atual já possui as propriedades privadas necessárias:

| Propriedade do Apps Script | Responsabilidade |
|---|---|
| `CONECTA_LOCAL_SPREADSHEET_ID` | Identifica a planilha usada pelo protótipo |
| `CONECTA_LOCAL_HMAC_SECRET` | Chave que autentica as chamadas server-to-server da Vercel |
| `CONECTA_LOCAL_DRIVE_FOLDER_ID` | Identifica a pasta privada de imagens no Drive |

**Não altere essas propriedades para conectar a `main`.** A implantação atual já as utiliza. Ambas as branches chamarão o mesmo Web App, que continuará usando a mesma planilha e a mesma pasta.

Como consequência, os dados são compartilhados: contas, profissionais, serviços, sessões, códigos demonstrativos, imagens e auditoria. Uma conta criada em `dev` também poderá existir em `main`; alterações feitas em qualquer ambiente atingirão a mesma base.

A planilha e a pasta do Drive devem continuar privadas. Não publique a planilha nem conceda acesso público à pasta de imagens.

## 4. Configurar as variáveis Production na Vercel

O ambiente Preview da branch `dev` já possui as variáveis da integração. A consulta ao projeto Vercel confirmou que ainda não há variáveis no alvo Production.

As variáveis sensíveis existentes no Preview são mascaradas pela Vercel e não podem ser copiadas automaticamente pela integração disponível. Para manter a mesma chave sem expô-la no chat, configure as quatro variáveis abaixo diretamente no painel da Vercel:

1. Abra o projeto **home-service** na Vercel.
2. Entre em **Settings → Environment Variables**.
3. Crie cada variável com alvo **Production** — não selecione Preview.
4. Mantenha intactas as variáveis já existentes no Preview.

| Variável | Valor para Production | Tipo recomendado |
|---|---|---|
| `CONECTA_LOCAL_APPS_SCRIPT_URL` | A mesma URL `/exec` da implantação Apps Script já utilizada pela branch `dev` | Sensitive |
| `CONECTA_LOCAL_HMAC_SECRET` | A mesma chave HMAC configurada na propriedade `CONECTA_LOCAL_HMAC_SECRET` do projeto Apps Script atual e utilizada pela branch `dev` | Sensitive |
| `CONECTA_LOCAL_ALLOWED_ORIGIN` | `https://agiperto.vercel.app` | Plain |
| `CONECTA_LOCAL_PRODUCTION_ENABLED` | `true` | Plain |

A URL pode ser consultada em **Implantar → Gerenciar implantações** no projeto Apps Script já utilizado. Ela deve terminar em `/exec`.

A chave HMAC deve permanecer idêntica nos três pontos: propriedade do Apps Script, variável Preview da branch `dev` e variável Production da branch `main`. **Não envie essa chave pelo chat nem a coloque no GitHub.** Se a chave original não estiver mais disponível para cópia, gere uma nova chave localmente e atualize a propriedade do Apps Script e as variáveis sensíveis dos dois ambientes, sem compartilhar o valor.

A origem permitida é específica da aplicação hospedada na `main`. Não reutilize para Production a origem de Preview da branch `dev`.

## 5. Gate de ativação

O código da `main` possui uma proteção explícita:

- Preview permanece habilitado para o fluxo de desenvolvimento.
- Production só é habilitado quando `CONECTA_LOCAL_PRODUCTION_ENABLED` tem exatamente o valor `true`.
- Outros ambientes continuam bloqueados.

O gate evita que a `main` passe a acessar o backend antes da configuração deliberada. Não remova a proteção nem habilite o gateway antes de confirmar URL, chave HMAC e origem.

## 6. Redeploy e validação

Depois de configurar as quatro variáveis Production:

1. Faça um redeploy do deployment da branch `main` em **Deployments**.
2. Confirme que o deployment está `READY` e associado ao domínio `https://agiperto.vercel.app`.
3. Teste a leitura de homepage, categorias, serviços e perfis.
4. Verifique os logs das Functions para confirmar as chamadas ao Apps Script. Os logs não devem registrar segredos, payloads, cookies, tokens, códigos ou dados pessoais.
5. Com dados inteiramente fictícios, valide cadastro demonstrativo, login, sessão, atualização de perfil, operações de serviço e logout.
6. Teste upload e entrega de imagens.

**Não utilize dados pessoais reais.** Como Preview e Production compartilham a base, os testes realizados em um ambiente afetam o outro. Evite executar fluxos destrutivos ou cadastrar muitos registros de teste.

## 7. Abas operacionais

O backend utiliza as seguintes abas:

| Aba | Responsabilidade |
|---|---|
| `USUARIOS` | Contas, papéis e estados |
| `PROFISSIONAIS` | Dados do perfil |
| `SESSOES` | Sessões autenticadas |
| `CODIGOS_VERIFICACAO` | Códigos demonstrativos de confirmação e alteração |
| `CATEGORIAS` | Categorias de serviços |
| `CIDADES` | Municípios |
| `SERVICOS` | Serviços |
| `SERVICO_CIDADES` | Relação entre serviços e municípios |
| `IMAGENS` | Metadados e relações de imagens |
| `AUDITORIA` | Eventos relevantes |

A modelagem prevê entidades adicionais que ainda não têm fluxos operacionais completos. A existência de uma aba planejada não significa que a funcionalidade administrativa correspondente esteja implementada.

## 8. Limites e responsabilidade

- O AgiPerto/Conecta Local é um **projeto desenvolvido para fins acadêmicos**.
- Utilize somente dados fictícios; não insira senhas pessoais, documentos, telefones privados ou dados reais de clientes.
- Google Sheets e Apps Script têm cotas e limites de execução; não há comprovação de capacidade para alto volume ou escala comercial.
- HMAC, CSRF, sessões e validações não equivalem a auditoria independente ou certificação de segurança.
- Não existem pagamentos, agenda, contratação interna, chat, envio real de e-mail, recuperação de senha por e-mail, painel administrativo funcional, denúncias/moderação ou avaliações de clientes.
- A POC-04 permanece isolada e desabilitada; ela não integra a autenticação principal.
- O uso de Production no Vercel neste projeto não representa lançamento comercial. Não utilizar o ambiente com dados reais ou para operação pública sem novo levantamento de requisitos, revisão de privacidade, auditoria de segurança e arquitetura de persistência apropriada.
