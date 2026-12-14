# Conectar o protótipo AgiPerto ao Google Sheets

> **Finalidade:** integração da demonstração acadêmica com dados fictícios.
> **Frontend:** React/Vite hospedado na Vercel.
> **Backend de negócio:** Google Apps Script.
> **Persistência:** Google Sheets e Google Drive.
> **Ambientes:** Preview (dev) e Production (main), com credenciais e Apps Script separados.

Este guia descreve a configuração dos dois ambientes. O backend de Production permanece **desabilitado por padrão**. A main só passa a acessar o Apps Script quando a Vercel recebe as variáveis Production corretas e CONECTA_LOCAL_PRODUCTION_ENABLED=true.

## 1. O que a integração permite

Quando configurado, o protótipo pode:

- Ler catálogo público, categorias, serviços, perfis e municípios.
- Cadastrar e autenticar contas demonstrativas.
- Criar, editar, publicar, pausar e remover logicamente os próprios serviços.
- Atualizar perfis e fotos de perfil.
- Fazer upload, gerenciamento e entrega controlada de imagens.
- Registrar eventos relevantes na aba AUDITORIA.
- Resolver municípios e consultar CEP.

A confirmação e a alteração demonstrativa de e-mail exibem códigos na própria interface. **Não existe envio real de e-mail.** Utilize somente dados sintéticos.

## 2. Escolha da planilha

O backend utiliza a propriedade de script CONECTA_LOCAL_SPREADSHEET_ID, que identifica a planilha.

É possível apontar Preview e Production para a mesma planilha, mas isso significa que **os dois ambientes compartilham os mesmos registros**: usuários, profissionais, serviços, sessões, códigos, imagens e auditoria. Uma conta criada em um ambiente pode existir no outro; ações de edição também afetam a mesma base.

Para manter os ambientes isolados, faça uma cópia da planilha com a estrutura necessária e use IDs diferentes. Para conectar a main à planilha existente, use o mesmo ID que já foi configurado no backend do Preview.

A planilha não deve ser publicada como arquivo público. O acesso aos dados é feito pelo proprietário autorizado do Apps Script.

## 3. Criar um Apps Script exclusivo para Production

**Não reutilize o mesmo projeto Apps Script do Preview.** As propriedades do script pertencem ao projeto Apps Script, não à implantação individual. Um projeto separado permite usar uma chave HMAC diferente em Production sem compartilhar essa credencial com o Preview.

