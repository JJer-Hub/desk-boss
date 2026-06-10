import { cp, mkdir, rename, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { tmpdir } from "node:os";

const root = process.cwd();
const releaseDir = path.join(root, "release", "win-unpacked");
const resourcesDir = path.join(releaseDir, "resources");
const asarPath = path.join(resourcesDir, "app.asar");
const disabledAsarPath = path.join(resourcesDir, "app.asar.disabled");
const unpackedAppDir = path.join(resourcesDir, "app");
const builderCommand = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "electron-builder.cmd" : "electron-builder"
);

const run = (command, args, env = process.env) =>
  new Promise((resolve, reject) => {
    const isWindowsCommand = process.platform === "win32" && command.endsWith(".cmd");
    const child = spawn(isWindowsCommand ? "cmd.exe" : command, isWindowsCommand ? ["/d", "/s", "/c", command, ...args] : args, {
      cwd: root,
      env,
      stdio: "inherit",
      shell: false
    });

    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${command} ${args.join(" ")} exited with code ${code ?? "null"}`));
    });
  });

if (!existsSync(path.join(releaseDir, "Desk Boss.exe"))) {
  await run(builderCommand, ["--win", "dir", "--publish", "never"]);
} else {
  await mkdir(resourcesDir, { recursive: true });
}

const stage = path.join(tmpdir(), `desk-boss-app-${Date.now()}`);
await mkdir(stage, { recursive: true });
await cp(path.join(root, "dist"), path.join(stage, "dist"), { recursive: true });
await cp(path.join(root, "dist-electron"), path.join(stage, "dist-electron"), { recursive: true });
await cp(path.join(root, "package.json"), path.join(stage, "package.json"));

if (existsSync(asarPath)) {
  await rm(disabledAsarPath, { force: true });
  await rename(asarPath, disabledAsarPath);
}

await rm(unpackedAppDir, { recursive: true, force: true });
await cp(stage, unpackedAppDir, { recursive: true });
await rm(stage, { recursive: true, force: true });

console.log(`Updated ${unpackedAppDir}`);
