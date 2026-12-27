import type { BusinessProfile, PrivateVisitor } from "../schema/business.js";
import type { RequirementsFile } from "../schema/requirements.js";
import type { RegistrationPlan } from "../domain/plan.js";
import { ShareLog } from "../domain/share-log.js";
import type { OfficeId } from "../ids.js";

export type OfficeVisualState = "idle" | "active" | "checked" | "declined";

export type DeskState = {
  profile: BusinessProfile | null;
  visitor: PrivateVisitor;
  requirements: Partial<Record<OfficeId, RequirementsFile>>;
  consents: Partial<Record<OfficeId, boolean>>;
  plan: RegistrationPlan | null;
  shareLog: ShareLog;
  demoStarted: boolean;
};

type SharedDeskStore = {
  deskState: DeskState;
  liveOfficeState: Partial<Record<OfficeId, OfficeVisualState>>;
};

type DeskGlobal = typeof globalThis & {
  __adwumaDeskState?: DeskState;
  __adwumaDeskStore?: SharedDeskStore;
};

function createDeskState(): DeskState {
  return {
    profile: null,
    visitor: {},
    requirements: {},
    consents: {},
    plan: null,
    shareLog: new ShareLog(),
    demoStarted: false,
  };
}

function sharedDeskStore(): SharedDeskStore {
  const root = globalThis as DeskGlobal;
  if (!root.__adwumaDeskStore) {
    const deskState = root.__adwumaDeskState ?? createDeskState();
    root.__adwumaDeskState = deskState;
    root.__adwumaDeskStore = {
      deskState,
      liveOfficeState: {},
    };
  }
  root.__adwumaDeskState = root.__adwumaDeskStore.deskState;
  return root.__adwumaDeskStore;
}

const shared = sharedDeskStore();

export const deskState: DeskState = shared.deskState;
export const liveOfficeState: Partial<Record<OfficeId, OfficeVisualState>> = shared.liveOfficeState;
