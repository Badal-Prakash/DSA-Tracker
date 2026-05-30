export const SHEET_SLUG_MAP = {
  a2z: "Striver A2Z",
  sde: "Striver SDE",
  core: "Striver Core",
  babbar: "Love Babbar",
} as const;

export type SheetType = keyof typeof SHEET_SLUG_MAP;

export const SHEET_LABEL_MAP: Record<SheetType, string> = {
  a2z: "A2Z Sheet",
  sde: "SDE Sheet",
  core: "Core Sheet",
  babbar: "Babbar Sheet",
};

export const SHEET_SLUG_LABEL_MAP: Record<string, string> = {
  [SHEET_SLUG_MAP.a2z]: SHEET_LABEL_MAP.a2z,
  [SHEET_SLUG_MAP.sde]: SHEET_LABEL_MAP.sde,
  [SHEET_SLUG_MAP.core]: SHEET_LABEL_MAP.core,
  [SHEET_SLUG_MAP.babbar]: SHEET_LABEL_MAP.babbar,
};

export function getSheetLabel(sheet: string) {
  return SHEET_SLUG_LABEL_MAP[sheet] ?? sheet;
}
