import { GARDEN_UPGRADES } from "./data";

export let automationEnabled = true;
export let sacrificeEnabled = true;
export let upgradeOrder = [...GARDEN_UPGRADES];

type GardenStatus = () => { progress: string; task: string };

function makeCheckbox(text: string) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = "checkbox";
  label.append(input, " " + text);
  return { label, input };
}

function makeOptionButton(text: string, onClick: () => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "option";
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function showGardenOptions(describeGarden: GardenStatus) {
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
  const automation = makeCheckbox("Enable garden automation");
  automation.input.checked = automationEnabled;
  automationRow.append(automation.label);

  const sacrificeRow = document.createElement("div");
  sacrificeRow.className = "listing";
  const sacrifice = makeCheckbox("Sacrifice Garden when complete");
  sacrifice.input.checked = sacrificeEnabled;
  sacrifice.input.disabled = !automationEnabled;
  sacrifice.input.addEventListener("change", () => {
    sacrificeEnabled = sacrifice.input.checked;
  });
  sacrificeRow.append(sacrifice.label);

  const statusRow = document.createElement("div");
  statusRow.className = "listing";
  const progressLine = document.createElement("div");
  const taskLine = document.createElement("div");
  statusRow.append(taskLine, progressLine);

  function updateStatus() {
    const { progress, task } = describeGarden();
    taskLine.textContent = task;
    progressLine.textContent = progress;
  }

  automation.input.addEventListener("change", () => {
    automationEnabled = automation.input.checked;
    sacrifice.input.disabled = !automationEnabled;
    updateStatus();
  });

  const instructions = document.createElement("div");
  instructions.className = "listing";
  instructions.textContent = "Upgrade unlock order (top first). Seeds still take priority.";

  const table = document.createElement("table");
  table.className = "listing";
  table.setAttribute("aria-label", "Upgrade unlock order");
  const list = table.createTBody();
  function showUpgradeOrder(focusedUpgrade?: string, direction?: number) {
    list.replaceChildren();
    upgradeOrder.forEach((upgrade, index) => {
      const row = list.insertRow();
      row.insertCell().textContent = (index + 1) + ".";
      const unlocked = Boolean(Game.HasUnlocked(upgrade));
      const status = row.insertCell();
      status.textContent = unlocked ? "✓" : "○";
      status.setAttribute("aria-label", unlocked ? "Unlocked" : "Locked");
      status.title = unlocked ? "Unlocked" : "Locked";
      status.style.textAlign = "center";
      const name = row.insertCell();
      name.textContent = upgrade;
      name.style.padding = "0 1em 0 0.5em";
      if (unlocked) name.style.opacity = "0.75";

      for (const step of [-1, 1]) {
        const label = step === -1 ? "Move up" : "Move down";
        const destination = index + step;
        const button = makeOptionButton(step === -1 ? "▲" : "▼", () => {
          upgradeOrder.splice(index, 1);
          upgradeOrder.splice(destination, 0, upgrade);
          showUpgradeOrder(upgrade, step);
          updateStatus();
        });
        button.setAttribute("aria-label", label + " for " + upgrade);
        button.disabled = destination < 0 ||
          destination >= upgradeOrder.length;
        row.insertCell().append(button);
      }
      if (upgrade === focusedUpgrade) {
        const buttons = row.querySelectorAll("button");
        const preferred = direction === -1 ? buttons[0] : buttons[1];
        const other = direction === -1 ? buttons[1] : buttons[0];
        (preferred.disabled ? other : preferred).focus();
      }
    });
  }

  const attribution = document.createElement("div");
  attribution.className = "listing";
  const fork = document.createElement("a");
  fork.href = "https://github.com/mightbemyname/garden-gnome";
  fork.textContent = "mightbemyname/garden-gnome";
  const original = document.createElement("a");
  original.href = "https://github.com/bdunks/garden-gnome";
  original.textContent = "bdunks/garden-gnome";
  for (const link of [fork, original]) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  attribution.append(fork, " is forked from the original ", original, ".");

  section.append(heading, automationRow, sacrificeRow, statusRow, instructions, table, attribution);
  showUpgradeOrder();
  updateStatus();
  menu.append(section);
}

export function installOptionsSection(describeGarden: GardenStatus) {
  const menu = document.getElementById("menu");
  if (!menu) return;
  // Watch the menu HTML. CCSE rewrites Game.UpdateMenu from its source text,
  // which would strip the closed-over variables from a wrapper function.
  const showOptions = () => showGardenOptions(describeGarden);
  const observer = new MutationObserver(showOptions);
  observer.observe(menu, { childList: true });
  showOptions();
}

export function saveSettings() {
  return JSON.stringify({ automationEnabled, sacrificeEnabled, upgradeOrder });
}

export function loadSettings(data: string) {
  automationEnabled = true;
  sacrificeEnabled = true;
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
    if ("sacrificeEnabled" in saved && typeof saved.sacrificeEnabled === "boolean") {
      sacrificeEnabled = saved.sacrificeEnabled;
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
}
