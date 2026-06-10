import { contextBridge, ipcRenderer } from "electron";

type MenuActionPayload = {
  actionId: string;
  bubble?: string;
  label: string;
};

contextBridge.exposeInMainWorld("petApi", {
  getPetConfig: () => ipcRenderer.invoke("config:pet"),
  getMenuConfig: () => ipcRenderer.invoke("config:menu"),
  showContextMenu: () => ipcRenderer.send("pet:show-context-menu"),
  startDrag: (screenX: number, screenY: number) => ipcRenderer.send("pet:drag-start", { screenX, screenY }),
  moveDrag: (screenX: number, screenY: number) => ipcRenderer.send("pet:drag-move", { screenX, screenY }),
  endDrag: () => ipcRenderer.send("pet:drag-end"),
  onMenuAction: (callback: (payload: MenuActionPayload) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: MenuActionPayload) => callback(payload);
    ipcRenderer.on("pet:menu-action", listener);

    return () => {
      ipcRenderer.removeListener("pet:menu-action", listener);
    };
  }
});
