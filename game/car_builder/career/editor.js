import { readCareerProgress, saveCareerProgress } from "../../race/career/progress.js";
import { renderComponentMenu } from "../component-menu.js";
import { canReclaim, garageAction, installedPart, parts, resaleValue, slots } from "./parts.js";

const credits = amount => `${amount.toLocaleString()} cr`;
const components = Object.entries(slots).map(([key, { label }]) => ({ key, label }));

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function button(text, onClick, disabled = false) {
  const control = element("button", text);
  control.type = "button";
  control.disabled = disabled;
  control.onclick = onClick;
  return control;
}

export function openCareerEditor(el, setStatus) {
  document.body.classList.add("career-builder");
  document.title = "Career Car Builder · Rockport";
  el("builder-title").textContent = "Career Car Builder";
  el("builder-subtitle").textContent = "Assemble your drag car. Broken parts stay damaged until you fit a replacement.";
  const back = document.querySelector(".return-to-race");
  back.href = "../race/?career=1";
  back.textContent = "Back to Career";
  let selected = "chassis";

  function render() {
    const progress = readCareerProgress();
    el("career-builder-balance").textContent = credits(progress.credits);
    renderComponentMenu(el("topMenu"), components, selected, slot => {
      selected = slot;
      render();
      el("topMenu").querySelector(".active").focus();
    });
    el("submenuTitle").textContent = slots[selected].label;
    const fitted = installedPart(progress, selected);
    const output = el("fieldGrid");
    output.replaceChildren();
    const owned = element("section", "");
    owned.append(element("h2", "Owned parts"));
    if (!fitted) owned.append(element("p", "This slot is empty."));
    const market = element("section", "");
    market.append(element("h2", "Available parts"));

    function trade(action, value) {
      const next = readCareerProgress();
      if (!garageAction(next, action, value) || !saveCareerProgress(next)) {
        setStatus("The change could not be saved.", "bad");
        return;
      }
      render();
      setStatus("Build saved.");
      el("topMenu").querySelector(".active").focus();
    }

    for (const item of progress.inventory) {
      const part = parts[item.part];
      if (part.slot !== selected) continue;
      const row = element("div", "");
      row.className = "career-part";
      row.append(element("strong", part.name),
        element("p", [item === fitted ? "Fitted" : "Spare", item.damage ? "Broken" : "", part.description].filter(Boolean).join(" · ")));
      if (item !== fitted) row.append(button(`Fit ${part.name}`, () => trade("fit", item.id)));
      const price = resaleValue(item);
      row.append(button(price ? `Sell for ${credits(price)}` : "Scrap for 0 cr", () => trade("sell", item.id)));
      owned.append(row);
    }
    for (const [id, part] of Object.entries(parts)) {
      if (part.slot !== selected) continue;
      const row = element("div", "");
      row.className = "career-part";
      row.append(element("strong", part.name), element("p", part.description),
        button(`Buy for ${credits(part.price)}`, () => trade("buy", id), progress.credits < part.price));
      if (canReclaim(progress, id)) row.append(button("Claim salvaged replacement", () => trade("reclaim", id)));
      market.append(row);
    }
    output.append(owned, market);
  }

  render();
  setStatus("Select a component to fit, buy, or sell parts.");
}
