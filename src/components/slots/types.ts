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
  minConf: number;
  organizerId: string;
};
