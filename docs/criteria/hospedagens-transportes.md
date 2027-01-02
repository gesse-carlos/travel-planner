# Hospedagens e transportes — critérios de aceite

<!-- criteria-area: hospedagens-transportes -->
<!-- criteria-scope: src/App.jsx, src/components/Field.jsx, src/components/FormModal.jsx, src/components/LocationSearch.jsx, src/components/FlagIcon.jsx, src/components/DirectionsDetails.jsx, src/pages/Stays.jsx, src/pages/Transport.jsx, src/pages/Itinerary.jsx, src/pages/Places.jsx, src/lib/stayDates.js, src/lib/movements.js, src/lib/googleMapsRoute.js, src/features/stay/, src/features/transport/, src/data/countries.js, src/data/locationData.js, src/assets/styles.css -->

## Critérios

### Hospedagens e transportes

Hospedagens são registros manuais com cidade, endereço, datas, diárias, valor, moeda, status, link e notas. O app compara a cidade e o período com a etapa do cronograma e oferece ação explícita para usar as datas daquela etapa; diferenças de caixa ou espaços periféricos não impedem a associação, inclusive para registros já salvos, e uma mudança de cronograma não altera a estadia sozinha. Transportes entre destinos preservam os registros existentes; deslocamentos locais ficam em uma coleção central do estado JSON da viagem e são reutilizados pelo transporte e pelo roteiro. Cidade/data sugerem hospedagens e transportes cadastrados, com origem/destino editáveis, alternativas preferenciais, pontos de embarque/desembarque e custos manuais. O navegador interpreta links completos compatíveis. Para expandir links curtos, `api/maps-link.js` consulta o Google Maps. O preenchimento manual continua disponível. Não há geocodificação, busca de horários ou tarifas nem cálculo automático de rota.

