# F33 · Rename Hostelzy → Ghonslo

| | |
|---|---|
| Asked by | Founder, 2026-11-29: "we need to rename it for sure" → picked **Ghonslo** |
| Why | "Hostelzy" is one letter from Hostelz.com (live hostel app since 2002); Google suggests "hostelz" for it |
| Meaning | ghonsla = a bird's nest, the safe home you come back to (Hindi / Urdu / Dakhni) |
| Domains | **.in only** (founder): ghonslo.in + ghonsla.in. Both had no DNS records on 2026-11-29 (hint, not proof) |
| Screens | None added or removed. Text changes on every screen that said "Hostelzy" |

## Rules
1. Users see **Ghonslo** everywhere: app name, in-app text, notifications, web pages, store listing, console.
2. Internal names stay (never shown, changing them adds risk): Firebase project `hostelzy`, Supabase project, Dart
   package `hostelzy` and class names (`HostelzyShell`…), DB names (`hz_code_seq`, `next_hz_code`), the `hostelzy://`
   link scheme, saved-state keys (`hostelzy.state.v…`, so nobody loses their saved data), repo and folder names.
3. New codes start **`GN-`**: enquiry / hold `GN-5123`, partner `GN-PART-7`, invoice `GN-INV-1101`. Old `HZ-` codes stay
   valid: rows are not changed, the app and the `r/` page accept both, Fair Play matches by phone.
4. Android app id `app.hostelzy.hostelzy` → **`in.ghonslo.app`** (demo `in.ghonslo.app.demo`) **before the first Play
   Store upload**. It can never change after that.
5. Web: **ghonslo.in** once bought. Old `farhath.me/hostelzy/app/…` links keep working (redirect).
6. Logo: the "H made of beds" mark no longer fits. Brand chat makes a nest mark; B3-a2 stays until then.

## Build
| Part | State |
|---|---|
| A. Visible text | ✅ on `feature/f33-rename-ghonslo`: word "Hostelzy" → "Ghonslo" in `hostelzy/lib`, `test`, `web`, `android` (app label), `ios` (display name), `app/`, `supabase/functions`, `supabase/migrations` (error and notification text; the bundle replays them), `supabase/tests`, `tools/`, `docs/brand/play-store.md`, `app-assets.md`. `docs/sql/run-all-pending.sql` + `full-schema.sql` rebuilt |
| B. Codes | ✅ same branch: migration `20261129100000_f33_ghonslo_codes.sql` (`next_hz_code`, `issue_invoices`), `f28_add_hostels.sql` partner code, sample data `GN-`, `links.dart` + `app/r/` accept `HZ-` and `GN-`, SQL tests expect `GN-` |
| C. App id | ⏳ waits for FOUNDER-TODO 0f (new `google-services.json`). Then: `build.gradle.kts` `namespace` + `applicationId`, move `MainActivity.kt`, CI keystore secrets unchanged |
| D. Web domain | ⏳ waits for FOUNDER-TODO 0g (ghonslo.in bought + DNS). Then: `CNAME`, `lib/app_config.dart` web address (one line), 38 `farhath.me/hostelzy` links, redirect pages, privacy / delete-account URLs in `play-store.md` |
| E. Logo + icons | ⏳ Brand chat (nest mark) → `docs/brand/make_logo.py` → launcher icons, `ic_stat_*` |
| F. Canvas | ⏳ Design chat: every board that says "Hostelzy" (canvas v27), brand guide artifact |

Not run on this laptop (no Flutter, no Postgres, Node without TypeScript): `flutter analyze`, `flutter test`, SQL tests,
function tests. CI runs them on push. `tools/import` tests pass.

## Not in the spec
- Docs history (DECISIONS log, feature files, chats) keeps the old name where it describes the past.
- Dev-only text (READMEs, `analysis_options.yaml`, code comments outside user text) still says Hostelzy.
