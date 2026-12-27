#!/usr/bin/env node
// Official Stage 1 entry point. The checker itself lives with the vendored challenge files.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const checker = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../vendor/conformance/check_site.mjs");
const child = spawn(process.execPath, [checker, ...process.argv.slice(2)], { stdio: "inherit" });

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
