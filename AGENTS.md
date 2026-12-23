<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Project PDFs are generated lazily in the browser with pdf-lib, using shared calculations and measured page layout rather than DOM screenshots. Why: keeps private data local, the initial bundle small, and table page breaks predictable.
- Uploaded Neue Haas fonts use absolute URLs on this project's Lovable asset host. Why: external deployments do not serve Lovable's relative asset paths.
- Dashboard password verification is a server function that checks the caller's session itself (src/lib/summary-pin.server.ts, falling back to build-time VITE_ Supabase values) and compares against the deployment's SUMMARY_PIN secret, never local files or a database fallback; it does not use requireSupabaseAuth. Why: external hosts lack the runtime SUPABASE_* variables that middleware requires.
- Data access: browser Supabase client with RLS (per-user `user_id` policies); no server functions needed. Why: all data is user-owned and RLS enforces it.
- Calculations live in `src/lib/calc.ts` with tests in `src/test/calc.test.ts`. Why: one source of truth for totals.
- Fonts: only Neue Haas Light (300) and Roman (400) via @font-face in styles.css; medium/semibold/bold tokens map to 400. Why: only these two files are provided.
- Saving a project replaces its expense rows (delete then insert). Why: simple, keeps derived totals consistent.
- Show rupee amounts through `src/components/app/Money.tsx`. Why: keeps the bolder rupee styling consistent.
- Project date/time uses a shared Shadcn picker with local-time helpers. Why: create and edit share a fully clickable control without shifting the selected time.
- Account profile name and email synchronize from auth.users through database triggers. Why: confirmed-email changes and sign-ups stay consistent without client-side duplicate writes.
- Phone validation shares a Zod schema between form and save boundary, with a database check for writes. Why: bypassing the form must not bypass validation.
- Numeric Input controls cancel native wheel stepping while focused. Why: scrolling must not change project or expense amounts.
- Financial breakdown charts use Shadcn ChartContainer with Recharts, the shared calculator totals, and appear only on saved project details. Why: accessible interactive charts stay consistent with the design system and summary amounts without crowding data entry.
- Dashboard pagination uses a shared page helper after filtering and sorting, with the page stored in URL search. Why: mobile and desktop show identical results while summary totals remain account-wide.
- Google sign-in uses Supabase OAuth and returns to the public auth page before validated-session navigation. Why: the external Supabase project owns accounts and protected pages cannot receive OAuth callbacks safely.

- Role approval lives in a nested pathless layout, leaving the managed session gate intact; restrictive RLS also blocks pending users from projects and expenses. Why: UI checks alone cannot protect direct requests.
- Roles are stored separately and changed only through an authenticated, superadmin-checked database operation with expected-role conflict detection and transaction locking. Why: prevents escalation and concurrent lockout.
- The authenticated SECURITY DEFINER role helpers are intentionally callable: role lookup avoids recursive RLS, and assignment verifies the caller before fixed writes; neither accepts SQL. Why: this is a reviewed advisor warning, not permission to remove role enforcement.
- Account deletion uses a fixed SECURITY DEFINER RPC with a live superadmin check, self-deletion guard, and the role-assignment advisory lock; it deletes owned app data and auth.users atomically. Why: removing a profile alone leaves credentials usable; authenticated execute is intentional and reviewed.
