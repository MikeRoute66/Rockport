export function renderComponentMenu(root, entries, activeKey, onSelect) {
  root.replaceChildren(...entries.map(({ key, label }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.className = "menu-btn" + (key === activeKey ? " active" : "");
    button.setAttribute("aria-pressed", String(key === activeKey));
    button.onclick = () => onSelect(key);
    return button;
  }));
}
