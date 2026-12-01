import Logger from "./logger.js";

import init from "./init.js";
import { loadSettings, saveSettings } from "./settings";

import "./devHelpers";

Logger.setLevel("info");

const GardenGnome = {
  init,
  load: loadSettings,
  save: saveSettings,
};

if (typeof Steam !== "undefined") {
  // Need to add a delay for steam
  setTimeout(() => {
    Game.registerMod("GardenGnome", GardenGnome);
  }, 2000);
} else {
  Game.registerMod("GardenGnome", GardenGnome);
}
