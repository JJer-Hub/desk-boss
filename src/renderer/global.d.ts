import type { MenuActionPayload, MenuConfig, PetConfig } from "../shared/types";

declare global {
  interface Window {
    petApi: {
      getPetConfig: () => Promise<PetConfig>;
      getMenuConfig: () => Promise<MenuConfig>;
      showContextMenu: () => void;
      startDrag: (screenX: number, screenY: number) => void;
      moveDrag: (screenX: number, screenY: number) => void;
      endDrag: () => void;
      onMenuAction: (callback: (payload: MenuActionPayload) => void) => () => void;
    };
  }
}

export {};
