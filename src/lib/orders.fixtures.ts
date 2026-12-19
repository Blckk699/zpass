// Shared fixtures for #2 unit tests: an in-memory DB with one organizer and one offer of each type.
import { openDb, type DB } from "../db";
import { offers, organizers } from "../db/schema";

export const ORG = "org1";
export const EVENT = "e".repeat(32);
export const COURSE = "c".repeat(32);
export const FUND = "f".repeat(32);

export function seededDb(opts: { capacity?: number } = {}): DB {
  const db = openDb(":memory:");
  db.insert(organizers)
    .values({ id: ORG, profileName: "Org", ufvk: "uviewtest1x", birthday: 1, zecdWallet: "org-w", createdAt: 0 })
    .run();
  db.insert(offers)
    .values([
      { id: EVENT, organizerId: ORG, type: "event", slug: "ev", title: "Meetup", priceKzt: 5000, capacity: opts.capacity ?? 50, createdAt: 0 },
      { id: COURSE, organizerId: ORG, type: "course", slug: "co", title: "Course", priceKzt: 3000, createdAt: 0 },
      { id: FUND, organizerId: ORG, type: "fundraiser", slug: "fu", title: "Fund", goalKzt: 200000, createdAt: 0 },
    ])
    .run();
  return db;
}
