# Developing Planar Gallery

[← Planar Gallery](../README.md)

[Local WordPress site](http://localhost:8884/) · [Collections](http://localhost:8884/collections/) · [Odyssey](http://localhost:8884/collections/odyssey/) · [Island with paladin](http://localhost:8884/art/odyssey/low-tide-at-balshan-bay/#paladin) · [Local artwork API](http://localhost:8884/wp-json/wp/v2/artworks)

This repository contains the Planar Gallery block theme, the Planar Collection plugin, the Odyssey catalog and local development tools. WordPress Studio hosts the local site. The WordPress installation, database, full media library and generated packages stay outside version control. No automatic deployment is configured.

## Odyssey

Five prints on the plane of Dominaria share a collection name. Each has a stable print number across renditions. The sidebar moves below the artwork on smaller screens.

The header stays the same across pages. Clicking a print enlarges it. In Collection, use the Expand icon on the image to preview it or click the rest of the image to open the print page. Expand is visible on hover, keyboard focus and touch devices.

## Architecture

The block theme in theme/planar-gallery puts the dynamic planar/gallery block on the home page and individual artworks. The plugin in plugin/planar-collection owns both the block and the planar_artwork post type. WordPress renders the initial scene and a small catalog of published works. A browser script handles the viewer, history, zoom, edition selection and print sizing. There is no separate front end to deploy.

The homepage displays one featured print at a time, drawn from any collection. The artwork and caption share the header width. On portrait screens up to 720px wide, pan across landscapes with a horizontal swipe or the position bar. Wider layouts show the complete landscape, so the caption may fall below the fold on short screens. Square and portrait images appear in full against a warm gray background.

Use the arrows or keyboard to browse. Swiping between prints also works when the image fits the frame. The image and title open the selected rendition, and the collection name opens its grid. The homepage remembers the current print in browser history. The first published print is the fallback when no prints are featured.

The [phone-size preview](http://localhost:8884/pg-mobile.html) embeds the local homepage at up to 390 × 844 pixels. It is only copied to Studio and is excluded from both WordPress packages.

The expanded viewer shows the full painting against a dark background on desktop and in landscape orientation. On portrait phones, landscape paintings fill the screen around the same focal point used on the homepage. Drag to pan, pinch to zoom or double-tap to toggle zoom. Tap once to hide or restore the controls. The fit button shows the whole painting. With the artwork focused, use the arrow keys to pan and Enter to toggle zoom.

The Inspiration row in the print details credits the source card and illustrator. Select the credit to open a dialog with the card, comparison and Spellbinder link. Select the card to enlarge it. The Download dialog links to the selected rendition’s original PNG. Its expandable print size guide calculates dimensions in inches and centimeters and pixels per inch for four print widths.

Each print in a collection has its own named rendition controls when more than one version is available. These change only that print, including the expanded view and the link to its individual page. Browser Back restores the grid choices. The viewer remembers the selected rendition as you browse and falls back to the first one if needed. The close button stays above the zoomed image. Escape also closes dialogs.

## Previewing saved drafts

Sign in as an administrator and open **Collections** or the collection’s normal URL. The directory shows the number of unpublished prints. Select a print marked **Draft preview** to check its renditions, Inspiration card and downloads. WordPress’s Preview link also opens a saved draft. Save changes before reviewing them.

Only users with `manage_options` and permission to edit the individual artwork can preview it in the gallery. The homepage, social tags, sitemap and artwork listing ability still use published works. The preview excludes password-protected, pending, private and scheduled prints. Uploaded media may be accessible by direct URL.

To check a release, open a collection with at least two drafts in separate administrator and signed-out sessions. Verify each edition, reload the second draft, then use Previous, Next and browser Back. Drafts should have a status label instead of a publication date. Check the signed-out directory and grid again after the administrator visit. Confirm that draft titles and image URLs are absent from the HTML and that an unauthenticated draft link does not open the print.

## Adjusting portrait framing

In WP Admin, open **Artworks**, edit a print and expand **Focal point** in the Artwork sidebar. Drag the marker or enter a percentage from the left, then save. The previews use the featured rendition and show the homepage, fullscreen viewer and five-panel Collections strip on a 390 × 844 phone. Other phone dimensions change the visible area.

Collections shows up to five panels per set in gallery order. Each strip links to the collection and uses each print’s featured rendition, falling back to its first available rendition. The panels share the homepage focal points by default. Enable **Use a separate focus for Collections** to reframe a panel without moving the homepage or fullscreen crop. Turning it off restores the shared setting. The full paintings, downloads and individual collection grids stay unchanged.

## Collection and artwork URLs

The WordPress page at /collections/ uses the page-collections template. It automatically lists collections with published prints. Each collection is a planar_collection taxonomy term with a permanent slug. WordPress renders its grid at /collections/{collection-slug}/ with the taxonomy-planar_collection template. The print URL is /art/{collection-slug}/{print-slug}/. Additional renditions use a fragment such as #paladin. Previous and Next stay within the print’s collection.

Planes use the separate `planar_plane` taxonomy on artworks. A collection can span planes, and many collections can share a plane. The directory derives the plane names from the prints in each collection. The gallery has no plane archive pages or plane-based permalink segments.

The original /collection/ URL redirects to /collections/odyssey/. Each of the five original /art/{land}/ paths redirects to the print with the matching _pg_legacy_slug. Keep these private fields when migrating. Flush WordPress rewrite rules once after upgrading an existing installation. Install the updated plugin and theme together.

## Managing the local site

Run the scripts from the repository root with WordPress Studio CLI and Node.js 20 or later. On a fresh checkout, link a dedicated Studio installation and the local Odyssey assets. The theme and plugin can be built without any media files. Importing and checking the five Odyssey works requires a separate copy of the original media library. The assets folder contains `downloads/` and `media/` with the files named in `scripts/odyssey.json`. The links are local to this machine.

```sh
mkdir -p local
ln -s /absolute/path/to/wordpress local/site
ln -s /absolute/path/to/odyssey-assets local/assets
studio --version
studio start --path "$(cd local/site && pwd -P)" --skip-browser --skip-log-details
```

For a new, empty Studio site, run `sh scripts/setup-local.sh` once. It activates the theme and plugin, sets local permalinks, discourages indexing and imports the five prints. On an existing site, use the following commands to sync code and check the gallery.

```sh
sh scripts/sync-local.sh
node scripts/check.mjs
```

The sync script copies the theme, plugin and phone preview. The checks expect the initial five works and verify routes, plane assignments, previews and original file hashes. Set `PLANAR_URL` to the local site origin if Studio uses a different port. The default is `http://localhost:8884`.

Sites upgrading from the old `pg_plane` field can run `scripts/migrate-planes.php` once with Studio WP-CLI eval-file from inside the Studio site. It preserves the old values for rollback. The gallery and REST API use only the taxonomy. New installations seed the taxonomy directly.

To build installable ZIPs from the current commit, run the following commands.

```sh
mkdir -p packages
git archive --format=zip --output=packages/planar-collection.zip HEAD:plugin planar-collection
git archive --format=zip --output=packages/planar-gallery.zip HEAD:theme planar-gallery
```

## Editing without wp-admin

The Studio CLI can query and change content locally. For example, list the artwork IDs with this command.

```sh
studio wp --path "$(cd local/site && pwd -P)" post list --post_type=planar_artwork --fields=ID,post_title,post_name,menu_order
```

The plugin exposes its fields through the WordPress REST API. Use the standard authenticated WordPress content and media tools. No plugin-specific API key is needed.

1. Add each approved rendition and the optional reference card as Media Library attachments. Record their numeric IDs and alt text. The viewer assumes 5120 × 2880 PNG originals. The local importer registers existing 480, 960, 1600, 2560 and 3840 px WebPs as attachment sizes. Normal WordPress uploads can use generated sizes.
2. Find or create the collection at `/wp-json/wp/v2/collections` and the plane at `/wp-json/wp/v2/planes`. Set the artwork’s top-level `collections` and `planes` fields to arrays of numeric term IDs. Each print has one collection. Use `planes: []` for a print without a known plane. Query prints across collections with `/wp-json/wp/v2/artworks?planes={term_id}`. Use a unique title-based print slug independent of the card name. Keep both slugs stable as you edit titles. Create the artwork as a draft with an excerpt for the scene description, menu_order for position and the landscape attachment as featured_media.
3. Set the following registered meta fields. Keep pg_number a string for collector numbers with letters.

| Fields | Values |
|---|---|
| pg_renditions | Ordered array of objects with slug, label and numeric media ID. Each may override model and specify a panel attachment ID for a lightweight WebP of the same composition and aspect ratio. The homepage, grid, directory and print viewer share this preview. Zoom and downloads still use the original media. The first rendition is the default. |
| pg_model | Default AI model display credit. The initial five use the project owner's supplied label GPT 6.3 Astra High. |
| pg_inspiration | Short note on the original illustration and its interpretation |
| pg_card | Original card attachment ID |
| pg_landscape, pg_paladin | Legacy fallback IDs when pg_renditions is absent or empty |
| pg_print_number | Stable integer print number within the collection, independent of the original card number and display order |
| pg_featured_order | Positive integers include prints on the homepage in ascending order, with ties resolved by post ID. Zero or an unset field omits a print from the selection. |
| pg_featured_rendition | Rendition slug to display on the homepage. Defaults to the first available rendition. |
| pg_featured_focus | Horizontal center of the portrait view as an integer percentage of image width, measured from the left. Defaults to 50 and stops at the image edges. |
| pg_directory_focus | Optional horizontal center for the Collections strip, from 0 to 100. The default of -1 follows pg_featured_focus. |
| pg_series, pg_year | Set name and integer year |
| pg_card_name, pg_number, pg_artist, pg_type, pg_mana | Card name, printing credit and details |
| pg_link, pg_traveler | HTTPS card page and description of the traveler |

Example rendition list with illustrative attachment IDs

```json
[
  {"slug":"landscape","label":"Landscape","media":101},
  {"slug":"paladin","label":"Paladin","media":102},
  {"slug":"at-dusk","label":"At dusk","media":103}
]
```

Keep slugs unique per artwork and stable for links. The plugin reserves letters by rendition slug in the private _pg_rendition_letters field. Reordering the array preserves the letters. Retain the map when migrating content.

The collection grid shows the selected rendition number, such as 01A. The print details show the base number, such as 01, below Collection. Each rendition shows its number beside its name, such as Landscape 01A and Paladin 01B. A print with one rendition has no letter or selector. The display assumes AI-generated renditions. No prompts are published.

4. Check the source credit, new record, download resolution and both editions in Studio. The public gallery queries published, non-password-protected works. A published record on this local site stays local.

## Hosting and releases

WordPress.com serves the site directly. Changes to main do not go live on their own. Two manual GitHub deployments each receive only the files that belong in their destination.

| Source directory | Release branch | WordPress.com target |
| --- | --- | --- |
| plugin/planar-collection | release/planar-collection | /wp-content/plugins/planar-collection |
| theme/planar-gallery | release/planar-gallery | /wp-content/themes/planar-gallery |

Run the local checks first. From the tested commit on main, update the relevant release branch with Git, then start the matching manual deployment through WordPress.com MCP. Check the run status and deployed SHA. Deploy the plugin before the theme when both change.

```sh
git subtree split --prefix=plugin/planar-collection -b release/planar-collection
git subtree split --prefix=theme/planar-gallery -b release/planar-gallery
git push origin release/planar-collection release/planar-gallery
```

The database and uploads stay separate from these branches. Preserve rendition letters and remap attachment IDs on import. The first collection uses 188,182,296 bytes across 65 files, including ten original PNGs, fifty WebP previews and five card scans. All five Spellbinder destinations were checked against the artist and collector number.

## Machine-readable artwork

A server-rendered JSON-LD ItemList links to the prints on the gallery and collection pages. Each print has a VisualArtwork record with its collection, plane, inspiration and an ImageObject per rendition. Use each image’s identifier, contentUrl, dimensions and caption for downloads. The creator credited on isBasedOn illustrated the reference card. The new landscape is AI-generated. Each individual print also supplies download links without JavaScript.

On WordPress installations that support the [Abilities API](https://developer.wordpress.org/apis/abilities-api/rest-api-endpoints/), the plugin registers **planar/list-artworks**. It runs read-only queries for signed-in users with the edit_posts capability. The optional inputs are collection (slug), page (one-based), and per_page (1–25, default 10). Each result contains a total and an artworks array using the same VisualArtwork records as the public print pages. Discovery through a connected MCP client depends on the adapter and site settings. Run scripts/check-ability.php with WP-CLI eval-file on the local Odyssey fixture to check access, filtering and pagination.

The standard WordPress REST routes are /wp-json/wp/v2/artworks, /wp-json/wp/v2/collections and /wp-json/wp/v2/planes. During pre-launch review, signed-out requests can receive a placeholder or require authentication. Keep site visibility separate from code deployments. At public launch, remove the temporary Planar Gallery Review plugin and verify indexing, feeds, sitemaps, social cards and access to the public REST routes.
