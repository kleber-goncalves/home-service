# Solicitação de orçamento pelo WhatsApp

> **Status:** implementação na branch \`feat/service-quote-whatsapp\`; ainda não integrada à \`dev\`.

## 1. Objetivo

Reduzir o atrito no primeiro contato entre visitante e profissional, reunindo contexto básico antes de abrir o WhatsApp. O Conecta Local prepara uma mensagem contextualizada; a negociação e o envio permanecem entre as pessoas no WhatsApp.

## 2. Decisão de produto

Foi aprovada a opção A: preparar a mensagem e encaminhar pelo WhatsApp, sem registrar a solicitação na plataforma.

O Conecta Local não manterá histórico de solicitações, caixa de entrada, notificações, status de orçamento, agenda, pagamentos ou acompanhamento de negociação. Não será criada aba no Google Sheets nem nova operação no Apps Script ou Gateway.

## 3. Pontos de entrada

- Na página pública de detalhes \`/servicos/:serviceId\`, o CTA será **Solicitar orçamento** e abrirá o formulário contextualizado.
- O perfil público do profissional continuará com o contato geral pelo WhatsApp. Para pedir orçamento de um serviço específico, o visitante acessará os detalhes daquele serviço.
- Os cartões do catálogo permanecerão focados em descoberta e navegação, sem formulário ou coleta de dados.

## 4. Dados da solicitação

Dados derivados automaticamente do serviço: título, profissional, preço público quando exibido, número de WhatsApp, URL canônica do detalhe e municípios associados ao serviço.

Dados informados pelo visitante:

| Campo | Regra |
|---|---|
| Cidade de atendimento | Obrigatória; única cidade é pré-selecionada; havendo várias, o visitante escolhe uma das cidades associadas ao serviço |
| Bairro/região | Opcional; máximo de 80 caracteres; não solicitar endereço completo |
| Prazo desejado | Opcional; o quanto antes, próximos dias, próximas semanas ou sem preferência |
| Descrição da necessidade | Obrigatória; entre 10 e 600 caracteres |

O formulário não solicita nome, telefone, e-mail, CPF, endereço residencial completo ou valor de orçamento disponível. Não oferece upload de fotografias; o visitante poderá anexá-las diretamente no WhatsApp depois de abrir a conversa.

## 5. Comportamento

1. O visitante abre os detalhes de um serviço real elegível e aciona **Solicitar orçamento**.
2. O modal apresenta o serviço e permite preencher os dados complementares.
3. O frontend valida cidade e descrição e prepara uma mensagem com serviço, profissional, preço anunciado (quando disponível), cidade, bairro/região (quando informado), prazo (quando informado), descrição e link do serviço.
4. Uma etapa de revisão apresenta a mensagem em campo editável.
5. **Continuar no WhatsApp** abre \`https://wa.me/<número>?text=<mensagem-codificada>\` em nova aba.
6. A mensagem não é enviada automaticamente. O visitante ainda precisa conferi-la e tocar em enviar no WhatsApp.

Serviços demonstrativos não podem iniciar solicitação. O botão também não é disponibilizado quando não existe WhatsApp brasileiro válido ou município de atendimento associado.

## 6. Privacidade e arquitetura

- Dados complementares ficam apenas no estado temporário do componente React.
- Não usar \`localStorage\`, \`sessionStorage\`, cookies, analytics ou endpoint para persistir a solicitação.
- Não enviar conteúdo do formulário ao Gateway, Apps Script, Sheets ou Drive.
- A URL de serviço é construída a partir da origem atual e do ID do serviço, sem incluir parâmetros de pesquisa ou dados do formulário.
- O link usa codificação de URL; o WhatsApp só é aberto por ação explícita do visitante.

## 7. Critérios de aceite

- A cidade única é selecionada automaticamente; múltiplas cidades exigem escolha.
- Cidade ausente, bairro acima do limite e descrição abaixo/acima dos limites não geram mensagem.
- O texto é revisável/editável antes da saída para o WhatsApp.
- A mensagem inclui link para o anúncio específico e dados opcionais somente quando preenchidos.
- Número inválido, serviço fictício ou localidade ausente não habilitam o fluxo.
- O WhatsApp abre com texto preenchido, mas o envio depende da confirmação do visitante.
- Fechar, cancelar ou voltar não grava dados no backend.
- O fluxo funciona em desktop e dispositivos móveis e mantém acessibilidade por teclado e rótulos.

## 8. Testes

Os testes unitários do helper cobrem normalização de telefone, seleção de cidades, limites dos campos, mensagem, campos opcionais, URL codificada e rejeição de dados ausentes. A validação automatizada da interface verifica a etapa de revisão editável, o encaminhamento por link e a ausência de persistência/chamadas de API.

A validação manual final deve ocorrer no Preview integrado da branch \`dev\`, após merge e sem alterar a \`main\`.
