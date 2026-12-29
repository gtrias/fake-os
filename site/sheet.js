// Data sheet: show one grade of evidence, and go back to the collection as it was left.
(() => {
  const buttons = [...document.querySelectorAll(".legend button")];
  for (const button of buttons) button.addEventListener("click", () => {
    const on = button.getAttribute("aria-pressed") !== "true";
    for (const b of buttons) b.setAttribute("aria-pressed", String(b === button && on));
    for (const group of document.querySelectorAll(".ev")) group.hidden = on && group.dataset.grade !== button.value;
  });
  let query = null;
  try { query = sessionStorage.getItem("fos-index"); } catch { /* storage is blocked: plain link */ }
  if (query) for (const link of document.querySelectorAll("a.home")) link.search = query;
})();
