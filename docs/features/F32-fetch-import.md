# F32 · Data fetch → draft hostels

| | |
|---|---|
| Asked by | Founder, 2026-11-29: "put all the data into the application" |
| Data | The 2026-11-23 fetch (`DATA-FETCH-BRIEF.md`): `hz-data/data/fetch/2026-11-23/hostels.jsonl` on the founder's laptop |
| Screens | None added or removed. Rows land in console › Listed › **To call** (C14) |

## Problem
The data fetch found 21,396 places in Hyderabad (13,853 with a real name). They are in files, not in the app.

## Rules
1. **The fetch file is never committed.** It holds owner phone numbers and the repo is public. The loader runs on the founder's laptop.
2. Only named places with a pin inside Hyderabad. Portal ads without a name (`listing_only`), places without a pin, closed places and backpacker hostels are skipped.
3. Every row lands as **draft** (invisible to tenants). The team calls, then presses **List** (F28). Nothing goes listed or live from the import.
4. Dedupe: Google place id, `osm:<id>`, or `hz:<fetch key>`; then name within 150 m (`upsertDraft`).
5. `source`: `places` (has a Google place id), `osm` (OpenStreetMap only), `web` (portals / websites only). No migration needed.
6. Gender from the fetch when known; else from the name (the call confirms it).
7. Rent is a **hint for the caller only**: `rent_confirmed_at` stays empty, so tenants see "Rent on request" until the team confirms (F28 Part 4).
8. Amenities mapped to the app's chips: Wi-Fi, Lift, Washing machine, Hot water. Others dropped.
9. Portal photo links are not hot-linked. `source_photos` stays empty.
10. A place already in the database: only empty fields of a **draft** are filled. Listed / live rows and Google photo refs are never changed.

## Numbers (dry run, 2026-11-29)
| | City | Launch zone |
|---|---|---|
| Drafts | 11,996 | 2,124 |
| With phone | 5,764 | 1,165 |
| With rent hint | 1,037 | 181 |
| Skipped | 7,543 ads · 1,718 no pin · 107 outside · 28 no name · 4 backpacker | |

## Build
- `tools/import/fetch.mjs` (runner), `tools/import/fetch-map.mjs` (pure mapping), tests in `tools/import/test.mjs`.
- `tools/import/lib.mjs` `upsertDraft()`: the insert also takes optional `gender`, `rentMin`, `rentMax`, `food`, `amenities`, `ownerName`. Old callers (Places, OSM) are unchanged.
- Run: `cd tools/import && npm ci && node fetch.mjs <path>/hostels.jsonl --dry` (counts), then the same with `SUPABASE_DB_URL` set and without `--dry`.

## Not in the spec
- Reviews, menus, rate cards per sharing, owner social links: kept in the fetch file, not loaded (no draft-safe place for them yet).
- The 1,718 named places without a pin.
