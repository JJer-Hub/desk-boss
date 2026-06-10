import type { MenuActionPayload, PetAction, PetConfig, RandomEvent } from "../shared/types";
import "./styles.css";

type PetState = {
  config: PetConfig;
  actions: Map<string, PetAction>;
  currentAction: PetAction;
  frame: number;
  frameTimerId: number | null;
  actionTimerId: number | null;
  randomTimerId: number | null;
  isMenuActionActive: boolean;
};

const SPRITE_DISPLAY_SCALE = 0.5;

const appElement = document.querySelector<HTMLDivElement>("#app");

if (!appElement) {
  throw new Error("Missing #app element.");
}

appElement.innerHTML = `
  <main class="desk-boss" aria-label="Desk Boss desktop pet">
    <div class="bubble" data-visible="false"></div>
    <button class="pet-hitbox" type="button" aria-label="Desk Boss" title="Drag with left mouse button, open menu with right mouse button">
      <span class="pet-sprite">
        <canvas class="pet-canvas" width="314" height="314"></canvas>
      </span>
    </button>
  </main>
`;

const bubbleElement = document.querySelector<HTMLDivElement>(".bubble");
const petElement = document.querySelector<HTMLButtonElement>(".pet-hitbox");
const spriteElement = document.querySelector<HTMLSpanElement>(".pet-sprite");
const spriteCanvas = document.querySelector<HTMLCanvasElement>(".pet-canvas");

if (!bubbleElement || !petElement || !spriteElement || !spriteCanvas) {
  throw new Error("Missing pet UI elements.");
}

const spriteContext = spriteCanvas.getContext("2d");
const spriteImages = new Map<string, HTMLImageElement>();

if (!spriteContext) {
  throw new Error("Could not create sprite canvas context.");
}

const assetUrl = (sprite: string) => new URL(sprite, window.location.href).href;

const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const pickOne = <T>(items: T[]): T | undefined => {
  if (items.length === 0) {
    return undefined;
  }

  return items[randomInt(0, items.length - 1)];
};

const pickWeightedEvent = (events: RandomEvent[]) => {
  const totalWeight = events.reduce((total, event) => total + Math.max(0, event.weight), 0);

  if (totalWeight <= 0) {
    return undefined;
  }

  let cursor = Math.random() * totalWeight;

  for (const event of events) {
    cursor -= Math.max(0, event.weight);

    if (cursor <= 0) {
      return event;
    }
  }

  return events.at(-1);
};

const setBubble = (text?: string, durationMs = 3600) => {
  if (!text) {
    bubbleElement.textContent = "";
    bubbleElement.dataset.visible = "false";
    return;
  }

  bubbleElement.textContent = text;
  bubbleElement.dataset.visible = "true";

  window.setTimeout(() => {
    if (bubbleElement.textContent === text) {
      setBubble();
    }
  }, durationMs);
};

const updateSpriteFrame = (state: PetState) => {
  const { currentAction, frame } = state;
  const nextUrl = assetUrl(currentAction.sprite);
  const displayWidth = Math.round(currentAction.frameWidth * SPRITE_DISPLAY_SCALE);
  const displayHeight = Math.round(currentAction.frameHeight * SPRITE_DISPLAY_SCALE);

  spriteElement.style.width = `${displayWidth}px`;
  spriteElement.style.height = `${displayHeight}px`;
  spriteCanvas.width = currentAction.frameWidth;
  spriteCanvas.height = currentAction.frameHeight;
  spriteCanvas.style.width = `${displayWidth}px`;
  spriteCanvas.style.height = `${displayHeight}px`;

  const existingImage = spriteImages.get(nextUrl);

  if (existingImage?.complete && existingImage.naturalWidth > 0) {
    const sourceX = Math.min(frame * currentAction.frameWidth, existingImage.naturalWidth - currentAction.frameWidth);
    spriteContext.imageSmoothingEnabled = false;
    spriteContext.clearRect(0, 0, currentAction.frameWidth, currentAction.frameHeight);
    spriteContext.drawImage(
      existingImage,
      sourceX,
      0,
      currentAction.frameWidth,
      currentAction.frameHeight,
      0,
      0,
      currentAction.frameWidth,
      currentAction.frameHeight
    );
    return;
  }

  const image = existingImage ?? new Image();
  spriteImages.set(nextUrl, image);
  image.onload = () => updateSpriteFrame(state);
  image.onerror = () => setBubble(`Image failed to load: ${currentAction.sprite}`, 8000);
  image.src = nextUrl;
};

const clearFrameTimer = (state: PetState) => {
  if (state.frameTimerId !== null) {
    window.clearInterval(state.frameTimerId);
    state.frameTimerId = null;
  }
};

