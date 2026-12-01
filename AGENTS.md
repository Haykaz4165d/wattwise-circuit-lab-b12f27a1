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

- The app is a 1920×1080 slide deck registered in `src/components/deck/registry.ts` with `/` as the player (`?slide=N`), `/print` for PDF export, and `/vote` for the audience poll. Why: one canvas and registry keep player, grid, and print in sync.
- All energy calculations live in `src/lib/energy.ts` (tested in `src/lib/energy.test.ts`), and poll math lives in `src/lib/poll.ts` (`poll.test.ts`); votes insert into `public.poll_votes` and read only through `public.get_poll_results()`. Why: figures stay consistent and individual ballots stay private.
- `vite.config.ts` runs `legacyCssColorsVitePlugin()` (`src/lib/legacy-css-colors.ts`) after `@tailwindcss/vite` to rewrite OKLCH, `color-mix()`, Tailwind `@supports (color: color-mix(...))` blocks, gradient interpolation hints, and `calc(infinity * 1px)` into sRGB/Chrome-109 syntax. Why: Windows 7 Chrome 109 drops modern CSS color syntax and loses the dark palette without it.
- Keep slide entrance animations (`from`-only keyframes, `backwards` fill) paired with `.slide-static` and `.slide-settled`, and declare animated slide sub-components at module scope. Why: slides never get stuck hidden or restart animations on parent re-renders.
- Slides with custom click/drag interactions set `interactive: true` in `registry.ts`. Why: the player removes its edge navigation overlays so drags work.
- Uploaded educational diagrams use `.asset.json` pointers rendered uncropped and verbatim beside their related topic slide. Why: diagram text remains crisp and readable on classroom projectors.