1. Acesse [Google Apps Script](https://script.google.com/).
2. Crie um projeto novo, por exemplo AgiPerto — Production.
3. No repositório, abra apps-script/conecta-local/Code.gs na branch main.
4. Copie o arquivo completo e substitua o conteúdo de Code.gs no novo projeto.
5. Salve o projeto.

Não utilize os projetos das POCs-01, POC-02 ou POC-04 como backend de negócio.

## 4. Configurar as propriedades do Apps Script Production

No Apps Script, abra **Configurações do projeto → Propriedades do script** e configure:

| Propriedade | Valor |
|---|---|
| CONECTA_LOCAL_SPREADSHEET_ID | ID da planilha que será usada por Production |
| CONECTA_LOCAL_HMAC_SECRET | Nova chave aleatória exclusiva de Production, com 64 caracteres hexadecimais |
| CONECTA_LOCAL_DRIVE_FOLDER_ID | ID de uma pasta privada do Google Drive para imagens |

A propriedade CONECTA_LOCAL_DRIVE_FOLDER_ID é necessária para os fluxos de upload de imagens. A pasta deve permanecer privada; não conceda acesso público aos arquivos ou à pasta.

### Gerar a chave sem compartilhá-la no chat

No PowerShell do Windows, com Node.js instalado:

~~~powershell
$secret = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
$secret
~~~

Copie o resultado diretamente para as propriedades do Apps Script e para a variável sensível da Vercel. **Não envie a chave pelo chat, não a coloque no GitHub e não reutilize a chave do Preview ou de qualquer POC.**

## 5. Implantar o Web App de Production

No novo projeto Apps Script:

1. Selecione **Implantar → Nova implantação**.
2. Tipo: **Aplicativo da Web**.
3. Executar como: **Eu** — a conta proprietária/autorizada da planilha e da pasta de imagens.
4. Quem pode acessar: **Qualquer pessoa**.
5. Implante e conclua a autorização solicitada pelo Google.
6. Copie a URL do Web App que termina em /exec.

O acesso anônimo é necessário porque a chamada é feita entre servidores pela Vercel, e não diretamente pelo navegador. O Apps Script valida HMAC-SHA-256, timestamp, nonce de uso único e uma lista fechada de ações. Isso reduz a superfície de exposição, mas não transforma o protótipo em um serviço certificado para produção.

Quando publicar uma nova versão do Code.gs, atualize a implantação Production para apontar para a nova versão. Mantenha o endpoint do Preview separado.

## 6. Configurar as variáveis da Vercel

No projeto Vercel home-service, abra **Settings → Environment Variables** e crie as seguintes variáveis com alvo **Production**. Não limite essas variáveis a uma branch Preview.

| Variável | Valor | Tipo recomendado |
|---|---|---|
| CONECTA_LOCAL_APPS_SCRIPT_URL | URL do novo Web App Production terminada em /exec | Sensitive |
| CONECTA_LOCAL_HMAC_SECRET | A mesma chave exclusiva criada na etapa 4 | Sensitive |
| CONECTA_LOCAL_ALLOWED_ORIGIN | https://agiperto.vercel.app | Plain |
| CONECTA_LOCAL_PRODUCTION_ENABLED | true | Plain |

A origem permitida deve ser somente protocolo e domínio, sem caminho ou barra final. O domínio agiperto.vercel.app está associado ao projeto Vercel.

**Não altere os escopos Preview já existentes.** A chave HMAC e a URL do Apps Script Production devem permanecer restritas ao ambiente Production.

O código verifica a ativação de forma fechada:

- preview: permanece habilitado para o fluxo acadêmico existente.
- production: só é habilitado quando CONECTA_LOCAL_PRODUCTION_ENABLED é exatamente true.
- Outros ambientes: continuam bloqueados.

Sem a variável de ativação, a main devolve APP_DEMO_DISABLED. Com a ativação, a aplicação ainda exige origem, URL e chave HMAC válidas.

## 7. Redeploy e validação

Depois de salvar as quatro variáveis Production:

1. Abra **Deployments** no projeto Vercel.
2. Faça um redeploy do deployment da branch main, usando o commit que contém a proteção de ativação.
3. Acesse https://agiperto.vercel.app/.
4. Verifique se homepage, categorias, serviços e perfis carregam dados esperados da planilha.
5. Consulte os logs das Functions para confirmar chamadas ao Apps Script sem registrar segredos, payloads, cookies, tokens, códigos ou dados pessoais.
6. Com dados inteiramente fictícios, teste cadastro, confirmação demonstrativa, login, sessão, atualização de perfil, criação/edição de serviço e logout.
7. Teste upload e entrega de imagens apenas depois de confirmar a propriedade da pasta privada do Drive.

**Não execute cadastro de teste com dados pessoais.** Um cadastro feito em Production grava na planilha configurada. Se Preview e Production apontarem para o mesmo ID, os registros serão compartilhados entre os ambientes.

## 8. Abas operacionais

O backend usa as seguintes abas:

| Aba | Responsabilidade |
|---|---|
| USUARIOS | Contas, papéis e estados |
| PROFISSIONAIS | Dados do perfil |
| SESSOES | Sessões autenticadas |
| CODIGOS_VERIFICACAO | Códigos demonstrativos de confirmação e alteração |
| CATEGORIAS | Categorias de serviços |
| CIDADES | Municípios |
| SERVICOS | Serviços |
| SERVICO_CIDADES | Relação entre serviços e municípios |
| IMAGENS | Metadados e relações de imagens |
| AUDITORIA | Eventos relevantes |

A modelagem prevê entidades adicionais que ainda não têm fluxos operacionais completos. A existência de uma aba planejada não significa que a funcionalidade administrativa correspondente esteja implementada.

## 9. Limites e responsabilidade

- O AgiPerto/Conecta Local é um **projeto desenvolvido para fins acadêmicos**.
- Utilize somente dados fictícios e não insira senhas pessoais, documentos, telefones privados ou dados reais de clientes.
- Google Sheets e Apps Script têm cotas e limites de execução; não há comprovação de capacidade para alto volume ou escala comercial.
- O uso de Argon2id, HMAC, CSRF, sessões e validações não equivale a auditoria independente ou certificação de segurança.
- Não existem pagamentos, agenda, contratação interna, chat, envio real de e-mail, recuperação de senha por e-mail, painel administrativo funcional, denúncias/moderação ou avaliações de clientes.
- A POC-04 permanece isolada e desabilitada; ela não integra a autenticação principal.
- Não habilite Production para dados reais ou uso comercial sem novo levantamento de requisitos, revisão de privacidade, auditoria de segurança e arquitetura de persistência apropriada.
