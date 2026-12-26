export type RunState =
  | { status: "idle" }
  | { status: "thinking" }
  | { status: "calling_tool"; tool: string }
  | { status: "awaiting_consent"; officeId: string }
  | { status: "awaiting_confirmation"; action: string }
  | { status: "done" }
  | { status: "failed"; reason: string };

export type ActionEffect = "read" | "write" | "irreversible";

export type TraceEvent =
  | { type: "consent"; officeId: string; allowed: boolean }
  | { type: "partner_request"; officeId: string; payload: string }
  | { type: "verify"; itemId: string; verdict: string }
  | { type: "confirm"; action: string; accepted: boolean }
  | { type: "error"; message: string };

export function assertNever(value: never): never {
  throw new Error(`Unhandled variant: ${String(value)}`);
}
