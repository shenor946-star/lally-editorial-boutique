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

## Project structure (LALLY BOUTIQUE)
- Inventory comes only from the public CSV URL in `src/config/catalog.ts`; PapaParse adaptation lives in `src/data/products.ts`, and home/catalog share a Query-backed server read with a one-minute cache; never seed or fall back to mock inventory.
- All RU/AZ copy lives in `src/i18n/translations.ts` (AZ typed against RU so no key is missing); language is held in `LanguageProvider` and saved in localStorage.
- WhatsApp links are built only via `src/lib/whatsapp.ts` (covered by `src/test/whatsapp.test.ts`); contact details live in `src/config/site.ts`.
- Custom typography utilities must not start with `text-` (use `type-*`, `hollow-*`): tailwind-merge in `cn()` drops them when combined with text size/color classes.

## Project rules
- Product images, arbitrary sizes, category tabs and colour names come from active CSV rows; repeated SKU rows merge into colour/photo galleries so cards remain unique.
- Split CSV image cells on semicolons and trim URLs; cards use each colour's first photo and the modal browses its full list, preserving the sheet's order.
- Catalog photo switching uses `CrossfadeImage` (`src/components/site/ProductPhotos.tsx`), which loads only the visible photo and dissolves it over the previous one, to keep the grid light.
