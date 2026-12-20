## Acceptance criteria and tests

- [ ] Updated `FUNCIONALIDADES.md` with stable acceptance-criteria IDs for every functional change.
- [ ] Added or updated meaningful automated tests whose test names include the affected acceptance-criteria IDs.
- [ ] `npm test` and `npm run build` pass.
- [ ] Supabase/Postgres/RPC/RLS changes are covered by isolated local integration tests.

Functional changes are blocked by CI when catalog/test traceability is missing.
