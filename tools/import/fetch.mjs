// F32: the 2026-11-23 data fetch (hostels.jsonl) → draft hostels for
// console › Listed › To call. Run on the founder's laptop, never in CI: the
// fetch file holds owner phone numbers and this repo is public.
//
//   node fetch.mjs <path/to/hostels.jsonl> [--dry] [--zone] [--limit N]
//     --dry     count only, no database (also the default without SUPABASE_DB_URL)
//     --zone    launch zone only (Madhapur · Hitech City · Kondapur · Gachibowli)
//     --limit N stop after N rows that would be written
//
// Rules:
//  - new place          → upsertDraft(): draft, deduped by place id and by name within 150 m
//  - place already here → only empty fields of a DRAFT are filled (rent hint, food,
//                         amenities, owner first name, phone hint). A human's edits and
//                         Google photo refs are never overwritten; listed / live rows are not touched.
//  - rent stays a hint: rent_confirmed_at is never set, so tenants see "Rent on request".
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { fromFetch } from './fetch-map.mjs';
import { log, upsertDraft } from './lib.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
const flag = (f) => args.includes(f);
const limitAt = args.indexOf('--limit');
const LIMIT = limitAt >= 0 ? Number(args[limitAt + 1]) || 0 : 0;
if (!file) {
  console.log('Usage: node fetch.mjs <path/to/hostels.jsonl> [--dry] [--zone] [--limit N]');
  process.exit(2);
}
const DRY = flag('--dry') || !process.env.SUPABASE_DB_URL;

const n = { rows: 0, new: 0, dup: 0, filled: 0, untouched: 0, skip: 0, zone_out: 0 };
const why = {};
const by = { places: 0, osm: 0, web: 0, phone: 0, rent: 0, gender: 0, zone: 0 };

let client = null, known = new Set();
if (!DRY) {
  const { connect } = await import('./lib.mjs');
  client = await connect();
  const { rows } = await client.query('select place_id from public.hostels where place_id is not null');
  known = new Set(rows.map((r) => r.place_id));
  log(`${known.size} hostels with a place id already in the database`);
}

async function fillEmpty(d) {
  const r = await client.query(
    `update public.hostels set
       rent_min = coalesce(rent_min, $2), rent_max = coalesce(rent_max, $3),
       food = food or $4,
       amenities = case when amenities = '{}' then $5 else amenities end,
       owner_name = case when owner_name = '' then $6 else owner_name end,
       owner_phone_hint = case when owner_phone_hint = '' then $7 else owner_phone_hint end,
       source_seen_at = now()
     where place_id = $1 and status = 'draft' and removed_at is null
     returning id`,
    [d.placeId, d.rentMin, d.rentMax, d.food, d.amenities, d.ownerName.slice(0, 40), d.phone]);
  return r.rows.length ? 'filled' : 'untouched';
}

try {
  const lines = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.trim()) continue;
    n.rows++;
    const { draft: d, skip } = fromFetch(JSON.parse(line));
    if (skip) { n.skip++; why[skip] = (why[skip] ?? 0) + 1; continue; }
    if (flag('--zone') && !d.launchZone) { n.zone_out++; continue; }
    by[d.source]++; if (d.phone) by.phone++; if (d.rentMin) by.rent++; if (d.gender) by.gender++; if (d.launchZone) by.zone++;
    if (!DRY) {
      const r = known.has(d.placeId) ? await fillEmpty(d) : await upsertDraft(client, d);
      if (r === 'skip') { n.skip++; why.db_skip = (why.db_skip ?? 0) + 1; }
      else n[r]++;
      known.add(d.placeId);
      if ((n.new + n.dup + n.filled) % 500 === 0) log(`${n.new} new · ${n.dup} matched by name · ${n.filled} filled`);
    }
    const written = by.places + by.osm + by.web;
    if (LIMIT && written >= LIMIT) break;
  }
  const kept = by.places + by.osm + by.web;
  log(`${DRY ? 'DRY RUN (nothing written)' : 'Done'}: ${n.rows} rows read, ${kept} kept, ${n.skip} skipped ${JSON.stringify(why)}` +
      (flag('--zone') ? `, ${n.zone_out} outside the launch zone` : ''));
  log(`Kept: ${by.places} Google · ${by.osm} OSM · ${by.web} portals/web · ${by.phone} with phone · ${by.rent} with rent hint · ` +
      `${by.gender} with gender · ${by.zone} in launch zone`);
  if (!DRY) log(`Database: ${n.new} new drafts, ${n.dup} matched an existing hostel by name, ${n.filled} drafts filled, ${n.untouched} not changed (listed / live / removed)`);
} catch (e) {
  console.error('Fetch import stopped:', e.message);
  process.exitCode = 1;
} finally {
  if (client) await client.end();
}
