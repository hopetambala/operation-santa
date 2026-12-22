# Working on Operation Santa (agents)

Read `README.md` first. These rules keep agents' builds apart from the real app (`docs/ONBOARDING-AND-ENVIRONMENTS-PLAN.md` §2, kept locally).

## Project release shortcut

When Hope's message starts with the exact token `/santa-app-release`, read and follow [the project release skill](.agents/skills/santa-app-release/SKILL.md). The command alone requests the full autonomous app release, website, guide, videos, verification and archive. Honor any scope or limits that follow it. Questions, status checks, dry runs, examples and quoted commands never start a release. Keep `/santa-production-run` separate for live printing.

## Two identities

| | Bundle ID | Name | Used by |
| --- | --- | --- | --- |
| **Dev** | `org.pasadenajaycees.opsanta.dev` | Operation Santa Dev (slate icon, hazard band, yellow ribbon in the window) | `npm run desktop`, `npm run desktop:dev-app`, `npm run e2e:build`, guide screenshots |
| **Production** | `org.pasadenajaycees.opsanta` | Operation Santa | Installed app for live jobs. Build only via `npm run release:mac`, `release:mas`, `release:windows` |

The sandbox proof (`npm run e2e:sandbox`) uses its own `org.pasadenajaycees.opsanta.sandboxtest`.

## Live jobs

- When Hope asks for a live job, such as printing this season's actual pickup packets, use the installed production app through its normal interface. A request for real operational output is sufficient. No special wording is required.
- On this Mac, verify the bundle ID and signature at `/Applications/Operation Santa.app`. Check the installed version and build number against the latest release for the installed channel. Launch by that full path. If the current build is missing, outdated or unverifiable, tell Hope before using an older version or changing the installation.
- Use the requested season or export. Keep live data, working files and PDFs outside all checkouts and test directories. Keep private committee pages separate from volunteer materials. Verify the exported PDF against the requested roster and report the app version and output location.
- For mixed requests, keep development and live operations separate. Unreleased changes do not affect the installed app. If the app cannot produce the requested output, explain the limitation and get Hope's direction before substituting source functions, custom documents or edited exports. A live job does not authorize building or publishing a release.

### Required independent check after every production run

After every export, including partial runs and reprints, delegate a read-only verification to a separate subagent before reporting completion or handing off files. Give it the authorized source, selected scope, approved exceptions, route mix, app version, export location and the live-data restrictions above. Require an independent comparison of the actual final PDFs with the source roster. The app’s checks and the operator’s totals alone cannot establish a pass.

- Reconcile every relevant family and child by ID, including holds, exclusions and special instructions. Check the root master against all selected group control lists and packets. Check the QA, event, route and label files that apply, including page order, destinations, sticker quantities and privacy.
- Require a result for each in-scope check, with discrepancies and anything unverifiable. Keep detailed evidence local and private. Report only aggregate results in chat.
- If verification is blocked or fails, mark the run unverified and withhold handoff. Resolve the cause and repeat the independent check on the final files after any change.

## Development, testing and releases

- **Build and run the Dev identity.** Never build the production identity except through a `release:*` script, and never with `--features e2e` (the release gate refuses both).
- **Never copy a build into `/Applications`**, and never `open -a "Operation Santa"`: that opens whatever Launch Services picks, which may be the coordinator's real install. Launch a build by its full path.
- **Never leave production-ID `.app` bundles lying around.** Apple's App Store can update a stray copy instead of installing to Applications (Apple Developer Forums 763399). If a release build left one under `target/`, unregister it: `lsregister -u <path>`.
- **Synthetic data only for development, reviews and tests.** Never copy `../letters`, real sign-ups, exports or season files into this project or a test run.
- E2E runs get a fresh app data folder each time (`OPSANTA_DATA_DIR`, set by `e2e/wdio.conf.ts`, honored only in E2E builds). Don't point it at real app data.
- The E2E WebDriver server listens on `127.0.0.1:4445`, so only one E2E app can run at a time on a machine.
- Uploading to TestFlight (`release:mas -- --upload`), notarizing (`release:mac -- --notarize`) and publishing a GitHub Release send things to Apple or the public. Do them only when Hope has said to.

## Mockups

- Always use the current production output as the starting point. For a printed page, use the released version’s actual renderer and bundled fonts with synthetic data. For a screen, use the released layout with the same synthetic state in Dev. Identify the production version. If the baseline is unavailable, say so before substituting anything.
- Always show **Before** (production) and **After** (proposed) side by side at the same scale, with the same data. Include both full outputs for print mockups. Change only what Hope requested and briefly identify each difference. Keep unrelated wording, fields and layout intact.

## UI changes

- Follow `apps/desktop/UI-PRINCIPLES.md`: subtract before adding, one primary action per screen chosen by state, every count names its unit, and the macOS Human Interface Guidelines.
- Before merging a UI change, run the `macos-ux-reviewer` agent (`.claude/agents/macos-ux-reviewer.md`) on the Dev app with synthetic data and fix what it flags. Never review with real family data.
