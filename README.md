# Stone Island SITREP

A flood situation report for Stone Island (Enterprise and Deltona, Volusia County, Florida) during St. Johns River flooding. It is a single page styled as a military situation report, rebuilt twice a day by an AI assistant and published at https://stone-island-sitrep.tiiny.site

The goal is one place where a resident can see the river level, the forecast, the weather, aid information and the latest local news and neighbor reports, each item rated for how far it can be trusted.

## What is on the page

- **Bottom line up front:** a short plain summary of the river, the forecast, the weather and anything new on the island.
- **Key metrics:** current stage at the Sanford gauge, forecast crest and date, feet above flood stage, and expected duration. The current stage and the chart's "now" point refresh in the browser from NOAA (`live-river.js`).
- **Stage chart, stage table and nearby gauges:** observed and forecast stage for gauge SNFF1, plus Geneva, DeLand, Astor and Cocoa.
- **Days above major flood stage:** how long the river stayed at or above 8.0 ft in each major flood at this gauge.
- **Status tiles, event timeline and source feed:** filterable cards, each with a source link, a date time group (DTG), a topic and an Admiralty rating (source reliability A to F, information credibility 1 to 6).
- **Report versions menu:** every earlier SITREP is kept in `archive/` and linked from the menu.

## How it is built

Each run of the scheduled task:

1. Reads the current SITREP number from `index.html`, copies the page to `archive/sitrep-NNN.html` and adds a menu link.
2. Checks every source on the checklist below, every time, and adds only items newer than what is already in the page.
3. Edits the data arrays in `index.html` (`ITEMS`, `TILES`, `TIMELINE`, `IMG`, `TOPIC_LABEL`), the metric cards, the chart, the BLUF and the footer.
4. Re-fetches the NOAA gauge right before committing and updates the page if the stage or forecast moved.
5. Saves a private note and a copy of the page in the Obsidian vault (DEAP-Vault, `02-AREAS/Stone Island`).
6. Commits to this repo and deploys the folder to Tiiny Host with `deploy.sh`, then checks that the live pages return 200.

### Source checklist

| | Source |
|---|---|
| A | NOAA National Water Prediction Service: gauges SNFF1 (Sanford), GENF1, DLAF1, ASTF1, COCF1 |
| B | NWS Melbourne flood warning and forecast discussion |
| C | WESH 2, WFTV 9, WKMG News 6, FOX 35, Spectrum News 13, Orlando Sentinel, Daytona Beach News-Journal |
| D | Volusia County (news releases and the Stone Island Wastewater Service Updates page, https://www.volusia.org/services/public-works/water-resources-and-utilities/stone-island-wastewater-service-updates.stml), City of Deltona, Seminole County, Florida Division of Emergency Management, FEMA |
| E | cfldr.com flood tracker, St. Johns River Water Management District |
| F | Gmail: HOA updates and anything from the county |
| G | Facebook groups and pages and Instagram accounts, read through Chrome |
| H | NewsAPI as a cross-check for stories the other checks missed |

Source gaps (a site blocked, a page that would not load) are reported to the owner only, never on the public page.

### Repo layout

```
index.html        latest SITREP (all data is in script arrays inside the page)
archive/          sitrep-001.html ... earlier reports, never deleted
style.css         shared styles
live-river.js     live NOAA reading for the key metric cards and chart
terms.html        terms of use
resources.html    resource links
stone-island-flood-dashboard.html   standalone gauge dashboard
pwa.js, pwa.css, sw.js, manifest.webmanifest, icons/   installable app support
analytics.js      page analytics
deploy.sh         zips the site and uploads it to Tiiny Host
push.sh           pushes main to GitHub using a token kept in a local file
```

`.build/` holds the per-run build scripts and is not committed.

## Secrets

Keys live in gitignored files next to the repo and are never printed, logged or committed:

- `.tiiny-key` for Tiiny Host (`deploy.sh`)
- `.newsapi-key` for NewsAPI
- `.github-key` for pushing to GitHub (`push.sh`)

## Running it by hand

```
bash deploy.sh    # publish the current folder to Tiiny Host
bash push.sh      # push main to GitHub
```

## Why git needed special handling

The assistant works in a sandbox where the repo folder is mounted from the owner's computer with file deletion turned off. Git writes its own `.lock` files (for example `HEAD.lock` and `maintenance.lock`) and deletes them when it finishes. With deletion blocked, the commit succeeds but the lock files stay behind, and the next git command fails with "File exists". What the runs do about it:

- Automatic maintenance is switched off (`gc.auto 0`, `maintenance.auto false`) so `maintenance.lock` is not created.
- If a stale lock is left, it is renamed rather than deleted (`mv .git/HEAD.lock .git/stale-HEAD-lock`), because rename is allowed.
- Deletion can also be approved once per session, which lets the runs remove the locks properly.

This GitHub repo is the durable copy of the history, so the work does not depend on that folder alone.

## Data notes

- River readings are provisional NOAA and USGS data and the forecast changes several times a day.
- The days-above-8-ft counts use USGS daily mean stage for gage 02234500 (daily values from 1987), and the NWS historic crest list back to 1941.
- Summaries are AI-written paraphrases, not excerpts. Ratings are assigned by automation from the outlet type and whether other sources confirm the item.
- For emergencies call 911. For shelter, utility and sandbag information use Volusia County Emergency Management.
