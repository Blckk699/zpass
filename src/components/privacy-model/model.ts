// The privacy-model page (/privacy-model): which parties, flow steps and limits it lists, in order.
// The words live in messages/<locale>/privacyModel.json under the same keys.

export const INTRO = ["key", "watch", "direct"] as const;
export const PARTIES = ["buyer", "organizer", "service", "checker", "public", "chain", "telegram"] as const;
export const STEPS = ["key", "request", "pay", "sync", "pass", "check"] as const;
export const LIMITS = ["testnet", "link", "telegram", "backup", "feed", "ufvk", "retention"] as const;

export type Party = (typeof PARTIES)[number];
export type Step = (typeof STEPS)[number];

export interface PartyText {
  role: string;
  tag: string;
  sees: string[];
  notSees: string[];
  why: string;
}

export interface StepText {
  chip: string;
  title: string;
  body: string;
  learns: { who: string; what: string }[];
}

export const GITHUB_URL = "https://github.com/Blckk699/zpass";
