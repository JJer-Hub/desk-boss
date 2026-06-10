export type PetAction = {
  id: string;
  sprite: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  fps: number;
  loop: boolean;
  durationMs: number;
  bubbles: string[];
};

export type RandomEvent = {
  actionId: string;
  weight: number;
  bubblePool: string[];
};

export type PetConfig = {
  randomIntervalMs: {
    min: number;
    max: number;
  };
  defaultActionId: string;
  actions: PetAction[];
  randomEvents: RandomEvent[];
};

export type MenuAction =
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

export type MenuConfig = {
  items: MenuAction[];
};

export type MenuActionPayload = {
  actionId: string;
  bubble?: string;
  label: string;
};
