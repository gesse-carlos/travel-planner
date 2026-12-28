# COR-01 — D02 e D05: validação antes de restaurar

**Modelo/raciocínio:** GPT-5.6, extra-alto.

## Objetivo

Impedir que pendências ou registros internos inválidos sejam normalizados,
reenviados como perda ou renderizados de modo a derrubar a tela.

## Evidências

D02 reproduziu pendência de versão compatível com `activities` inválido que
virou lista vazia e foi enviada. D05 reproduziu `activities[0].name` como
objeto, deixando `/lugares` sem `main`. O bruto permaneceu recuperável.

## Escopo

Validar conteúdo bruto no leitor de pendências e no fluxo de recuperação/importação,
distinguir ausência legada, lista vazia legítima e conteúdo incompatível, e
oferecer exportação do original inválido. Cobrir os campos consumidos pela UI.

## Exclusões

Não alterar migrations, RPC, schema, Supabase remoto, formato legítimo vazio,
ou iniciar COR-02.

## Dependências

Contrato atual de leitura, `LocalTripRecovery`, normalização do modelo e casos
R03–R06. Nenhuma dependência técnica nova é presumida.

## Riscos

Rejeitar legados válidos, bloquear importação explícita ou confundir remoção
intencional com corrupção. A validação deve preservar o bruto e ser reversível.

## Critérios de aceite

- Pendência inválida gera zero RPCs e mantém o original exportável.
- Registro inválido abre recuperação antes de montar a tela.
- Cópias válidas, legados compatíveis e listas vazias intencionais continuam.
- Respostas tardias não removem a cópia de outra conta ou viagem.

## Validações

Reproduzir D02/D05 antes, adicionar testes direcionados, executar `npm test`,
`npm run build`, gate após commit e CI no SHA atual.

## Recomendação de raciocínio

Extra-alto por risco de propagação de perda de dados e interação entre leitura,
normalização, recuperação e sincronização.