- **AC-HOSPEDAGEM-01 — Cadastro e datas:** exibir estadias cadastradas e apontar que a mudança de cronograma não as atualiza automaticamente; eventual ajuste exige ação explícita. **Automatizado:** `src/App.test.jsx` verifica cadastro e aviso.
- **AC-HOSPEDAGEM-02 — País da estadia:** cartões e resumo exibem a bandeira acessível do país informado quando suportado ou, sem país informado, do destino com cidade inequívoca; os códigos `gb` e `uk` exibem a mesma bandeira vetorial do Reino Unido, sem depender de fonte de emoji. O código `be` exibe a bandeira vetorial da Bélgica. País desconhecido, não suportado ou ambíguo recebe ícone neutro, sem bandeira inventada. Destinos sem hospedagem exibem sua bandeira quando suportada. **Automatizado:** `src/pages/Stays.test.jsx` e `src/App.test.jsx`.
- **AC-HOSPEDAGEM-04 — Seleção europeia de país e cidade:** cadastros oferecem países da Europa e uma busca acessível de cidades do catálogo GeoNames hospedado pelo app, com bandeira por país e catálogo atualizado no formulário aberto. A falha do catálogo mostra aviso e permite nova tentativa, mantendo a lista local limitada; países e cidades já salvos fora do catálogo são preservados. **Automatizado:** `src/App.test.jsx`, `src/components/LocationSearch.test.jsx` e `src/data/locationData.test.js`.
- **AC-HOSPEDAGEM-03 — Comparação da cidade:** nomes que diferem apenas por maiúsculas/minúsculas ou espaços Unicode no início/fim correspondem à mesma cidade nos registros existentes e novos; cidade explícita tem prioridade sobre o país, que só funciona como fallback quando a cidade está ausente. Cidades diferentes e conflitos reais de datas continuam sinalizados, inclusive em visitas repetidas. **Automatizado:** `src/App.test.jsx`; `src/features/stay/domain/stayDates.test.js`.
- **AC-HOSPEDAGEM-05 — Deslocamento da hospedagem:** editar cada alternativa de Como chegar no formulário compartilhado, atualizando o registro existente e mantendo as quebras de linha das instruções. **Automatizado:** `src/App.test.jsx`.
- **AC-HOSPEDAGEM-06 — Notas com múltiplas linhas:** cartões de hospedagem e documento de impressão preservam quebras, espaços e linhas em branco das notas, exibindo conteúdo como texto, sem interpretar HTML. **Automatizado:** `src/pages/Stays.test.jsx`; `src/components/TripPrintDocument.test.jsx`.
- **AC-HOSPEDAGEM-07 — Regras separadas:** datas, conciliação com etapas, formulário e ação de ajuste explícito de hospedagens ficam reutilizáveis na área de hospedagens, mantendo wrappers legados e os registros existentes. **Automatizado:** `src/features/stay/domain/stayDates.test.js`; `src/features/stay/forms/stayFormConfig.test.js`; `src/features/stay/actions/stayActions.test.js`.
- **AC-TRANSPORTE-01 — Trechos manuais:** exibir trechos cadastrados e deixar claro que tempos, distâncias e tarifas são informados manualmente. **Automatizado:** `src/App.test.jsx`.
- **AC-TRANSPORTE-02 — Origem sugerida:** ao preencher cidade e data de uma atividade, sugerir a hospedagem correspondente e permitir substituir o local de origem. **Automatizado:** `src/App.test.jsx`.
- **AC-TRANSPORTE-03 — Deslocamento centralizado:** manter alternativas locais em um único registro compartilhado entre Transportes e roteiro diário; as abas de Transportes associam cada aba ao painel correspondente, mantêm uma única aba na ordem de Tab e permitem mover foco e seleção com clique, setas, Home e End; filtros combinados permitem remover apenas um filtro e limpar a seleção sem perder registros; ordenar as atividades, exibir os dados conhecidos de cada trecho e reiniciar o contexto do roteiro ao trocar de viagem. **Automatizado:** `src/App.test.jsx`, `src/pages/Itinerary.test.jsx`, `src/pages/Transport.test.jsx`; `src/lib/movements.test.js`.
- **AC-TRANSPORTE-04 — Alternativas e custo:** selecionar uma alternativa preferencial por trajeto, calcular total por viajante apenas com valores informados, incluir no orçamento apenas custos em BRL ou equivalente total informado em BRL e vincular despesas sem contar rotas alternativas ou despesas vinculadas novamente. A opção de despesa separada grava vínculo vazio, inclusive após selecionar uma despesa existente. Taxas cambiais históricas não calculam o orçamento. **Automatizado:** `src/lib/movements.test.js` e `src/App.test.jsx`.
- **AC-TRANSPORTE-05 — Chegada e saída:** sugerir trechos entre o ponto de desembarque/embarque de um transporte cadastrado e a hospedagem correspondente, sem inferir modalidade a partir do nome da estação. **Automatizado:** `src/App.test.jsx`; `src/lib/movements.test.js`.
- **AC-TRANSPORTE-06 — Rotas externas:** abrir uma busca/rota no Google Maps com os locais fornecidos; o link não fornece estimativas ao aplicativo. **Automatizado:** `src/lib/movements.test.js`.
- **AC-TRANSPORTE-07 — Rota compartilhada:** importar pontos de links compatíveis do Google Maps, permitir revisão manual, exibir a sequência e abrir o link original. Na impossibilidade de extração, manter o preenchimento manual. Preservar dados antigos e não calcular rotas ou distâncias. **Automatizado:** `src/App.test.jsx`; `src/components/FormModal.test.jsx`; `src/lib/googleMapsRoute.test.js`.
- **AC-TRANSPORTE-08 — Identificação das ações:** os botões de ícones dos cartões de transporte apresentam a função ao passar o mouse ou receber foco pelo teclado e mantêm nomes acessíveis. **Automatizado:** `src/App.test.jsx`.
- **AC-TRANSPORTE-09 — Regras separadas:** trechos, deslocamentos locais e importação de links reutilizam regras e ações do domínio de Transportes, preservando registros antigos, alternativas preferenciais e o preenchimento manual. **Automatizado:** `src/features/transport/domain/localMovementRecord.test.js`; `src/lib/movements.test.js`; `src/lib/googleMapsRoute.test.js`.

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-HOSPEDAGEM-01, AC-TRANSPORTE-01 | `src/App.test.jsx` |
| AC-HOSPEDAGEM-01 | `src/lib/dashboard.test.js` |
| AC-HOSPEDAGEM-02 | `src/pages/Stays.test.jsx`; `src/App.test.jsx`; `src/components/FlagIcon.test.jsx` |
| AC-HOSPEDAGEM-04 | `src/App.test.jsx`; `src/data/locationData.test.js` |
| AC-HOSPEDAGEM-03 | `src/App.test.jsx` |
| AC-HOSPEDAGEM-05 | `src/App.test.jsx` |
| AC-HOSPEDAGEM-06 | `src/pages/Stays.test.jsx`; `src/components/TripPrintDocument.test.jsx` |
| AC-HOSPEDAGEM-07 | `src/features/stay/domain/stayDates.test.js`; `src/features/stay/forms/stayFormConfig.test.js`; `src/features/stay/actions/stayActions.test.js` |
| AC-TRANSPORTE-02, AC-TRANSPORTE-03, AC-TRANSPORTE-05 | `src/App.test.jsx`; `src/pages/Transport.test.jsx` |
| AC-TRANSPORTE-04 | `src/App.test.jsx` |
| AC-TRANSPORTE-03, AC-TRANSPORTE-04, AC-TRANSPORTE-05, AC-TRANSPORTE-06 | `src/lib/movements.test.js` |
| AC-TRANSPORTE-07 | `src/App.test.jsx`; `src/components/FormModal.test.jsx`; `src/lib/googleMapsRoute.test.js` |
| AC-TRANSPORTE-08 | `src/App.test.jsx` |
| AC-TRANSPORTE-09 | `src/features/transport/domain/localMovementRecord.test.js`; `src/lib/movements.test.js`; `src/lib/googleMapsRoute.test.js` |
