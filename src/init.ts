import gnomeChores from "./gnome";
import { minigame } from "./utils";
import { automationEnabled, installOptionsSection } from "./settings";

let lastGardenNextStep = 0;

const checkGardenTick = () => {
  if (
    lastGardenNextStep !== minigame.nextStep &&
    lastGardenNextStep < Date.now()
  ) {
    lastGardenNextStep = minigame.nextStep;
    return true;
  }
  return false;
};

const logicLoopHook = () => {
  if (!automationEnabled || !minigame) return;
  if (checkGardenTick()) {
    gnomeChores();
  }
};

export default function init() {
  Game.registerHook("logic", logicLoopHook);
  installOptionsSection();
}
