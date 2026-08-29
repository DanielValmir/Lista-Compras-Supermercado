# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

"Lista de Compras Compartilhada" — PWA for two users (a couple) to share a real-time
grocery list. React (Vite) frontend + Supabase (Postgres) backend. Learning project for a
developer coming from Delphi/Firebird/SQL, new to the web stack — favor plain, explicit
code over framework magic in suggestions.

Full product spec: [especificacao-lista-compras.md](especificacao-lista-compras.md). Design
tokens/rules: [DESIGN.md](DESIGN.md) (front matter has the actual color/spacing/type tokens;
read it before touching CSS or adding UI).

## Commands

```
npm run dev       # vite dev server
npm run build     # production build
npm run lint      # oxlint (rules in .oxlintrc.json: react/rules-of-hooks, react/only-export-components)
npm run preview   # preview production build
```

No test framework/runner is configured. QA é manual: rode o app com duas contas no mesmo
grupo e confira a sincronização. There are SQL-level proof scripts instead of app tests —
see sql/teste_*.sql below.

Env vars (copy `.env.example` to `.env`): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## Architecture

**No router, no global state library.** `src/App.jsx` is the entire navigation: a
`tela` string state (`'lista' | 'adicionar' | 'categorias' | 'onboarding'`) picks which
screen component renders, session/group are plain `useState` + `useEffect`. Screens live in
`src/screens/`, take `grupoId` (+ callbacks like `onVoltar`) as props, and talk to Supabase
directly — there is no service/API layer to route around.

**Data flow is Supabase-first.** `src/lib/supabase.js` exports the single client instance.
Screens call `supabase.from(...)` or `supabase.rpc(...)` directly. Business rules that must be
atomic (dedup, validation, seeding) live in Postgres functions (`sql/*.sql`), not in
JS — e.g. `adicionar_item` RPC does normalization + upsert-based dedup in one transaction,
`criar_grupo` RPC seeds the 7 default categories atomically. When adding a write that has an
invariant to protect (uniqueness, cross-group isolation, atomicity), put it in a SQL
function, not client-side JS.

**`src/hooks/useItensRealtime.js`** is the one non-trivial hook: owns the `itens` array for a
group, subscribes to a Supabase Realtime channel filtered by `grupo_id`, and applies optimistic
local updates for check/uncheck and remove (rolling back on RPC error). Any change to how items
mutate should go through this hook, not ad-hoc `supabase.from('itens')` calls in screens.

**SQL migrations are sequential, hand-run files, not a migration tool.** Run them in the
Supabase SQL editor in this order (later files patch/replace functions or policies from
earlier ones — check each file's header comment for its "run after X" note):
`setup.sql` → `ajuste_grupo_nome.sql` → `seguranca_limites_grupo.sql` → `rls_categorias_update_delete.sql`
→ `soft_delete_categorias.sql` → `validacao_categoria_nome.sql` → `adicionar_categoria_atomica.sql`.
`teste_limites_grupo.sql` and `teste_categoria_cross_group.sql` are `assert`-based RLS proof
scripts (raise an exception on failure) — run them after touching RLS policies or grant
statements. `seed_lista_usuario.sql` is a one-off dev-data seeder, not part of the schema.

**Soft delete only, for both items and categories.** Items are never physically deleted
(`itens.deletado = true`) — a closed decision from the spec (§9), don't reopen it. Adding an
item with a name that collides (case/whitespace-insensitive, same category+group) reuses the
existing row instead of inserting, resetting `comprado = false`. Categories originally cascaded
to a hard delete of their items on removal (a bug, since it violated the item soft-delete rule);
`sql/soft_delete_categorias.sql` added `categorias.deletado` and the app now soft-deletes a
category's items first, then the category itself (see `Categorias.jsx`'s `remover`).

**RLS is the real security boundary**, not client-side checks — every table policy is scoped to
`usuarios_grupos` membership via `auth.uid()`. `itens` update is column-restricted
(`grant update (comprado, deletado, atualizado_em)`) so a client can't rewrite `nome`/`grupo_id`
directly. Group entry is via a random `codigo_convite`, resolved server-side by the
`entrar_grupo_por_codigo` RPC (`security definer`, since the RLS select policy would otherwise
hide the target group from a non-member).

**Theming**: `src/lib/tema.js`'s `useTema()` hook reads/writes `localStorage`
(`tema-preferencia`), follows `prefers-color-scheme` when unset, and toggles
`document.documentElement.dataset.theme` — CSS in `src/index.css` keys off that attribute.
