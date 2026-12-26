export type OfficeId = "orc" | "gra" | "assembly" | "ssnit";

export type ItemId = string & { readonly __brand: "ItemId" };
export type SourceId = string & { readonly __brand: "SourceId" };
export type NetworkName = string & { readonly __brand: "NetworkName" };

export function itemId(value: string): ItemId {
  return value as ItemId;
}

export function sourceId(value: string): SourceId {
  return value as SourceId;
}

export function networkName(value: string): NetworkName {
  return value as NetworkName;
}

export const OFFICE_IDS: readonly OfficeId[] = ["orc", "gra", "assembly", "ssnit"];

export function isOfficeId(value: string): value is OfficeId {
  return (OFFICE_IDS as readonly string[]).includes(value);
}
