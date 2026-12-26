import type { OfficeId } from "../ids.js";
import type { PartnerPayload } from "../schema/business.js";

export type ShareRecord = {
  officeId: OfficeId;
  officeName: string;
  origin: string;
  allowed: boolean;
  payload: PartnerPayload | null;
  requestText: string | null;
  at: string;
};

export class ShareLog {
  private readonly records: ShareRecord[] = [];

  add(record: ShareRecord): void {
    this.records.push(record);
  }

  list(): readonly ShareRecord[] {
    return this.records;
  }

  clear(): void {
    this.records.length = 0;
  }
}
