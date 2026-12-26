import * as esbuild from "esbuild";

const runtimeExternal = {
  name: "external-runtime",
  setup(build) {
    build.onResolve({ filter: /runtime\// }, (args) => ({ path: args.path, external: true }));
  },
};

const entries = [
  { in: "public/site.js", out: "public/site.bundle.js" },
  { in: "public/site-actions.js", out: "public/site-actions.bundle.js" },
  { in: "public/bridge/bridge-actions.js", out: "public/bridge/bridge-actions.bundle.js" },
];

for (const office of ["orc", "gra", "assembly", "ssnit"]) {
  entries.push(
    { in: `public/offices/${office}/site.js`, out: `public/offices/${office}/site.bundle.js` },
    { in: `public/offices/${office}/site-actions.js`, out: `public/offices/${office}/site-actions.bundle.js` },
    { in: `public/offices/${office}/bridge/bridge-actions.js`, out: `public/offices/${office}/bridge/bridge-actions.bundle.js` },
  );
}

for (const entry of entries) {
  await esbuild.build({
    entryPoints: [entry.in],
    bundle: true,
    format: "esm",
    outfile: entry.out,
    plugins: [runtimeExternal],
    absWorkingDir: process.cwd(),
    logLevel: "info",
  });
}
