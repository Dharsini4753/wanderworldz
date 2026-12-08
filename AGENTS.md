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

- WanderWorld is frontend-only: local content lives in src/data/ and interactions use React state (user asked for no backend).
- Theme colors (navy hero, orange accent) and glass/gradient utilities live in src/styles.css tokens.
- Travel cost rules (distance, per-transport rates, car sharing, tax) live in src/lib/cost.ts (tested in src/test/cost.test.ts); pages only display its result. Destinations carry no price field.
- Departure cities for the planner live in src/data/origins.ts; their country spelling must match Destination.country because ground transport is offered only within one country.

- Explore uses a fixed country catalog in src/data/places.ts with worldwide and India highlight modules; keep country identifiers stable and describe coverage as selected highlights, not an exhaustive gazetteer.
- Help is a separate route with links to real app pages; keep instructions aligned with actual controls and clearly label temporary data and demo bookings.
- The destinations list lives in src/routes/destinations.index.tsx, not destinations.tsx: a destinations.tsx file would become a parent of destinations.$id.tsx and hide the detail page.
- Routing is TanStack Router (fixed by the stack); the user's "React Router" request is met with it.
