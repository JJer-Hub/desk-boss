import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const distDir = path.join(root, "dist");
const assetsDir = path.join(distDir, "assets");

await rm(distDir, { recursive: true, force: true });
await mkdir(assetsDir, { recursive: true });

const sourcePath = path.join(root, "src", "renderer", "main.ts");
const cssPath = path.join(root, "src", "renderer", "styles.css");
const source = await readFile(sourcePath, "utf-8");
const jsSource = source
  .split(/\r?\n/)
  .filter((line) => !line.startsWith("import type ") && line.trim() !== 'import "./styles.css";')
  .join("\n");

const compiled = ts.transpileModule(jsSource, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ES2022,
    strict: true
  },
  fileName: sourcePath
});

await writeFile(path.join(assetsDir, "index.js"), compiled.outputText, "utf-8");
await cp(cssPath, path.join(assetsDir, "index.css"));
await cp(path.join(root, "public", "assets"), path.join(distDir, "assets"), { recursive: true });
await cp(path.join(root, "public", "config"), path.join(distDir, "config"), { recursive: true });
await writeFile(
  path.join(distDir, "index.html"),
  `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Desk Boss</title>
    <link rel="stylesheet" href="./assets/index.css" />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./assets/index.js"></script>
  </body>
</html>
`,
  "utf-8"
);

console.log(`Built fallback renderer in ${distDir}`);
