import type { OfficeId } from "../ids.js";

export type OfficeSite = {
  id: OfficeId;
  folder: string;
  network: string;
  frontMan: string;
  brand: string;
  title: string;
};

export const OFFICE_SITES: readonly OfficeSite[] = [
  {
    id: "orc",
    folder: "/offices/orc/",
    network: "orc_registrar",
    frontMan: "orc_clerk",
    brand: "ORC Registrar desk",
    title: "ORC Registrar desk",
  },
  {
    id: "gra",
    folder: "/offices/gra/",
    network: "gra_tin",
    frontMan: "gra_clerk",
    brand: "GRA TIN desk",
    title: "GRA TIN desk",
  },
  {
    id: "assembly",
    folder: "/offices/assembly/",
    network: "assembly_permit",
    frontMan: "assembly_clerk",
    brand: "District Assembly Permit desk",
    title: "District Assembly Permit desk",
  },
  {
    id: "ssnit",
    folder: "/offices/ssnit/",
    network: "ssnit_employer",
    frontMan: "ssnit_clerk",
    brand: "SSNIT employer desk",
    title: "SSNIT employer desk",
  },
];

export function officeSite(id: OfficeId): OfficeSite {
  const found = OFFICE_SITES.find((site) => site.id === id);
  if (!found) {
    throw new Error(`Unknown office: ${id}`);
  }
  return found;
}
