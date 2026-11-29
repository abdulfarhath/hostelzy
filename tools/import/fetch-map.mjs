// F32: one row of the data fetch's hostels.jsonl → the draft that upsertDraft()
// takes. Pure (no database, no files), so test.mjs can check it.
// The fetch file is never committed: it holds owner phone numbers and this
// repo is public. See docs/features/F32-fetch-import.md.
import { areaOf, inHyderabad, phone10 } from './lib.mjs';

/** Fetch amenity keys → the app's chips (data/onboarding.dart amenityList). Others are dropped. */
export const AMENITY = { wifi: 'Wi-Fi', lift: 'Lift', washer: 'Washing machine', geyser: 'Hot water' };

const GENDERS = ['Men', 'Women', 'Co-living'];

/** A rent the console would accept (list_draft: 1,000–1,00,000, min ≤ max); else both null. */
export function rentRange(min, max) {
  const a = Number.isInteger(min) ? min : null, b = Number.isInteger(max) ? max : a;
  if (a === null || a < 1000 || b < a || b > 100000) return [null, null];
  return [a, b];
}

/** The id upsertDraft dedupes on: Google place id, "osm:w123", or "hz:<fetch key>". */
export function placeIdOf(r) {
  if (r.place_id) return r.place_id;
  if (r.osm_id) return `osm:${r.osm_id}`;
  return `hz:${r.key}`;
}

/** Which source value the row gets (hostels_source_check allows these only). */
export const sourceOf = (r) => (r.place_id ? 'places' : r.osm_id ? 'osm' : 'web');

/**
 * Returns { draft } or { skip: reason }.
 * Reasons: 'ad' (portal ad, no name), 'no_pin', 'outside', 'closed', 'not_pg', 'no_name'.
 */
export function fromFetch(r) {
  if (r.listing_only) return { skip: 'ad' };
  const name = String(r.name ?? '').trim();
  if (name.length < 3) return { skip: 'no_name' };
  if (!Number.isFinite(r.lat) || !Number.isFinite(r.lng)) return { skip: 'no_pin' };
  if (!inHyderabad(r.lat, r.lng)) return { skip: 'outside' };
  if (r.business_status && r.business_status !== 'operational') return { skip: 'closed' };
  if (r.kind === 'backpacker') return { skip: 'not_pg' };
  const phone = (r.phones ?? []).map((p) => phone10(p.number)).find(Boolean) ?? '';
  const [rentMin, rentMax] = rentRange(r.rent_min, r.rent_max);
  const amenities = [...new Set((r.amenities ?? []).map((a) => AMENITY[a]).filter(Boolean))];
  return {
    draft: {
      placeId: placeIdOf(r),
      source: sourceOf(r),
      name: name.slice(0, 80),
      lat: r.lat, lng: r.lng,
      area: areaOf(r.lat, r.lng) || r.area || '',
      address: r.address ?? '',
      phone,
      photos: [],                      // portal photo links are not hot-linked (F32 rule)
      gender: GENDERS.includes(r.gender) ? r.gender : null,
      rentMin, rentMax,
      food: r.food === true,
      amenities,
      ownerName: String(r.owner_first_name ?? '').trim(),
      launchZone: r.launch_zone === true,
    },
  };
}
