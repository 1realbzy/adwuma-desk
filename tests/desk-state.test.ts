import { describe, expect, it } from "vitest";
import { deskState, liveOfficeState } from "../src/ui/desk-state";

describe("shared desk state", () => {
  it("keeps one desk state object on globalThis for every bundle", () => {
    const root = globalThis as typeof globalThis & {
      __adwumaDeskState?: typeof deskState;
      __adwumaDeskStore?: { deskState: typeof deskState; liveOfficeState: typeof liveOfficeState };
    };
    expect(root.__adwumaDeskState).toBe(deskState);
    expect(root.__adwumaDeskStore?.deskState).toBe(deskState);
    expect(root.__adwumaDeskStore?.liveOfficeState).toBe(liveOfficeState);
  });
});
