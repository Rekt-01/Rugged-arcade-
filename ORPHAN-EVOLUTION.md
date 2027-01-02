# Operation Orphan Evolution — review branch

Do not merge or deploy before owner approval. Based on main f9fd1564dd81cb8266b525726f99f822ced78daf (the repaired exact NFT loader). No live site, NFT contract, source artwork, original metadata, arcade game logic or HP change.

## Features
- Explorer: all 1,111 token IDs from the existing 112,398-byte verified reveal index, exact number lookup, 12 per page, per-category trait filters, local rarity sorting, four 1/1s, detail view, direct original-save and studio links. The existing `collection.js` loader is not modified. Visible thumbnails reuse its SHA-256 CID verification and are limited to three concurrent requests. Metadata remains usable even on IPFS failure.
- Statistics: frequency and percentage across all 1,111; absent traits are reported separately. Ordinary rarity ranks 1–1,107 use summed inverse frequencies across the ordinary set, including absence, with competition ties. The four 1/1s are separate and have their original names. No claims of marketplace rank/valuation.
- Studio: preserve player card (1600×900), X banner (1500×500), add 1080×1080 profile image and 1080×1920 phone wallpaper. Keep original pixel artwork, use nearest-neighbour scaling for new layouts, preserve existing PNG/share implementation and input validation. No uploaded photo leaves the tab.
- Passport: local-only favourites, discoveries, reset; a free daily Orphan cycles through every ID in 1,111 days; random discovery does not create rewards, wagers or purchases.
- Mobile: two-column gallery at phone widths, responsive controls, large format buttons, no new dependencies, no new trackers, no backend or wallet access.

## Tests (2 Jan 2027)
1. `node --test tests/orphan-evolution.test.cjs` — 7/7 checks, including all 1,111 IDs, 4 unique IDs, every trait frequency, exact/combined filters, daily cycle and tamper rejection.
2. `node tests/explorer-interaction.cjs` — simulated DOM/event flow: pagination, unique, detail, favourites, passport/reset, filtering through stats, ID, random and daily.
3. `SAMPLE_DIR=/tmp/orphan-sample node tests/studio-integration.cjs` — use real original PNG bytes for IDs 6, 373, 426, 864, 1035 from the pinned IPFS index. All five returned HTTP 200 and verified SHA-256 content IDs; existing lookup returned exact original trait metadata, corrupt bytes rejected; all four native canvas PNG export dimensions validated with a mocked iPhone sharing interface. Uses an existing `@napi-rs/canvas` runtime; no production dependency.
4. Syntax and unchanged-loader/index/game asset checks. No browser runtime installed on the isolated test computer; browser localhost access failed. Visual mobile browser tests and physical iPhone native Photos-share tests remain required before production. Native canvas preview images are not browser screenshots.

## Deployment and rollback
Review the branch diff and complete browser tests at 320/390/768/desktop widths, inspect actual art load, use all four exports and native iPhone share. Merge only following explicit owner approval. GitHub Pages retains main; this branch must not be enabled as public Pages. Roll back by reverting the single feature commit; no schema or external state migrations.

## Phase 2 — private-preview improvements
- First 24 token thumbnails, all four 1/1s and eight consecutive UTC featured Orphans have 160px derived PNG previews from verified original CID bytes. The entire seed pack is 67,276 bytes; no full-collection prefetch. Other visible art is loaded through the unchanged verifier with at most two background jobs and one foreground detail job, with a bounded 64-thumbnail local cache. No thumbnail can be used to export a purported original NFT.
- Daily featured Orphan is displayed on both landing pages and Explorer, deterministic across visitors by UTC day with refresh on visibility/day change. No random visitor-specific feature or backend.
- Local Passport achievement card exports at 1080×1080 with explicit non-ownership disclaimer. No public leaderboard or wallet identity.
- Studio includes Save/Download controls below mobile editing fields; the same existing file export function and disabled-state gate remain. Actual iPhone Photos permission and share-sheet delivery require a physical iPhone test.
- Independent trait rank and score are named clearly, not OpenSea rarity. Minted-out collection CTA now reads "View Collection".
- Private preview snapshot is derived from this branch only. Production main remains unchanged.

## Actual browser verification — 2 January 2027, Phase 2
- Private managed local preview of source commit `9ceb5d0bb9dccfd2340cb5b8b49ec6b16f4a54ba` rendered in desktop Chrome. Home and Explorer showed the same Orphan #421 on 2027-01-02 UTC. All four 1/1 cards loaded visible thumbnails; #373 detail verified the original CID. Favourite, local discovery count, 79 trait pairs, and Passport PNG worked in the browser.
- Loaded actual original #6 through Studio's form, then clicked Save PNG four times. Inspected the completed PNG bytes: card 1600×900, X banner 1500×500, PFP 1080×1080, wallpaper 1080×1920; Passport 1080×1080. All five decoded as valid PNG files. Physical iPhone Photos handoff remains an owner test; the simulated share path is not a native iOS confirmation.
- Crawled 20 runtime HTML pages and 205 local markup references: none missing. Opened 16 arcade/utility routes in Chrome with rendered content, no horizontal overflow at desktop width. Existing game logic not changed; not a full playthrough. Discord invite API returned correct Rugged Orphans guild (200); official OpenSea collection returned 200; checked external font/CDN returned 200; X returned 403, not independently verified. Mobile viewport and Photos tests pending owner.
- Separate owner-only temporary Site published from that source snapshot, with a preview-only test guide and banner. No change to production main, no HP access, no new dependencies or paid APIs.
