# CLAUDE.md

Follow root [`AGENTS.md`](./AGENTS.md) and the handbook in [`docs/`](./docs/README.md).

Campuz360 = seven Next.js vertical MFEs + shared Supabase. Do not introduce Module Federation.

A user story stays inside the owning `apps/<mfe>/`. New SQL, if needed, is a new domain-prefixed migration. Do not edit other apps, Shell, or `packages/*` unless the human names that path. Cursor users: see [`.cursor/README.md`](./.cursor/README.md).
