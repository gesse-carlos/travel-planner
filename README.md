# Rota — planejador de viagens

Aplicação responsiva em React + Vite para organizar uma viagem em um único navegador. A interface e os textos estão em português brasileiro.

## Executar localmente

Requisitos: Node.js 18+ e npm.

```powershell
npm install
npm run dev
```

O Vite informa o endereço local (normalmente `http://localhost:5173`). Para validar a versão de produção:

```powershell
npm run build
npm run preview
```

## Áreas implementadas

- **Visão geral:** rota, viajantes e datas derivadas do cronograma; próximas atividades, reservas e pendências; orçamento, gastos, saldo, hospedagens e anotações locais.
- **Cronograma:** destinos e etapas de transporte editáveis, distribuição proporcional, bandeiras/cores por país, realocação de dias com confirmação, reordenação e datas recalculadas. Voos ocupam dias da viagem.
- **Roteiro diário:** calendário mensal, atividades datadas por horário, reordenação manual, destino do dia e notas de transporte por data.
- **Lugares e atividades:** cadastro, edição, remoção e favoritos, com categoria, endereço, horário, preço, prioridade, link e notas.
- **Hospedagens e reservas:** opções de estadia, datas, valor, link e estado; registros de passagens, ingressos e outras reservas.
- **Transportes:** cadastro manual de origem/destino, meio, data, estado, links e valores informados pelo viajante.
- **Orçamento:** previsto e realizado por categoria/destino/viajante, moeda original e conversão somente pela taxa manual informada.
- **Checklists:** listas separadas de pré-viagem e bagagem, com conclusão, edição, inclusão e remoção de tarefas.
- **Documentos e notas:** referências e links, sem upload de arquivos.
- **Exportação:** “Exportar PDF” abre a impressão do navegador; selecione “Salvar como PDF”. A área exibida (cronograma ou roteiro diário) é impressa com estilos simplificados.

## Persistência e colaboração

Os registros são salvos automaticamente em `localStorage` no navegador e computador atuais. São dados de planejamento locais, não uma cópia de segurança. Limpar os dados do navegador ou mudar de dispositivo pode removê-los. As notas/comentários também ficam somente nesse dispositivo.

Não há backend, autenticação, convites, armazenamento compartilhado nem sincronização simultânea. Para colaboração real é necessário configurar e hospedar uma API e banco de dados compartilhado, controle de acesso e resolução de edições concorrentes; isso pode gerar custos de hospedagem e operação. A interface não apresenta o armazenamento local como colaboração online.

## Serviços e informações externas

- O conteúdo inicial do Eurotrip 2027 é **demonstrativo**. Não existem preços, tarifas, reservas ou distâncias inventadas no conjunto inicial.
- Não há API de mapas, geocodificação, cálculo de rotas, transporte público ou cotações configurada. Trechos, distâncias e tempos devem ser inseridos manualmente a partir de fontes confiáveis.
- Para mapas, pode-se integrar Leaflet com dados OpenStreetMap; serviços públicos de tiles/geocodificação não são ilimitados ou garantidos. Avalie atribuição, termos, privacidade e limites, ou hospede os serviços necessários por conta própria.
- Cálculo terrestre exige um motor de rotas auto-hospedado (por exemplo, Valhalla ou equivalente). Transporte público depende de um servidor OpenTripPlanner e feeds GTFS disponíveis para a região; sem dados, mantenha o registro manual.
- Qualquer infraestrutura de mapas, motor de rotas, GTFS, API, domínio e banco de dados precisa ser providenciada e pode ter custos. Não há integração comercial de mapas nem chave/segredo no repositório.
- Não há cotação cambial em tempo real. Para converter, informe a taxa de câmbio aplicável no item; a taxa usada fica visível. Valores originais permanecem armazenados.
- Documentos são links/observações. O app não faz upload nem protege arquivos externos; compartilhe apenas links com as permissões corretas e não salve senhas ou números completos de cartão.

## Tecnologias

React 18, Vite 6, CSS responsivo e APIs nativas do navegador. Não há dependência de conta, credencial ou serviço pago para executar a versão local.
