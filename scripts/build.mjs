import { prepareHostedMigrations } from "./migrations.mjs";
import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const client = await build({
  entryPoints: ["src/client/main.tsx"],
  outfile: "dist/client/app.js",
  platform: "browser",
  target: "es2022",
  bundle: true,
  format: "esm",
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  write: false,
});

function asset(extension) {
  const file = client.outputFiles.find((entry) => entry.path.endsWith(extension));
  if (!file) throw new Error("Client bundle missing " + extension);
  return file.text;
}

await build({
  stdin: {
    contents: [
      "import { createSiteWorker } from './src/site.ts';",
      "import { handleApi } from './src/server/api.ts';",
      "export default createSiteWorker(" +
        JSON.stringify({ javascript: asset(".js"), css: asset(".css") }) +
        ", handleApi);",
    ].join("\n"),
    resolveDir: process.cwd(),
    sourcefile: "worker-entry.js",
  },
  outfile: "dist/server/index.js",
  platform: "neutral",
  target: "es2022",
  format: "esm",
  bundle: true,
  minify: true,
});

await mkdir("dist/.openai", { recursive: true });
await writeFile("dist/.openai/hosting.json", await readFile(".openai/hosting.json"));

await prepareHostedMigrations();
