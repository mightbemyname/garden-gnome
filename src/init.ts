import gnomeChores from "./gnome";
import { minigame } from "./utils";
import { automationEnabled, installOptionsSection } from "./settings";
import { getSeedStatus, isUpgradeTarget, previewTarget } from "./mutationStrategy";
import { GARDEN_UPGRADES, MUTATION_CONFIGS } from "./data";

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
  installOptionsSection(describeGarden);
}

function describeGarden() {
  const upgradeCount = GARDEN_UPGRADES.filter((name) => Game.HasUnlocked(name)).length;
  const seedCount = minigame?.plantsUnlockedN ?? 0;
  const progress = `${seedCount}/34 seeds · ${upgradeCount}/7 upgrades unlocked`;
  if (!minigame) return { progress, task: "Waiting for the Garden to unlock." };
  if (seedCount === minigame.plantsN && upgradeCount === GARDEN_UPGRADES.length) {
    return { progress, task: "Garden complete. All seeds and upgrades unlocked." };
  }
  if (!automationEnabled) return { progress, task: "Automation paused." };

  const status = getSeedStatus();
  const target = previewTarget(status);
  const plantName = (key: string) => minigame.plants[key]?.name ?? key;
  let task = "Waiting for a seed that can be bred.";
  if (target) {
    const parents = MUTATION_CONFIGS[target]?.parents.map(plantName).join(" and ");
    if (isUpgradeTarget(target)) {
      task = `Farming ${target} by harvesting mature ${parents}.`;
    } else {
      task = `Working on the ${plantName(target)} seed using ${parents}.`;
    }
  } else if (status.growingLockedSeeds.length) {
    task = "Waiting for " + status.growingLockedSeeds.map(plantName).join(", ") + " to mature.";
  }
  return { progress, task };
}
