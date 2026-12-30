# Política de modelo e raciocínio da manutenção

O modelo recomendado para todas as unidades é **GPT-5.6**. O esforço abaixo é
a recomendação inicial; ele não altera a configuração da conversa nem autoriza
elevação automática.

| Unidade | Modelo | Raciocínio inicial |
| --- | --- | --- |
| COR-01 | GPT-5.6 | Extra-alto |
| COR-02 | GPT-5.6 | Extra-alto |
| COR-03 | GPT-5.6 | Alto |
| COR-04 | GPT-5.6 | Médio |
| COR-05 | GPT-5.6 | Médio |
| MAN-01 | GPT-5.6 | Alto |
| MAN-02 | GPT-5.6 | Alto |
| MAN-03 | GPT-5.6 | Médio |
| MAN-04 | GPT-5.6 | Médio |
| GOV-01 | GPT-5.6 | Alto |
| GOV-02 | GPT-5.6 | Médio |

Elevar o raciocínio somente se houver duas tentativas corretivas sem sucesso,
risco de corrupção ou perda de dados, concorrência não demonstrada,
inconsistência entre fontes de estado, necessidade de rever decisão
arquitetural ou problema crítico sem solução evidente. A justificativa da
elevação pertence ao PR em curso. A tabela histórica de
`docs/refactoring/model-policy.md` permanece intacta.
