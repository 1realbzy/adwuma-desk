import type { BusinessProfile, PrivateVisitor } from "../schema/business.js";
import type { RequirementsFile } from "../schema/requirements.js";
import type { RegistrationPlan } from "../domain/plan.js";
import { ShareLog } from "../domain/share-log.js";
import type { OfficeId } from "../ids.js";

export type DeskState = {
  profile: BusinessProfile | null;
  visitor: PrivateVisitor;
  requirements: Partial<Record<OfficeId, RequirementsFile>>;
  consents: Partial<Record<OfficeId, boolean>>;
  plan: RegistrationPlan | null;
  shareLog: ShareLog;
  demoStarted: boolean;
};

export const deskState: DeskState = {
  profile: null,
  visitor: {},
  requirements: {},
  consents: {},
  plan: null,
  shareLog: new ShareLog(),
  demoStarted: false,
};
