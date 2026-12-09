import { DEFAULT_DOWNLOADS, DEFAULT_THEME } from "./theme";

/** DB-shaped demo content. Used by scripts/seed.ts and as the no-database fallback. */
export const DEMO_ALBUM = {
  title: "Papa turns three",
  slug: "papa-turns-three",
  description: "Three years of giggles, muddy boots and sleepy cuddles.",
  coverTitle: "Papa turns three",
  coverSubtitle: "June 2022 – June 2025",
  dedicationText:
    "To our little star,\nThree years ago the world got a little brighter. Every giggle, every wobbly step and every sleepy cuddle has filled these pages with love.\n— Mama & Papa",
  closingText:
    "Happy 3rd birthday\nHere's to every adventure still waiting for you.",
  theme: DEFAULT_THEME,
  downloadSettings: DEFAULT_DOWNLOADS,
  isPublished: true,
};

// width/height are stored per photo (layout is reserved before the image loads).
export const DEMO_PHOTOS: {
  n: number; caption: string; note: string; width: number; height: number;
  rotation: number | null; frameOverride: "polaroid" | "plain" | "rounded" | null;
}[] = [
  { n: 1, caption: "First day home", note: "So small, so perfect.", width: 1200, height: 900, rotation: null, frameOverride: null },
  { n: 2, caption: "Tiny toes", note: "", width: 900, height: 1200, rotation: null, frameOverride: null },
  { n: 3, caption: "Grandpa's lap", note: "Best seat in the house", width: 1200, height: 900, rotation: null, frameOverride: null },
  { n: 4, caption: "Bubbles in the garden", note: "Chasing every single one!", width: 1000, height: 1000, rotation: null, frameOverride: null },
  { n: 5, caption: "Muddy puddle adventure", note: "", width: 900, height: 1200, rotation: null, frameOverride: null },
  { n: 6, caption: "First birthday cake", note: "More on the face than in the mouth", width: 1200, height: 900, rotation: null, frameOverride: null },
  { n: 7, caption: "Park day", note: "", width: 1200, height: 900, rotation: null, frameOverride: null },
  { n: 8, caption: "Sunrise at the beach", note: "We woke up early for this", width: 900, height: 1200, rotation: null, frameOverride: null },
  { n: 9, caption: "Bedtime stories", note: "Again, again!", width: 1000, height: 1000, rotation: null, frameOverride: null },
];
