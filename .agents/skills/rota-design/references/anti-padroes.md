# Armadilhas de uma revisão de UI/UX

Use esta checagem antes de entregar um diagnóstico. A correção de cada inferência remete à regra que a sustenta.

| Inferência frágil | Conferência necessária |
| --- | --- |
| “O botão tem menos de 44 px, logo viola AA.” | [Medir a região e os vizinhos](espacamento.md#rd-esp-03). Uma meta de conforto não define sozinha uma infração. |
| “O salvamento falhou porque sumiu o indicador.” | [Separar gravação e comunicação](microinteracoes.md#rd-mot-01). Verificar avisos locais, conflitos e anúncio de sucesso. |
| “Um tom de verde sempre transmite segurança.” | [Registrar significado e contexto](cores.md#rd-cor-01). A interpretação emocional é hipótese. |
| “Os testes de tokens provam contraste em todas as telas.” | [Avaliar as cores efetivas](cores.md#rd-cor-02) em cada estado relevante, inclusive sobreposição. |
| “A tabela deve virar cartões.” | [Preservar a comparação](padroes-interacao.md#rd-int-02). Conferir leitura vertical e necessidade de cruzar linhas e colunas. |
| “Todo painel deve reter o foco.” | [Identificar a modalidade](padroes-interacao.md#rd-int-01). Avaliar Escape, saída para o conteúdo e retorno ao acionador. |
| “Uma tela curta tem menos carga cognitiva.” | [Localizar informação escondida](carga-cognitiva.md#rd-cog-01) e medir decisões e retomadas, quando houver evidência. |
| “Adicionar sombra e animação torna a interface sofisticada.” | [Explicar a função de cada camada](refinamento-visual.md#rd-ref-01) e [respeitar movimento reduzido](microinteracoes.md#rd-mot-03). |
| “Uma captura móvel comprova que o teclado não cobre o campo.” | [Distinguir evidências](metodologia-auditoria.md#classificação). Registrar sistema, teclado aberto, altura útil e o que continua sem verificação. |
| “Corrigir cada página separadamente resolve todos os sintomas.” | [Identificar o proprietário do comportamento](sistema-design.md#rd-sis-03) antes de recomendar mudanças repetidas. |
