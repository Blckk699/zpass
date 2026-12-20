import type { OfferType } from "@/db/schema";

/** Public view of an offer. Never contains checkerToken or content fields. */
export type OfferPublic = {
  id: string;
  slug: string;
  type: OfferType;
  title: string;
  descriptionMd: string;
  priceKzt: number | null;
  goalKzt: number | null;
  capacity: number | null;
  startsAt: number | null;
  /** Where an event happens (optional). */
  venue: string | null;
  /** Memberships (#41): days a paid pass stays valid; null for one-off offers. */
  validityDays: number | null;
  minConf: number;
  organizerId: string;
};
