# Cursor rules — Campuz360

This folder is the **Cursor-facing** layer of the handbook. Humans still own merges. Students read `docs/`; Cursor loads these rules so story work stays inside one MFE.

Plain `.md` files here are **not** Cursor rules. Rules must be `.mdc` with YAML frontmatter.

## Instruction layers (teach this order)

| Layer | File | Who reads it | Job |
| --- | --- | --- | --- |
| 1. Handbook | `docs/` | Students, mentors, any agent | Source of truth for architecture, ownership, design, security |
| 2. Module handbook | `apps/<mfe>/docs/README.md` | The owning trio | What that app owns, routes, tables, “must not” |
| 3. Portable agent brief | `AGENTS.md` | Cursor, Claude, Copilot, Antigravity | Short non-negotiables any tool can load |
| 4. Tool pointer | `CLAUDE.md` | Claude Code | Points at `AGENTS.md` + `docs/` |
| 5. Cursor rules | `.cursor/rules/*.mdc` | Cursor only | Auto-applied constraints for this editor |
| 6. Generated copies | `docs/modules/`, `apps/shell/content/handbook/` | Shell `/handbook` | Mirrors after `pnpm handbook:sync` — never hand-edit |

Keep layer 1 accurate. Keep layer 5 short. Do not paste the whole handbook into a rule.

## How Cursor attaches a rule

Frontmatter decides *when* the body is loaded:

| Type | Frontmatter | Use in this repo |
| --- | --- | --- |
| Always | `alwaysApply: true` | Story scope, merge safety, architecture. Must fire even when no file is open. |
| Specific files | `alwaysApply: false` + `globs` | Design, TypeScript, SQL, docs, shared packages — attach when those files are in context |
| Intelligent | `alwaysApply: false` + `description`, no `globs` | Git / PR workflow when the student asks to branch, commit, or open a PR |
| Manual | no description, no globs | Not used here — students should not have to `@`-mention safety rules |

## Rule map

| File | Apply | Why it exists |
| --- | --- | --- |
| `rules/00-core.mdc` | Always | Locked stack and read order |
| `rules/01-story-scope.mdc` | Always | One story → one MFE folder |
| `rules/02-merge-safety.mdc` | Always | Public repo hotspots and generated files |
| `rules/03-mfe-boundaries.mdc` | Always | Ownership matrix and table prefixes |
| `rules/04-shared-packages.mdc` | `packages/**` | Stop silent contract / UI / auth edits |
| `rules/05-design-system.mdc` | UI files | Brand tokens and `@campuz360/ui` |
| `rules/06-typescript-next.mdc` | `*.ts(x)` | App Router, Server Actions, file size |
| `rules/07-supabase-security.mdc` | SQL + app/auth code | RLS, `getUser`, secrets |
| `rules/08-docs-handbook.mdc` | docs + handbook copies | Canonical vs generated Markdown |
| `rules/09-git-workflow.mdc` | Intelligent | Branch names, commits, PR shape |
| `rules/10-shell-host.mdc` | `apps/shell/**` | Host-only constraints |

Number prefixes are for humans reading the folder. Cursor does not require them.

## Writing rules students can trust

- One concern per file. Under ~50 lines when you can.
- Put the constraint in the rule body. File mentions such as `@docs/mfe-boundaries.md` are pointers; Cursor does not inline those files.
- Always-on rules stay short. Details live in glob rules.
- Prefer “edit only `apps/<mfe>/`” over long essays.
- After changing architecture, update `docs/` first, then tighten the matching rule.

## Student prompt (copy into chat)

```text
I own apps/<mfe> only.
Read AGENTS.md, docs/mfe-boundaries.md, and apps/<mfe>/docs/README.md.
Implement this story and its acceptance criteria: "<paste story>".
Stay inside apps/<mfe>/. If you need packages/*, Shell, SQL for another domain, or another MFE, stop and ask.
```

## What students should check in the diff

- Every path is `apps/<their-mfe>/` or a **new** `supabase/migrations/*_<mfe>_*.sql`
- No other `apps/*`, no `packages/*`, no `pnpm-lock.yaml`, no generated handbook files from another module
- RLS on new tables; no secrets
- UI still uses `@campuz360/ui` and brand tokens
