export const UOM_OPTIONS = [
  'MT',
  'BOX',
  'BAG',
  'DRUM',
  'ROLL',
  'PCS',
  'LTR',
  'OTHER'
] as const;

export type UOM = typeof UOM_OPTIONS[number];
