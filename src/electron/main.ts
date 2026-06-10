import { app, BrowserWindow, ipcMain, Menu, screen } from "electron";
import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

type MenuAction =
  | {
      label: string;
      actionId: string;
      bubble?: string;
      type: "action";
    }
  | {
      label: string;
      type: "quit";
    };

type MenuConfig = {
  items: MenuAction[];
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = Boolean(process.env.VITE_DEV_SERVER_URL);
const logPath = path.join(process.cwd(), "desk-boss-debug.log");

let mainWindow: BrowserWindow | null = null;
let dragState:
  | {
      startMouseX: number;
      startMouseY: number;
      startWindowX: number;
      startWindowY: number;
    }
  | null = null;

const log = (message: string) => {
  appendFileSync(logPath, `[${new Date().toISOString()}] ${message}\n`, "utf-8");
};

process.on("uncaughtException", (error) => {
  log(`uncaughtException: ${error.stack ?? error.message}`);
});

process.on("unhandledRejection", (reason) => {
  log(`unhandledRejection: ${String(reason)}`);
});

const showPetContextMenu = (senderWindow: BrowserWindow) => {
  const config = readJsonConfig<MenuConfig>("menu.config.json");

  const menu = Menu.buildFromTemplate(
    config.items.map((item) => ({
      label: item.label,
      click: () => {
        if (item.type === "quit") {
          app.quit();
          return;
        }

        senderWindow.webContents.send("pet:menu-action", {
          actionId: item.actionId,
          bubble: item.bubble,
          label: item.label
        });
      }
    }))
  );

  menu.popup({ window: senderWindow });
};

const configPath = (fileName: string) => {
  if (isDev) {
    return path.join(process.cwd(), "public", "config", fileName);
  }

  return path.join(app.getAppPath(), "dist", "config", fileName);
};

const readJsonConfig = <T>(fileName: string): T => {
  const raw = readFileSync(configPath(fileName), "utf-8");
  return JSON.parse(raw) as T;
};

const createWindow = async () => {
  log(`start appPath=${app.getAppPath()} cwd=${process.cwd()} isDev=${isDev}`);
  const display = screen.getPrimaryDisplay();
  const width = 280;
  const height = 280;
  const margin = 36;
  const x = Math.round(display.workArea.x + display.workArea.width - width - margin);
  const y = Math.round(display.workArea.y + display.workArea.height - height - margin);

  mainWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.setAlwaysOnTop(true, "screen-saver");
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.on("closed", () => {
    log("mainWindow closed");
    mainWindow = null;
  });
  mainWindow.webContents.on("did-finish-load", () => log("renderer did-finish-load"));
  mainWindow.webContents.on("did-fail-load", (_event, code, description, url) => {
    log(`renderer did-fail-load code=${code} description=${description} url=${url}`);
  });
  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    log(`render-process-gone reason=${details.reason} exitCode=${details.exitCode}`);
  });
  mainWindow.webContents.on("console-message", (_event, level, message) => {
    if (level >= 2) {
      log(`renderer console level=${level} message=${message}`);
    }
  });
  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    const indexPath = path.join(app.getAppPath(), "dist", "index.html");
    await mainWindow.loadURL(pathToFileURL(indexPath).toString());
  }
};

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  log("window-all-closed");
  app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    void createWindow();
  }
});

ipcMain.handle("config:pet", () => readJsonConfig("pet.config.json"));
ipcMain.handle("config:menu", () => readJsonConfig("menu.config.json"));

ipcMain.on("pet:drag-start", (event, payload: { screenX: number; screenY: number }) => {
  const senderWindow = BrowserWindow.fromWebContents(event.sender);

  if (!senderWindow) {
    return;
  }

  const [startWindowX, startWindowY] = senderWindow.getPosition();
  dragState = {
    startMouseX: payload.screenX,
    startMouseY: payload.screenY,
    startWindowX,
    startWindowY
  };
});

ipcMain.on("pet:drag-move", (event, payload: { screenX: number; screenY: number }) => {
  const senderWindow = BrowserWindow.fromWebContents(event.sender);

  if (!senderWindow || !dragState) {
    return;
  }

  const nextX = dragState.startWindowX + Math.round(payload.screenX - dragState.startMouseX);
  const nextY = dragState.startWindowY + Math.round(payload.screenY - dragState.startMouseY);
  senderWindow.setPosition(nextX, nextY, false);
});

ipcMain.on("pet:drag-end", () => {
  dragState = null;
});

ipcMain.on("pet:show-context-menu", (event) => {
  const senderWindow = BrowserWindow.fromWebContents(event.sender);

  if (!senderWindow) {
    return;
  }

  showPetContextMenu(senderWindow);
});
