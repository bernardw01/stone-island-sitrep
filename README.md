# Stone Island SITREP site

Source for https://stone-island-sitrep.tiiny.site

- `index.html` is the latest SITREP. `style.css` is shared by every page.
- `archive/sitrep-NNN.html` holds earlier reports. Each new SITREP copies the old index.html here and adds an `<li>` between the ARCHIVE-LINKS markers in the menu.
- `terms.html` is the terms of use page.
- `./deploy.sh` zips the site and uploads it to Tiiny Host. Put the Tiiny API key in `.tiiny-key` (gitignored) or set `TIINYHOST_API_KEY`.
