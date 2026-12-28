# CycleBalance guides and free worksheets

The website serves the checked-in files under `docs/`. The seven homepages link to `/tools` in their own language. Each guide links to a blank PDF and to the matching section of the tools page. The browser copies only the blank prompt text after the reader presses the copy button.

## Updating the worksheets

Edit the text in `tools/worksheets.json`. Run these commands from the repository root. The PDF renderer uses macOS Georgia, Arial and Arial Unicode fonts, ReportLab 4 and Pillow. The PDF check uses pypdf. Changes to guide links alone only need the Node commands.

```sh
python3 tools/render-worksheets.py
python3 tools/check-worksheets.py
node tools/render-blog.mjs --guides-only
node tools/validate-site.mjs
node --test tools/*.test.mjs
```

Keep the published blog manifest. Use the guides-only renderer to preserve its translations. Check one completed copy in each language in a PDF reader, including print preview. Keep sample answers out of `docs/`. A language change should keep the reader on the same worksheet. The download and the disclosure containing the prompts must also work with scripts disabled.

## Updating store links

`guideLinks` in `render-blog.mjs` pairs a guide with a worksheet and an optional Apple product page. Check the actual screenshot language on the storefront before enabling a custom page in another locale. As of December 28, 2026 the US, France, Japan and South Korea have matching artwork. German, Italian and Dutch readers get the translated main listing.

Keep the fixed page IDs in `docs/assets/garden/discovery.js` and the routing tests in sync with the renderer. This script only forwards a recognized source. The public page ID comes from the rendered link. Never put search terms, journal data, reader IDs or the guide topic in a campaign code. Check the destination without generating test clicks on marketing campaigns.
