# Hospedagens e transportes — critérios de aceite

<!-- criteria-area: hospedagens-transportes -->
<!-- criteria-scope: src/App.jsx, src/components/Field.jsx, src/components/FormModal.jsx, src/components/FlagIcon.jsx, src/components/DirectionsDetails.jsx, src/components/MovementMap.jsx, src/components/RoutePointInput.jsx, src/pages/Stays.jsx, src/pages/Transport.jsx, src/pages/Itinerary.jsx, src/pages/Places.jsx, src/lib/stayDates.js, src/lib/movements.js, src/lib/routeService.js, src/data/countries.js, src/data/locationData.js, src/data/placeAliases.js -->

## Critérios

### Hospedagens e transportes

Hospedagens são registros manuais com cidade, endereço, datas, diárias, valor, moeda, status, link e notas. O app compara a cidade e o período com a etapa do cronograma e oferece ação explícita para usar as datas daquela etapa; diferenças de caixa ou espaços periféricos não impedem a associação, inclusive para registros já salvos, e uma mudança de cronograma não altera a estadia sozinha. Transportes entre destinos preservam os registros existentes; deslocamentos locais ficam em uma coleção central do estado JSON da viagem e são reutilizados pelo transporte e pelo roteiro. Cidade/data sugerem hospedagens e transportes cadastrados, com origem/destino editáveis, alternativas preferenciais, pontos de embarque/desembarque e custos manuais. O Google Maps recebe somente locais informados; não há geocodificação, busca de horários/tarifas ou cálculo automático de rota.

- **AC-HOSPEDAGEM-01 — Cadastro e datas:** exibir estadias cadastradas e apontar que a mudança de cronograma não as atualiza automaticamente; eventual ajuste exige ação explícita. **Automatizado:** `src/App.test.jsx` verifica cadastro e aviso.
- **AC-HOSPEDAGEM-02 — País da estadia:** cartões e resumo exibem a bandeira acessível do país informado quando suportado ou, sem país informado, do destino com cidade inequívoca; os códigos `gb` e `uk` exibem a mesma bandeira vetorial do Reino Unido, sem depender de fonte de emoji. País desconhecido, não suportado ou ambíguo recebe ícone neutro, sem bandeira inventada. Destinos sem hospedagem exibem sua bandeira quando suportada. **Automatizado:** `src/pages/Stays.test.jsx` e `src/App.test.jsx`.
- **AC-HOSPEDAGEM-04 — Seleção europeia de país e cidade:** novos cadastros oferecem países da Europa em lista dependente de cidades, com uma bandeira própria para cada país disponível; a origem pública é cacheada e fallback local evita indisponibilidade sem bloquear o formulário. Países e cidades antigas fora do catálogo continuam exibidos e editáveis. **Automatizado:** `src/App.test.jsx`.
- **AC-HOSPEDAGEM-03 — Comparação da cidade:** nomes que diferem apenas por maiúsculas/minúsculas ou espaços Unicode no início/fim correspondem à mesma cidade nos registros existentes e novos; cidades diferentes e conflitos reais de datas continuam sinalizados. **Automatizado:** `src/App.test.jsx`.
- **AC-HOSPEDAGEM-05 — Deslocamento da hospedagem:** editar cada alternativa de Como chegar no formulário compartilhado, atualizando o registro existente e mantendo as quebras de linha das instruções. **Automatizado:** `src/App.test.jsx`.
- **AC-TRANSPORTE-01 — Trechos manuais:** exibir trechos cadastrados e deixar claro que mapa/cálculo automático não está configurado. **Automatizado:** `src/App.test.jsx`.
- **AC-TRANSPORTE-02 — Origem sugerida:** ao preencher cidade e data de uma atividade, sugerir a hospedagem correspondente e permitir substituir o local de origem. **Automatizado:** `src/App.test.jsx`.
- **AC-TRANSPORTE-03 — Deslocamento centralizado:** manter alternativas locais em um único registro compartilhado entre Transportes e roteiro diário; ordenar as atividades e exibir os dados conhecidos de cada trecho. **Automatizado:** `src/App.test.jsx`; `src/lib/movements.test.js`.
- **AC-TRANSPORTE-04 — Alternativas e custo:** selecionar uma alternativa preferencial por trajeto, calcular total por viajante apenas com valores informados e vincular despesas ao orçamento sem contar rotas alternativas ou despesas vinculadas novamente. **Automatizado:** `src/lib/movements.test.js`.
- **AC-TRANSPORTE-05 — Chegada e saída:** sugerir trechos entre o ponto de desembarque/embarque de um transporte cadastrado e a hospedagem correspondente, sem inferir modalidade a partir do nome da estação. **Automatizado:** `src/App.test.jsx`; `src/lib/movements.test.js`.
- **AC-TRANSPORTE-06 — Rotas externas:** abrir uma busca/rota no Google Maps com os locais fornecidos; o link não fornece estimativas ao aplicativo. **Automatizado:** `src/lib/movements.test.js`.
- **AC-TRANSPORTE-07 — Mapa de caminhada:** escolher origem, destino e paradas no formulário, guardar as coordenadas confirmadas e calcular automaticamente o percurso ordenado ao abrir o mapa; a busca reconhece aliases exatos com ou sem a cidade selecionada, sem diferenciar caixa ou acentos, preserva a consulta original e não remove palavras. Para a Torre Eiffel usa o nome local na consulta ao provedor, sem inventar resultados. As buscas filtram pelos países das etapas e pelo país selecionado, permitindo trajetos transfronteiriços, e rejeitam resultados fora desses países ou sem país identificável. O serviço usa o foco de cidade apenas quando obtém coordenadas de uma localidade correspondente no país selecionado. O formulário oferece seletores de localização e campos pertinentes à modalidade sem apagar dados ocultos. Registros antigos podem ser editados, erros são informados e não há traçado fictício. **Automatizado:** `src/App.test.jsx`; `src/components/FormModal.test.jsx`; `src/components/MovementMap.test.jsx`; `src/components/RoutePointInput.test.jsx`; `src/lib/routeService.test.js`.
- **AC-TRANSPORTE-08 — Identificação das ações:** os botões de ícones dos cartões de transporte apresentam a função ao passar o mouse ou receber foco pelo teclado e mantêm nomes acessíveis. **Automatizado:** `src/App.test.jsx`.

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-HOSPEDAGEM-01, AC-TRANSPORTE-01 | `src/App.test.jsx` |
| AC-HOSPEDAGEM-01 | `src/lib/dashboard.test.js` |
| AC-HOSPEDAGEM-02 | `src/pages/Stays.test.jsx`; `src/App.test.jsx` |
| AC-HOSPEDAGEM-04 | `src/App.test.jsx`; `src/data/locationData.js` |
| AC-HOSPEDAGEM-03 | `src/App.test.jsx` |
| AC-HOSPEDAGEM-05 | `src/App.test.jsx` |
| AC-TRANSPORTE-02, AC-TRANSPORTE-03, AC-TRANSPORTE-05 | `src/App.test.jsx` |
| AC-TRANSPORTE-03, AC-TRANSPORTE-04, AC-TRANSPORTE-05, AC-TRANSPORTE-06 | `src/lib/movements.test.js` |
| AC-TRANSPORTE-07 | `src/App.test.jsx`; `src/components/FormModal.test.jsx`; `src/components/MovementMap.test.jsx`; `src/components/RoutePointInput.test.jsx`; `src/lib/routeService.test.js` |
| AC-TRANSPORTE-08 | `src/App.test.jsx` |
