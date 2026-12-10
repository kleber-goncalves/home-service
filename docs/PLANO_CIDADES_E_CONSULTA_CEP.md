# Plano técnico — Catálogo de municípios e consulta por CEP

**Status:** implementação parcial em `dev`: rotina de sincronização IBGE e testes sintéticos foram adicionados ao repositório. A rotina ainda não foi sincronizada no projeto Apps Script real nem executada na planilha. Busca remota, migração dos consumidores e consulta ViaCEP permanecem pendentes.  
**Data da análise:** 10/12/2026.  
**Branch de referência:** `dev`.  
**Escopo:** demonstração acadêmica do AgiPerto / Conecta Local.  
**Production (`main`):** fora do escopo.

## Registro de execução — 10/12/2026

### Primeira etapa técnica — código de sincronização IBGE

**Status: código implementado em \`dev\`; importação real deliberadamente pendente.**

- \`adminSyncCitiesFromIbge()\` é uma função de manutenção executável manualmente pelo editor Apps Script. Ela não está em \`APP_ALLOWED_ACTIONS\`, não é despachada por \`doPost\` e não pode ser chamada pelo navegador.
- A função consulta \`https://servicodados.ibge.gov.br/api/v1/localidades/municipios\`, valida HTTP/JSON e exige pelo menos 5.000 municípios para evitar sincronizar uma resposta vazia ou claramente incompleta.
- O normalizador aceita as estruturas geográficas municipal/intermediária do IBGE e valida código de sete dígitos, nome e uma das 27 UFs.
- A reconciliação procura primeiro pelo código IBGE e usa nome normalizado + UF para associar registros legados sem código. Divergências, duplicidades e ambiguidades cancelam a execução antes da escrita.
- Registros existentes preservam \`id_cidade\`, \`status\` e \`criado_em\`; somente nome, UF, código IBGE e \`atualizado_em\` podem ser atualizados quando necessário. Municípios novos recebem UUID e status \`active\`. Registros locais que não forem encontrados na fonte são preservados, não apagados.
- A chamada HTTP acontece antes do \`LockService\`; a reconciliação é preparada por completo e gravada em uma única operação \`setValues()\` sob lock.
- O seed de Capelinha passou a incluir \`codigo_ibge = 3112307\`, mantendo o UUID criado pelo seed quando a planilha ainda estiver vazia.
- Testes sintéticos cobrem normalização, estrutura da UF, preservação de UUID/status/data, idempotência, conflito entre código e nome/UF, carga de 5.001 municípios, preservação de vínculos em \`SERVICO_CIDADES\`, rejeição de fonte incompleta e falhas HTTP/rede/JSON. Também confirmam que não existe ação HTTP pública para disparar a sincronização.

**Importante — não executar a importação real ainda.** O \`public.catalog\` atual retorna todas as cidades ativas e o gateway Vercel limita a resposta a 32 KiB. Importar milhares de municípios antes de migrar os consumidores para a busca remota pode fazer o catálogo ultrapassar esse limite e interromper fluxos atuais. Por isso, o código de sincronização foi preparado e testado com dados sintéticos, mas a carga real só deverá ser executada depois que \`public.cities.search\` estiver implementada e os consumidores de \`catalog.cities\` tiverem sido migrados.

## 1. Objetivo

Ampliar o catálogo de cidades sem permitir que a interface grave nomes de municípios arbitrários e oferecer duas formas simples de encontrar uma localidade:

1. pesquisa por nome do município ou UF;
2. preenchimento de CEP para identificar automaticamente o município.

O código IBGE será a identidade externa canônica do município. O UUID atual de `CIDADES.id_cidade` continuará sendo a chave interna usada por perfis, serviços e relacionamentos.

## 2. Diagnóstico confirmado na branch `dev`

- A aba `CIDADES` possui sete colunas: `id_cidade`, `nome`, `uf`, `codigo_ibge`, `status`, `criado_em` e `atualizado_em`.
- `appEnsureSeedData_()` cria Capelinha/MG somente quando a aba está vazia; o código IBGE desse seed está vazio.
- `public.catalog` retorna categorias e todas as cidades ativas.
- O gateway Vercel tem limite de resposta de 32 KiB. Retornar milhares de municípios dentro de `public.catalog` não é uma solução segura para escalar o catálogo.
- O cadastro e o perfil exigem um UUID existente em `CIDADES`; o backend rejeita IDs inexistentes ou cidades inativas com `CITY_INVALID`.
- `SERVICO_CIDADES` já permite vários municípios por serviço. O modelo de dados já prevê unicidade por código IBGE.
- Não há uma interface administrativa funcional para cadastrar ou manter cidades.

## 3. Decisões técnicas propostas

### 3.1 Fonte oficial do catálogo

Usar a API de Localidades do IBGE como fonte canônica de municípios e UFs:

- Endpoint de municípios: `https://servicodados.ibge.gov.br/api/v1/localidades/municipios`
- Documentação: [API de Localidades do IBGE](https://servicodados.ibge.gov.br/api/docs/localidades)
- O código de município retornado pelo IBGE tem sete dígitos.

A carga inicial será executada por uma função de manutenção no Apps Script, acionada manualmente pelo responsável da planilha. Ela não será publicada como ação acessível pelo navegador.

**Regras de sincronização:**

- Inserir municípios ausentes em `CIDADES` com UUID gerado pelo Apps Script e código IBGE oficial.
- Para municípios já existentes, preservar `id_cidade`, `status` e `criado_em`; preencher ou corrigir nome, UF e código IBGE a partir da fonte oficial.
- Associar Capelinha/MG ao código IBGE `3112307`, preservando o UUID existente.
- Antes de gravar, validar sete dígitos, unicidade do código IBGE e unicidade de nome normalizado + UF.
- Não excluir linhas nem substituir UUIDs usados por `PROFISSIONAIS` e `SERVICO_CIDADES`.
- Fazer leitura e gravação em lote com `setValues()`, evitando milhares de chamadas individuais a `appendRow()`.
- Usar `LockService` somente no trecho crítico de reconciliação e gravação; não manter lock durante a chamada HTTP ao IBGE.
- Preservar o status das cidades já existentes. Novos municípios entram como `active`; esse estado significa que podem ser selecionados, não que já existam profissionais atendendo neles.

A sincronização deve ser idempotente: executar novamente não pode duplicar municípios nem trocar os identificadores internos.

### 3.2 Busca de municípios sem carregar a lista inteira

Criar a ação pública `public.cities.search`, encaminhada pelo gateway atual e processada pelo Apps Script.

**Entrada:**

```json
{
  "query": "cape",
  "ibgeCode": "",
  "limit": 10
}
```

- Deve receber `query` ou `ibgeCode`.
- `query`: pesquisa por nome/UF, com pelo menos dois caracteres após normalização.
- `ibgeCode`: consulta exata com sete dígitos; será usada no fluxo de CEP.
- `limit`: opcional, padrão 10 e máximo 20.
- Remover espaços externos, normalizar acentos e caixa apenas para comparação; preservar a grafia oficial para exibição.
- Retornar somente municípios ativos.

**Saída:**

```json
{
  "cities": [
    {
      "id": "uuid-interno",
      "name": "Capelinha",
      "state": "MG",
      "ibgeCode": "3112307"
    }
  ]
}
```

A resposta terá no máximo 20 resultados, mantendo-se muito abaixo do limite de 32 KiB do gateway. A busca poderá usar cache curto por consulta no Apps Script. Não retornar endereço, logradouro, bairro ou CEP.

### 3.3 Consulta por CEP com ViaCEP

Usar o [ViaCEP](https://viacep.com.br/) como serviço de resolução de CEP. A consulta ocorrerá somente após o usuário informar oito dígitos e acionar a pesquisa ou sair do campo; não deve haver uma requisição por tecla.

Exemplo de endpoint:

```text
https://viacep.com.br/ws/39680000/json/
```

O frontend extrairá apenas os campos necessários para identificar o município: `ibge`, `localidade` e `uf`. Em seguida, chamará `public.cities.search` com o código IBGE para obter o UUID interno e confirmar que a localidade está ativa no catálogo.

**Contrato esperado no frontend:**

```js
resolveCityByCep("39680-000");
// {
//   id: "uuid-interno",
//   name: "Capelinha",
//   state: "MG",
//   ibgeCode: "3112307"
// }
```

**Validações e falhas:**

- Aceitar CEP com ou sem hífen, mas enviar somente oito dígitos ao ViaCEP.
- Rejeitar formatos diferentes de oito dígitos antes de consultar a rede.
- Tratar HTTP 400, erro de rede, timeout, JSON inválido e `erro: true`.
- Exigir código IBGE com sete dígitos quando ele estiver presente. Se estiver ausente, permitir fallback apenas por nome normalizado + UF quando a correspondência no catálogo for única.
- Se o município não estiver no catálogo ou estiver inativo, informar isso claramente; não criar cidade a partir de texto recebido do navegador.
- Não armazenar o CEP nem o endereço retornado. O sistema persistirá somente o UUID do município selecionado.
- Não fazer validação em massa nem varrer faixas de CEP. O ViaCEP alerta que uso massivo para validação de bases pode bloquear o acesso.

A inclusão de municípios continuará centralizada na sincronização oficial do IBGE; a consulta por CEP apenas encontra e seleciona uma cidade que já esteja no catálogo.

### 3.4 Experiência de seleção

Criar um componente reutilizável de pesquisa de município, com seleção única ou múltipla conforme o contexto:

- **Cadastro profissional:** cidade principal, com opção de localizar pelo CEP.
- **Edição do perfil:** mesma experiência e mesmo comportamento do cadastro.
- **Cadastro/edição de serviço:** pesquisa de municípios e seleção múltipla; o CEP poderá localizar uma cidade para adicioná-la à lista de atendimento.
- **Homepage:** pesquisa de município com sugestões limitadas.
- **Catálogo de serviços:** filtro por município usando os mesmos resultados oficiais.

O componente deverá:

- consultar a ação pública após debounce de aproximadamente 300 ms e com ao menos dois caracteres;
- limitar a lista exibida a 10–20 resultados;
- manter as cidades já selecionadas durante novas pesquisas;
- suportar teclado (setas, Enter e Escape), foco visível, rótulos e estados acessíveis;
- descartar respostas antigas quando o usuário continuar digitando;
- apresentar estados de carregamento, nenhum resultado e falha de rede;
- não renderizar milhares de `option` ou checkboxes simultaneamente.

O fluxo de CEP será oferecido nos campos de cidade do profissional e da cobertura de serviços, não nos filtros públicos de busca.

### 3.5 Compatibilidade com o catálogo atual

- `public.catalog` deixará de carregar a lista completa de cidades; deverá continuar retornando categorias. Durante a transição, pode manter `cities: []` para evitar falhas em consumidores ainda não migrados.
- Os componentes que hoje dependem de `catalog.cities` passarão a usar a busca de municípios.
- O catálogo público de serviços continuará recebendo e exibindo as cidades associadas a cada serviço por `SERVICO_CIDADES`.
- A pesquisa pública por cidade continuará comparando município e UF normalizados, mas deverá trabalhar com o município selecionado/identificado, sem exigir que milhares de opções estejam no HTML.
- Os UUIDs e relacionamentos existentes permanecem inalterados.

## 4. Arquivos previstos

| Arquivo | Alteração planejada |
|---|---|
| `apps-script/conecta-local/Code.gs` | Função manual de sincronização IBGE; busca de cidades; validação e cache; inclusão das ações permitidas e despacho. |
| `server/app-gateway.js` | Liberar `public.cities.search`, validar estritamente os campos e encaminhar somente `query`, `ibgeCode` e `limit`. |
| `src/services/city-api.js` | Cliente de busca de municípios e resolução de CEP via ViaCEP. |
| `src/components/public/city-picker.jsx` | Componente acessível para seleção única/múltipla, sugestões e CEP. |
| `src/pages/AuthDemoPage.jsx` | Cadastro e estado de cidade principal do perfil. |
| `src/pages/ProfessionalDashboardPage.jsx` | Edição da cidade principal no perfil. |
| `src/components/professional/services/professional-service-form-dialog.jsx` | Pesquisa e seleção múltipla de municípios atendidos. |
| `src/components/home/hero-search.jsx` | Busca pública com sugestões limitadas. |
| `src/pages/ServicesPage.jsx` | Filtro de município por pesquisa remota. |
| `src/services/public-catalog-store.js` | Parar de depender de uma lista completa de cidades em `public.catalog`. |
| `src/lib/public-catalog.js` | Ajustar normalização/filtro de cidade, se necessário. |
| `tests/authorization/apps-script.test.js` | Testes das novas ações, reconciliação idempotente e validação de cidades. |
| `tests/authorization/gateway.test.js` | Testes de allowlist, payload mínimo e resposta de erro. |
| `tests/cities/city-api.test.js` | Testes de CEP, normalização, timeout, resposta inválida e correspondência IBGE. |
| `tests/cities/city-picker.test.js` | Testes do comportamento de seleção, consulta e estados da interface. |
| `package.json` | Novo script `test:cities` e inclusão na rotina de validação. |
| `README.md`, `docs/AI_CONTEXT.md`, `docs/MODELAGEM_DADOS.md` | Registrar a decisão, o fluxo de sincronização e o estado real da implementação. |

Os arquivos podem ser ajustados após a leitura integral dos componentes e dos respectivos testes na etapa de implementação. Não adicionar biblioteca externa para uma funcionalidade que pode ser resolvida com `fetch` e componentes React já existentes.

## 5. Plano de testes

### Testes unitários

1. CEP com oito dígitos e com hífen é normalizado corretamente.
2. CEP incompleto, alfanumérico ou longo demais não gera requisição.
3. ViaCEP com `erro: true`, HTTP não-OK, timeout ou JSON inválido apresenta falha controlada.
4. Código IBGE é validado como sete dígitos.
5. Busca por município ignora caixa e acentuação sem modificar o nome apresentado.
6. Busca limita resultados a 20 e não retorna cidades inativas.
7. A reconciliação preserva UUID, status e data de criação de cidades existentes.
8. Reexecutar a sincronização IBGE não cria duplicatas.
9. Código IBGE duplicado ou incompatível com município/UF interrompe a gravação e gera erro explícito.
10. A seleção múltipla mantém os itens já marcados ao alterar a consulta.

### Testes de integração

- Gateway encaminha somente os campos permitidos e mantém as ações públicas sob same-origin.
- Apps Script retorna busca vazia para consulta curta/inválida e resultados limitados para consulta válida.
- O CEP de Capelinha resolve para o registro cujo código IBGE é `3112307`.
- Cadastro, atualização de perfil, criação/edição de serviço e pesquisa pública continuam usando UUIDs de `CIDADES`.
- Respostas das ações permanecem abaixo do limite de 32 KiB.
- Falha no ViaCEP não impede que o usuário selecione manualmente um município pela pesquisa.
- Execução da sincronização com dados sintéticos não altera relacionamentos de serviços.

### Validação no Preview conectado

1. Sincronizar o Apps Script com o código aprovado.
2. Executar manualmente a sincronização IBGE na planilha de teste/Preview.
3. Conferir quantidade de linhas, cabeçalhos, códigos de sete dígitos e unicidade.
4. Pesquisar municípios com e sem acento e por UF.
5. Consultar CEP válido, inexistente e inválido.
6. Cadastrar profissional, alterar cidade principal e cadastrar serviço com mais de um município.
7. Pesquisar serviços pela cidade e verificar que serviços sem cobertura naquela localidade não aparecem.
8. Repetir a sincronização e confirmar que nenhum UUID ou vínculo mudou.

## 6. Ordem de implementação

1. **Concluído no repositório:** implementar e testar a rotina manual de sincronização IBGE, sem executar a carga real antes da migração dos consumidores.
2. Implementar \`public.cities.search\` no Apps Script e no gateway, com validação estrita e limite de resultados.
3. Implementar o cliente ViaCEP e o componente reutilizável de municípios.
4. Migrar cadastro, perfil e formulário de serviços.
5. Migrar homepage e filtro do catálogo para pesquisa remota; remover a dependência da lista completa em \`public.catalog\`.
6. Executar a carga real do IBGE somente depois da etapa 5, conferir códigos, UUIDs, estados e relacionamentos na planilha de teste.
7. Atualizar a documentação, executar toda a suíte e revisar o tamanho de todas as respostas do gateway.
8. Sincronizar/publicar o Apps Script e validar a integração no Preview conectado a \`dev\`.

## 7. Dependências operacionais e limites

- O código de `apps-script/conecta-local/Code.gs` no GitHub não atualiza automaticamente o projeto Apps Script já implantado. A sincronização e a nova implantação Web App precisam ser realizadas pelo responsável.
- A carga IBGE deve ser executada manualmente pelo responsável no editor Apps Script, usando uma planilha de teste/Preview.
- A consulta do ViaCEP será pontual, iniciada pelo usuário; não usar para importação em massa.
- O endpoint IBGE é a fonte oficial de identidade dos municípios; o ViaCEP é somente um facilitador de localização por CEP.
- A demonstração continua usando dados fictícios. Não introduzir endereço residencial, coordenadas ou dados pessoais adicionais.
- Não configurar backend em Production, não modificar `main` e não ampliar o escopo dos segredos Vercel.

## 8. Critério de conclusão

A etapa será considerada concluída quando o catálogo oficial estiver sincronizado sem duplicidades, a busca por nome/UF e a consulta por CEP selecionarem o mesmo UUID interno, os fluxos existentes de perfil e serviços continuarem íntegros e todos os testes automatizados e ensaios manuais previstos no Preview forem registrados.

## Referências oficiais

- [IBGE — API de Localidades](https://servicodados.ibge.gov.br/api/docs/localidades)
- [Catálogo de APIs Governamentais — Registro de Referência de Municípios](https://www.gov.br/conecta/catalogo/apis/registro-referencia-municipios/)
- [ViaCEP — Webservice e documentação](https://viacep.com.br/)
