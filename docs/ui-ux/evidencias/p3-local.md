# Experimento local entregue como P3

[Índice das auditorias](../README.md) · Base antes das edições `7f9f6ed`.

A sessão experimentou correções de UX-04, UX-09, UX-11 e UX-12. Foram
registrados os commits locais `0c1d3e1`, `e4c4370` e `7fa056e` sem push
ou PR. O ZIP contém evidências de teste, sem o código das correções. Estes
resultados valem apenas para a cópia local. A investigação de
[NOVO-RD-04](novo-rd-04.md) ocorreu depois, em uma coleta independente.

## Comparação dentro do experimento

O ensaio usou Chromium, dados fictícios, sete larguras de 320 a 1280 px,
altura de 720 px, dois temas, teclado e toque simulado. Os dados e a altura
das janelas diferem da P2. A comparação abaixo usa as duas séries do mesmo
experimento.

| Medida | Antes | Após edições locais |
| --- | --- | --- |
| Botão ativo com `aria-current="page"` | 0 de 14 | 14 de 14 |
| Rota longa a 320 px, largura do conteúdo / espaço disponível | 380 / 240 px | 240 / 240 px |
| Casos de largura excessiva na abertura | 10 de 14 | 0 de 14 |
| Documento de Transportes a 781 px | 894 px | 781 px |
| Documento de Orçamento a 781 px | 805 px | 781 px |

O relatório registra 306 testes locais aprovados em 51 arquivos e build
aprovado. Não houve CI remota dessas edições na entrega.

## Limites para a próxima comparação

- O ensaio registrou o sentido 780 → 781 px. Ainda falta verificar o foco no retorno a 780 px, como em [UX-11](p1.md#ux-11).
- Há 28 arquivos PNG e 24 imagens distintas. Antes e depois, nos dois temas, cada imagem rotulada 780 repete a de 781. A captura ocorreu após o redimensionamento. Para comparar imagens estáticas, usar o [par independente da P2](p2.md#ux-12).
- Em cada CSV original, duas linhas de transição têm 11 campos em vez de sete por causa de vírgulas no JSON. A tabela acima usa os JSONs de origem.
- Este experimento registrou a alternância de tema. Os pares de cores e as razões de contraste pertencem à coleta independente.

## Fonte

`rota-p3-delivery.zip` · SHA-256 `8a48e3d78f97bdc659b072642a0c71e0ffcb5752319469f7190adfec3a3316c4`.
Comparativo de `evidence/before/results.json` e `evidence/after/results.json`.
