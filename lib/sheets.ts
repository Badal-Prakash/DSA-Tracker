export const SHEET_SLUG_MAP = {
  a2z: "a2z-sheet",
  sde: "sde-sheet",
  core: "core-sheet",
} as const;

export type SheetType = keyof typeof SHEET_SLUG_MAP;

export const SHEET_LABEL_MAP: Record<SheetType, string> = {
  a2z: "A2Z Sheet",
  sde: "SDE Sheet",
  core: "Core Sheet",
};

export const SHEET_SLUG_LABEL_MAP: Record<string, string> = {
  [SHEET_SLUG_MAP.a2z]: SHEET_LABEL_MAP.a2z,
  [SHEET_SLUG_MAP.sde]: SHEET_LABEL_MAP.sde,
  [SHEET_SLUG_MAP.core]: SHEET_LABEL_MAP.core,
};

export function getSheetLabel(sheet: string) {
  return SHEET_SLUG_LABEL_MAP[sheet] ?? sheet;
}
