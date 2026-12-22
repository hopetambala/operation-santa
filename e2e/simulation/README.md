# Season simulation

`season.sim.ts` runs a first-time coordinator's whole season in the real app and writes down what happened. It follows the volunteer guides in `site/`:

1. Create the season.
2. Import the Airtable CSV.
3. Work through Address review.
4. Check the committee's settings.
5. Plan routes: 45 teams first, then **Fewest that fit**, then the 8:45 PM window as a what-if, then recruit to that number. Freeze the plan.
6. Look at the letters the app flags.
7. Print every packet, the pickup packet, the coordinator holds and the MyRouteOnline CSV.
8. Make a late change and print only the replacement pages.

It doesn't stop at the first surprise. Every step's time, the app's messages, screenshots and the problems it found go into `season.json` in the run folder. `checks.ts` then reads every printed page back with pdf.js and cross-checks them:

- the planner against the route sheet, letters and labels, by Entry ID and stop number
- golden letter field order
- one label per family, with every child listed or a reference to the family letter
- no placeholders, raw links or emoji boxes
- pickup families only in the pickup packet
- the MyRouteOnline CSV's columns and families

It isn't part of `npm run e2e`, because it takes 30–60 minutes. Run it alone, on a Mac with nothing else on port 4445:

```bash
npm run e2e:build
```

```bash
caffeinate -i npx wdio run e2e/wdio.conf.ts --spec e2e/simulation/season.sim.ts
```

By default it uses the synthetic 740-family export (`support/airtable-export.ts`), with the geocoders and drawing downloads mocked like the other specs.

## A real export (local only)

Only when Hope asks for a real test, and only on Hope's Mac:

```bash
OPSANTA_E2E_ARTIFACTS="$HOME/Documents/personal/fun/jaycees/op santa/season-simulation-real-2026" OPSANTA_SIM_CSV="<that folder>/<export>.csv" caffeinate -i npx wdio run e2e/wdio.conf.ts --spec e2e/simulation/season.sim.ts
```

- `OPSANTA_E2E_ARTIFACTS` moves everything a run writes out of the repo: run folders, app data, logs and panics. The script refuses a real CSV without it, or with a folder inside the repo.
- Only the native Open and Save panels are mocked. Address lookup sends street, city, state and ZIP to the Census geocoder and OpenStreetMap, and drawings download from the export's Airtable links, as in the app itself.
- Addresses the geocoders can't place get the geocoder's suggestion if there is one. Otherwise they get a test pin near the North Pole so the run can finish; `season.json` counts them.
- Notes name families by Entry ID only. Nothing from a real run goes into the repo, a PR, CI, the guides or an Artifact. Delete the folder when Hope says so.
