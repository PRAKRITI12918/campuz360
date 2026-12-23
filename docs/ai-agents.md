# AI agents (Cursor, Antigravity, and others)

Campuz360 is designed so **any** coding agent follows the same architecture. Humans remain responsible for merges and demos.

This public monorepo has folder ownership and no required branch protection. A story that “helps” another app, Shell, or a shared package is how merge conflicts start.

## Instruction layers

Teach and follow this stack. Each layer has one job.

| Layer | Where | Job |
| --- | --- | --- |
| Handbook | `docs/` | Source of truth for people and agents |
| Module handbook | `apps/<mfe>/docs/README.md` | What that trio owns |
| Portable brief | [`AGENTS.md`](../AGENTS.md) | Short rules for every coding tool |
| Cursor rules | [`.cursor/rules/`](../.cursor/rules/) | Auto-applied in Cursor |
| Rule map | [`.cursor/README.md`](../.cursor/README.md) | How rules attach; how to extend them |
| Generated copies | `docs/modules/`, `apps/shell/content/handbook/` | Shell `/handbook` after `pnpm handbook:sync` |

Keep the handbook accurate. Keep Cursor rules short. Do not paste the whole `docs/` tree into a rule.

## Required context

> [!STEPS] Start every AI session
> 1. **Name the MFE**
>    `I own apps/<mfe> only.`
> 2. **Load `AGENTS.md`**
> 3. **Read boundaries + that module handbook**
>    `docs/mfe-boundaries.md` and `apps/<mfe>/docs/README.md`
> 4. **Open your backlog section**
> 5. **Respect `.cursor/rules`**
>    Cursor applies these automatically. Other tools need `AGENTS.md` + `docs/` pasted or linked.

## Hard constraints

> [!IMPORTANT] Agents must not
> - Switch to Module Federation or a new auth vendor without mentor doc updates
> - Edit another `apps/*` folder, Shell rewrites, or `packages/*` on a module story
> - Create tables outside their domain prefix
> - Rewrite an already-applied migration
> - Put secrets in source or markdown examples
> - Disable RLS “to make the demo work”
> - Redesign the brand with random purple/cream themes
> - Hand-edit generated handbook copies

Do:

- Edit `apps/<your-mfe>/` for the story
- Add a **new** `supabase/migrations/*_<mfe>_*.sql` only when this story needs schema or RLS
- Reuse `@campuz360/ui` and brand tokens
- Keep Server Actions form-compatible (`Promise<void>`)
- Match existing App Router + `actions.ts` patterns
- Stop and ask if the story needs a shared contract, permission key, or another team’s folder

## Prompt template

```text
You are working in the Campuz360 monorepo.
Read AGENTS.md, docs/mfe-boundaries.md, and apps/<mfe>/docs/README.md.
I own apps/<mfe> only.
Implement user story: "<paste story + acceptance criteria>".
Stay inside apps/<mfe>/. Follow docs/design-system.md.
If you need packages/*, Shell, another MFE, or SQL for another domain, stop and ask.
If you add tables, add a new domain-prefixed migration with RLS in the same file.
```

## Human review checklist

- [ ] Diff stays in `apps/<mfe>/` (plus an optional new `*_<mfe>_*.sql`)
- [ ] No `packages/*`, lockfile, or other apps unless the story explicitly allowed it
- [ ] No surprise dependencies
- [ ] Permissions checked server-side
- [ ] UI uses shared primitives / tokens
- [ ] Acceptance criteria still testable manually

> [!TIP] Handbook in Shell
> After changing docs, preview them at `/handbook` — Flowdown renders callouts, steps, tabs, and Mermaid.
> Run `pnpm handbook:sync`, then commit only this module’s mirrors when the story was module-scoped.
