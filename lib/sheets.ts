export const SHEET_SLUG_MAP = {
  a2z: "a2z-sheet",
  sde: "sde-sheet",
  core: "core-sheet",
} as const;

export type SheetType = keyof typeof SHEET_SLUG_MAP;
