import { careerEvents, cleared, eventUnlocked } from "./campaign.js?v=drag-garage";
import { buildForRace, slots } from "../../car_builder/career/parts.js";
import { formatDragSplit } from "../timing/drag-splits.js";

const credits = amount => `${amount.toLocaleString()} cr`;

function element(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}

function button(label, run, disabled = false) {
  const control = element("button", label);
  control.type = "button";
  control.disabled = disabled;
  control.onclick = run;
  return control;
}

export function renderCareerBoard(progress, { race }) {
  document.getElementById("career-balance").textContent = credits(progress.credits);
  const build = buildForRace(progress);
  document.getElementById("career-status").textContent = [
    careerEvents.every(event => cleared(progress, event)) ? "All drag targets beaten." : "",
    build?.damage ? "Fitted parts are damaged. Open Car Builder to replace them." : "",
  ].filter(Boolean).join(" ");
  const events = document.getElementById("career-events");
  events.replaceChildren();
  for (const event of careerEvents) {
    const row = document.createElement("li");
    row.append(element("strong", event.name),
      element("span", `Beat ${formatDragSplit(event.targetMs)} · ${cleared(progress, event) ? "Prize collected" : credits(event.purse)}`));
    if (progress.best[event.id]) row.append(element("span", `Best ${formatDragSplit(progress.best[event.id])}`));
    if (event.repeatPurse) row.append(element("span", `${credits(event.repeatPurse)} on repeat wins`));
    if (!eventUnlocked(progress, event)) row.append(element("span", "Beat the previous event to enter"));
    else if (!build) row.append(element("span", "Finish the build in Car Builder to enter"));
    else if (build.damage & slots.chassis.mask) row.append(element("span", "Replace the broken chassis to enter"));
    else row.append(button("Race", () => race(event)));
    events.append(row);
  }
}
