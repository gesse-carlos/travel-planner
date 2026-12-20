# Hospedagens e transportes — critérios de aceite

<!-- criteria-area: hospedagens-transportes -->
<!-- criteria-scope: src/pages/Stays.jsx, src/pages/Transport.jsx, src/lib/stayDates.js, src/data/countries.js, src/data/locationData.js, src/components/FlagIcon.jsx -->

## Critérios

### Hospedagens e transportes

Hospedagens são registros manuais com cidade, endereço, datas, diárias, valor, moeda, status, link e notas. O app compara a cidade e o período com a etapa do cronograma e oferece ação explícita para usar as datas daquela etapa; diferenças de caixa ou espaços periféricos não impedem a associação, inclusive para registros já salvos, e uma mudança de cronograma não altera a estadia sozinha. Transportes registram origem/destino, data, hora, modal, estado, distância/duração informadas, valor, link e notas. Não há mapa, geocodificação, busca de horários, tarifas ou cálculo automático de rota.

- **AC-HOSPEDAGEM-01 — Cadastro e datas:** exibir estadias cadastradas e apontar que a mudança de cronograma não as atualiza automaticamente; eventual ajuste exige ação explícita. **Automatizado:** `src/App.test.jsx` verifica cadastro e aviso.
- **AC-HOSPEDAGEM-02 — País da estadia:** cartões e resumo exibem a bandeira acessível do país informado quando suportado ou, sem país informado, do destino com cidade inequívoca; país desconhecido, não suportado ou ambíguo recebe ícone neutro, sem bandeira inventada. Destinos sem hospedagem exibem sua bandeira quando suportada. **Automatizado:** `src/pages/Stays.test.jsx` e `src/App.test.jsx`.
- **AC-HOSPEDAGEM-04 — Seleção europeia de país e cidade:** cadastros oferecem países da Europa e cidades do catálogo GeoNames hospedado pelo app, com bandeira por país e lista atualizada no formulário aberto. A falha do catálogo mostra aviso e permite nova tentativa, mantendo a lista local limitada; países e cidades já salvos fora do catálogo são preservados. **Automatizado:** `src/App.test.jsx` e `src/data/locationData.test.js`.
- **AC-HOSPEDAGEM-03 — Comparação da cidade:** nomes que diferem apenas por maiúsculas/minúsculas ou espaços Unicode no início/fim correspondem à mesma cidade nos registros existentes e novos; cidades diferentes e conflitos reais de datas continuam sinalizados. **Automatizado:** `src/App.test.jsx`.
- **AC-TRANSPORTE-01 — Trechos manuais:** exibir trechos cadastrados e deixar claro que mapa/cálculo automático não está configurado. **Automatizado:** `src/App.test.jsx`.

## Matriz de rastreabilidade

| Crit?rio | Teste automatizado |
|---|---|
| AC-HOSPEDAGEM-01, AC-TRANSPORTE-01 | `src/App.test.jsx` |
| AC-HOSPEDAGEM-01 | `src/lib/dashboard.test.js` |
| AC-HOSPEDAGEM-02 | `src/pages/Stays.test.jsx`; `src/App.test.jsx` |
| AC-HOSPEDAGEM-04 | `src/App.test.jsx`; `src/data/locationData.test.js` |
| AC-HOSPEDAGEM-03 | `src/App.test.jsx` |
