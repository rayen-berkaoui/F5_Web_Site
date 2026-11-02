# Verification (Task 8)

`verify.mjs` is the Playwright harness that produced `report.json` and the
screenshots — run it with `node verify.mjs http://127.0.0.1:8123/index.html ./screenshots`
after `npm i playwright pngjs` and `npx playwright install chromium`
(it launches with `channel: 'chromium'`). `lighthouse/summary.txt` holds the
Lighthouse scores for the original site, after Task 1, and after all tasks.
This folder is not part of the site and can be deleted.
