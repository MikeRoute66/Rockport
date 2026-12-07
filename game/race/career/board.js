import { careerEvents, careerCars, careerComplete, careerCarOffer, canEnter, eventUnlocked } from "./campaign.js";
import { formatLapTime } from "../timing/lap-clock.js";

const classes = ["Club", "Sport", "Elite"];
const credits = amount => `${amount.toLocaleString()} cr`;

function element(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}

export function renderCareerBoard(progress, tracks, cars, { race, buy }) {
  document.getElementById("career-balance").textContent = credits(progress.credits);
  document.getElementById("career-status").textContent = careerComplete(progress) ? "All target times beaten." : "";
  const events = document.getElementById("career-events");
  events.replaceChildren();
  for (const event of careerEvents) {
    const row = document.createElement("li");
    const best = progress.best[event.id];
    const cleared = best < event.targetMs;
    row.append(element("strong", tracks[event.track].name),
      element("span", `${classes[event.tier]} · Beat ${formatLapTime(event.targetMs, false)} · ${cleared ? "Prize collected" : credits(event.purse)}`));
    if (best) row.append(element("span", `Best ${formatLapTime(best, false)}`));
    if (!eventUnlocked(progress, event)) row.append(element("span", "Beat the previous class targets"));
    else {
      const eligible = careerCars.filter(car => canEnter(progress, event, car));
      if (!eligible.length) row.append(element("span", "Buy a car in this class"));
      for (const car of eligible) {
        const button = element("button", `Race in ${cars[car.model].called}`);
        button.onclick = () => race(event, car);
        row.append(button);
      }
    }
    events.append(row);
  }

  const garage = document.getElementById("career-garage");
  garage.replaceChildren();
  for (const car of careerCars) {
    const row = document.createElement("li");
    row.append(element("strong", cars[car.model].called), element("span", classes[car.tier]));
    const offer = careerCarOffer(progress, car);
    if (offer) row.append(element("span", car.price && offer !== "Owned" ? `${credits(car.price)} · ${offer}` : offer));
    else {
      const button = element("button", `Buy for ${credits(car.price)}`);
      button.onclick = () => buy(car);
      row.append(button);
    }
    garage.append(row);
  }
}
