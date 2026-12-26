import { spawn } from "node:child_process";
import path from "node:path";

const checker = path.resolve("vendor/conformance/check_site.mjs");
const sites = [
  "http://127.0.0.1:3000/",
  "http://127.0.0.1:3000/offices/orc/",
  "http://127.0.0.1:3000/offices/gra/",
  "http://127.0.0.1:3000/offices/assembly/",
  "http://127.0.0.1:3000/offices/ssnit/",
];

function run(url) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [checker, url, "--local-site", "--scripted-only"],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    let out = "";
    child.stdout.on("data", (chunk) => {
      out += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      out += chunk.toString();
    });
    child.on("close", (code) => resolve({ url, code, out }));
  });
}

const results = [];
for (const url of sites) {
  results.push(await run(url));
}

for (const result of results) {
  console.log(`\n===== ${result.url} (exit ${result.code}) =====\n`);
  console.log(result.out);
}

const failed = results.filter((result) => result.code !== 0);
process.exit(failed.length === 0 ? 0 : 1);
