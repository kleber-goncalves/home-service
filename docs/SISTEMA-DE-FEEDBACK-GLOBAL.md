# Sistema global de feedback

## Objetivo

Centralizar as notificações da aplicação para que operações concluídas, falhas e avisos importantes tenham o mesmo padrão visual e comportamental, independentemente da página ou componente que executou a ação.

## Arquitetura

- `src/contexts/toast-context.jsx`: contexto compartilhado.
- `src/contexts/toast-provider.jsx`: estado das notificações, temporizadores, viewport e ícones.
- `src/hooks/use-toast.js`: hook `useToast()` para os componentes.
- `src/index.css`: apresentação, animação de entrada, barra de duração e adaptação responsiva.
- `src/main.jsx`: montagem do `ToastProvider` acima das rotas e dos demais provedores.

## API

O hook disponibiliza:

- `toast.success(título, descrição?)`: ação confirmada.
- `toast.error(título, descrição?)`: falha de operação.
- `toast.warning(título, descrição?)`: validação, limite ou atenção necessária.
- `toast.info(título, descrição?)`: informação ou cancelamento.
- `toast.loading(título, descrição?)`: estado de processamento persistente.
- `toast.dismiss(id)`: fecha uma notificação pelo identificador retornado.

As notificações são fechadas automaticamente conforme o tipo, podem ser fechadas manualmente e o viewport mantém no máximo quatro itens visíveis. Erros usam anúncio acessível assertivo; os demais tipos usam anúncio educado. A animação respeita `prefers-reduced-motion`.

## Fluxos integrados

- Cadastro, confirmação de conta, login, encerramento de sessão e alteração de e-mail.
- Atualização dos dados do perfil e recarga da lista de serviços.
- Criação, edição e remoção lógica de serviços.
- Pausa e republicação de serviços, com sucesso exibido somente após a confirmação do estado atualizado.
- Upload e remoção da foto de perfil.
- Inclusão, edição, substituição e remoção de imagens dos serviços.
- Validação de formato/tamanho de imagens, limite de imagens, cancelamento e envio parcial.
- Carregamento e salvamento das configurações do perfil público.

## Regras para novas implementações

1. Exibir sucesso somente depois que a operação estiver confirmada pelo serviço responsável.
2. Usar `error` para falhas de operações, `warning` para validação/limites e `info` para avisos neutros ou cancelamentos.
3. Em operações com progresso real, manter a barra ou o indicador de progresso junto ao controle. Não duplicar um indicador detalhado com outro carregamento global sem necessidade.
4. Preferir mensagens com título objetivo e descrição curta, indicando o resultado e, quando relevante, o próximo passo.
5. Manter validações específicas próximas aos campos quando isso ajudar a pessoa a corrigir o dado. O toast complementa o feedback de ação, não substitui toda orientação contextual.
6. Nunca tratar timeout como confirmação de falha definitiva quando o resultado da mutação for ambíguo; orientar a conferir o estado antes de repetir uma operação que possa duplicar dados.
