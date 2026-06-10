import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import http from "node:http";
import path from "node:path";

const rendererUrl = "http://127.0.0.1:5173";
const command = process.platform === "win32" ? "npm.cmd" : "npm";
const fallbackElectronPath = path.join(process.cwd(), "release", "win-unpacked", "Desk Boss.exe");

const resolveElectronPath = async () => {
  try {
    const electronModule = await import("electron");
    return electronModule.default;
  } catch (error) {
    if (process.platform === "win32" && existsSync(fallbackElectronPath)) {
      console.warn("Local electron package is not runnable; falling back to release/win-unpacked/Desk Boss.exe.");
      return fallbackElectronPath;
    }

    throw error;
  }
};

const renderer = spawn(command, ["run", "dev:renderer"], {
  stdio: "inherit",
  shell: false
});

let electronProcess;

const waitForRenderer = () =>
  new Promise((resolve, reject) => {
    const deadline = Date.now() + 30_000;

    const check = () => {
      const request = http.get(rendererUrl, (response) => {
        response.resume();
        resolve();
      });

      request.on("error", () => {
        if (Date.now() > deadline) {
          reject(new Error("Timed out waiting for the Vite dev server."));
          return;
        }

        setTimeout(check, 250);
      });
    };

    check();
  });

try {
  await waitForRenderer();
  const electronPath = await resolveElectronPath();

  electronProcess = spawn(electronPath, ["."], {
    stdio: "inherit",
    shell: false,
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: rendererUrl
    }
  });

  electronProcess.on("exit", (code) => {
    renderer.kill();
    process.exit(code ?? 0);
  });
} catch (error) {
  renderer.kill();
  console.error(error);
  process.exit(1);
}

process.on("SIGINT", () => {
  electronProcess?.kill();
  renderer.kill();
  process.exit(0);
});
