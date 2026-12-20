## Acceptance criteria and tests

- [ ] Updated the relevant `docs/criteria/` area document with stable acceptance-criteria IDs and test mappings for every functional change.
- [ ] Added or updated meaningful automated tests whose test names include the affected acceptance-criteria IDs.
- [ ] `npm test` and `npm run build` pass.
- [ ] Supabase/Postgres/RPC/RLS changes are covered by isolated local integration tests.

Functional changes are blocked by CI when area-document/test traceability is missing.