const clearActionTimer = (state: PetState) => {
  if (state.actionTimerId !== null) {
    window.clearTimeout(state.actionTimerId);
    state.actionTimerId = null;
  }
};

const startFrameLoop = (state: PetState) => {
  clearFrameTimer(state);

  if (state.currentAction.frames <= 1 || state.currentAction.fps <= 0) {
    return;
  }

  const frameDuration = Math.max(60, Math.round(1000 / state.currentAction.fps));

  state.frameTimerId = window.setInterval(() => {
    const nextFrame = state.frame + 1;

    if (nextFrame >= state.currentAction.frames) {
      state.frame = state.currentAction.loop ? 0 : state.currentAction.frames - 1;
    } else {
      state.frame = nextFrame;
    }

    updateSpriteFrame(state);
  }, frameDuration);
};

const playAction = (state: PetState, actionId: string, bubble?: string, source: "random" | "menu" = "random") => {
  const action = state.actions.get(actionId);

  if (!action) {
    console.warn(`Unknown pet action: ${actionId}`);
    return;
  }

  clearActionTimer(state);
  state.currentAction = action;
  state.frame = 0;
  state.isMenuActionActive = source === "menu";
  updateSpriteFrame(state);
  startFrameLoop(state);
  setBubble(bubble ?? pickOne(action.bubbles));

  if (!action.loop && action.durationMs > 0) {
    state.actionTimerId = window.setTimeout(() => {
      const defaultAction = state.actions.get(state.config.defaultActionId) ?? action;
      state.currentAction = defaultAction;
      state.frame = 0;
      state.isMenuActionActive = false;
      updateSpriteFrame(state);
      startFrameLoop(state);
    }, action.durationMs);
  } else {
    state.isMenuActionActive = false;
  }
};

const scheduleRandomEvent = (state: PetState) => {
  if (state.randomTimerId !== null) {
    window.clearTimeout(state.randomTimerId);
  }

  const delay = randomInt(state.config.randomIntervalMs.min, state.config.randomIntervalMs.max);

  state.randomTimerId = window.setTimeout(() => {
    if (!state.isMenuActionActive) {
      const event = pickWeightedEvent(state.config.randomEvents);

      if (event) {
        playAction(state, event.actionId, pickOne(event.bubblePool), "random");
      }
    }

    scheduleRandomEvent(state);
  }, delay);
};

const handleMenuAction = (state: PetState, payload: MenuActionPayload) => {
  playAction(state, payload.actionId, payload.bubble, "menu");
};

let activeDragPointerId: number | null = null;

const isInsideRenderedSprite = (event: PointerEvent | MouseEvent) => {
  const rect = spriteCanvas.getBoundingClientRect();

  return (
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom
  );
};

const boot = async () => {
  const [petConfig] = await Promise.all([window.petApi.getPetConfig(), window.petApi.getMenuConfig()]);
  const actions = new Map(petConfig.actions.map((action) => [action.id, action]));
  const defaultAction = actions.get(petConfig.defaultActionId) ?? petConfig.actions[0];

  if (!defaultAction) {
    throw new Error("pet.config.json must define at least one action.");
  }

  const state: PetState = {
    config: petConfig,
    actions,
    currentAction: defaultAction,
    frame: 0,
    frameTimerId: null,
    actionTimerId: null,
    randomTimerId: null,
    isMenuActionActive: false
  };

  spriteElement.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    window.petApi.showContextMenu();
  });

  spriteElement.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !isInsideRenderedSprite(event)) {
      return;
    }

    activeDragPointerId = event.pointerId;
    spriteElement.setPointerCapture(event.pointerId);
    window.petApi.startDrag(event.screenX, event.screenY);
  });

  document.addEventListener("pointermove", (event) => {
    if (activeDragPointerId !== event.pointerId) {
      return;
    }

    window.petApi.moveDrag(event.screenX, event.screenY);
  });

  document.addEventListener("pointerup", (event) => {
    if (activeDragPointerId !== event.pointerId) {
      return;
    }

    if (spriteElement.hasPointerCapture(event.pointerId)) {
      spriteElement.releasePointerCapture(event.pointerId);
    }

    activeDragPointerId = null;
    window.petApi.endDrag();
  });

  document.addEventListener("pointercancel", (event) => {
    if (activeDragPointerId !== event.pointerId) {
      return;
    }

    activeDragPointerId = null;
    window.petApi.endDrag();
  });

  petElement.addEventListener("dblclick", () => {
    setBubble(pickOne(state.currentAction.bubbles));
  });

  window.petApi.onMenuAction((payload) => handleMenuAction(state, payload));

  updateSpriteFrame(state);
  startFrameLoop(state);
  scheduleRandomEvent(state);
};

void boot();
