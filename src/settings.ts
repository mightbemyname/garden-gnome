import { GARDEN_UPGRADES } from "./data";

export let automationEnabled = true;
export let upgradeOrder = [...GARDEN_UPGRADES];

function makeOptionButton(text: string, onClick: () => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "option";
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function showGardenOptions() {
  if (Game.onMenu !== "prefs") return;
  const menu = document.getElementById("menu");
  if (!menu || document.getElementById("gardenGnomeOptions")) return;

  const section = document.createElement("div");
  section.id = "gardenGnomeOptions";
  section.className = "subsection";

  const heading = document.createElement("div");
  heading.className = "title";
  heading.textContent = "Garden Gnome";

  const automationRow = document.createElement("div");
  automationRow.className = "listing";
  const automationLabel = document.createElement("label");
  const toggle = document.createElement("input");
  toggle.type = "checkbox";
  toggle.checked = automationEnabled;
  toggle.addEventListener("change", () => {
    automationEnabled = toggle.checked;
  });
  automationLabel.append(toggle, " Enable garden automation");
  automationRow.append(automationLabel);

  const instructions = document.createElement("div");
  instructions.className = "listing";
  instructions.textContent =
    "Upgrade unlock order (top first). Seeds still take priority. " +
    "Garden Gnome can sacrifice the garden after all seeds and upgrades are unlocked.";

  const list = document.createElement("div");
  function showUpgradeOrder(focusedUpgrade?: string, direction?: number) {
    list.replaceChildren();
    upgradeOrder.forEach((upgrade, index) => {
      const row = document.createElement("div");
      row.className = "listing";
      row.append((index + 1) + ". " + upgrade + " ");

      for (const step of [-1, 1]) {
        const label = step === -1 ? "Move up" : "Move down";
        const destination = index + step;
        const button = makeOptionButton(label, () => {
          upgradeOrder.splice(index, 1);
          upgradeOrder.splice(destination, 0, upgrade);
          showUpgradeOrder(upgrade, step);
        });
        button.setAttribute("aria-label", label + " for " + upgrade);
        button.disabled = destination < 0 ||
          destination >= upgradeOrder.length;
        row.append(button);
      }
      list.append(row);
      if (upgrade === focusedUpgrade) {
        const buttons = row.querySelectorAll("button");
        const preferred = direction === -1 ? buttons[0] : buttons[1];
        const other = direction === -1 ? buttons[1] : buttons[0];
        (preferred.disabled ? other : preferred).focus();
      }
    });
  }

  section.append(heading, automationRow, instructions, list);
  showUpgradeOrder();
  menu.append(section);
}

export function installOptionsSection() {
  const menu = document.getElementById("menu");
  if (!menu) return;
  // Watch the menu HTML. CCSE rewrites Game.UpdateMenu from its source text,
  // which would strip the closed-over variables from a wrapper function.
  const observer = new MutationObserver(showGardenOptions);
  observer.observe(menu, { childList: true });
  showGardenOptions();
}

export function saveSettings() {
  return JSON.stringify({ automationEnabled, upgradeOrder });
}

export function loadSettings(data: string) {
  automationEnabled = true;
  upgradeOrder = [...GARDEN_UPGRADES];

  let saved: unknown;
  try {
    saved = JSON.parse(data);
  } catch {
    saved = null;
  }
  if (saved && typeof saved === "object") {
    if ("automationEnabled" in saved && typeof saved.automationEnabled === "boolean") {
      automationEnabled = saved.automationEnabled;
    }
    if ("upgradeOrder" in saved && Array.isArray(saved.upgradeOrder)) {
      // Keep known upgrades once each and append any missing upgrades.
      const knownNames = saved.upgradeOrder.filter((name): name is string =>
        typeof name === "string" && GARDEN_UPGRADES.includes(name)
      );
      upgradeOrder = [...new Set([...knownNames, ...GARDEN_UPGRADES])];
    }
  }

  document.getElementById("gardenGnomeOptions")?.remove();
  showGardenOptions();
}
