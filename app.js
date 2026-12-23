const DRINK_OPTIONS = [
  { id: "latte", name: "Iced Brown Sugar Latte", variant: "coffee", base: 24 },
  { id: "tea", name: "Sweet Iced Tea", variant: "tea", base: 20 },
  { id: "boba", name: "Boba Milk Tea", variant: "boba", base: 34 },
  { id: "choco", name: "Iced Chocolate Milk", variant: "choco", base: 26 },
  { id: "soda", name: "Sweetened Soda (Can)", variant: "soda", base: 32 }
];

const INITIAL_JOURNALS = [
  {
    id: "ref-1",
    category: "research",
    title: "Gradual Sugar Reduction in Sugary Drinks",
    source: "The Lancet Diabetes & Endocrinology (Modeling Study)",
    url: "https://www.thelancet.com/journals/landia/home",
    summary:
      "Modeling studies on stepping down sugar in sweetened beverages without resorting to extreme abrupt cuts show promising potential for gradual habit and metabolic risk reduction.",
    step: "Lower your usual sweet drink by one step (e.g., 100% -> 70% or 50%) rather than quitting cold turkey."
  },
  {
    id: "ref-2",
    category: "research",
    title: "Free Sugars & Everyday Health Benchmarks",
    source: "World Health Organization (WHO) Guidance",
    url: "https://www.who.int/publications/i/item/9789241549028",
    summary:
      "Public health guidelines encourage keeping free sugars low across daily intake to support dental and overall long-term wellness.",
    step: "Set a clear daily gram goal in Track Your Sugar and check where your drinks sit on the road map."
  },
  {
    id: "ref-3",
    category: "guidance",
    title: "Why Taste Buds Adapt Better Slowly",
    source: "Gradual Habit Playbook",
    url: "",
    summary:
      "Sudden zero-sugar jumps often feel unsatisfying at first, whereas gradual reductions help your palate adjust more comfortably.",
    step: "Stay at 50% or 30% sweetness for a few days before trying lower levels."
  }
];

let goalGrams = Number(localStorage.getItem("sw_px_goal")) || 30;
let entries = JSON.parse(localStorage.getItem("sw_px_entries")) || [];
let journals = JSON.parse(localStorage.getItem("sw_px_journals")) || INITIAL_JOURNALS;

let activePct = 50;
let journalFilter = "all";

// DOM Elements
const dateEl = document.getElementById("current-date");
const subNavEl = document.getElementById("subpage-nav");
const brandBtn = document.getElementById("brand-home-btn");

const pages = {
  home: document.getElementById("page-home"),
  tracker: document.getElementById("page-tracker"),
  journals: document.getElementById("page-journals"),
  about: document.getElementById("page-about")
};

// HUD
const hudTotal = document.getElementById("hud-total");
const hudTarget = document.getElementById("hud-target");
const hudLeft = document.getElementById("hud-left");

// Tracker
const drinkSelect = document.getElementById("drink-variety");
const pctButtons = document.querySelectorAll(".pct-btn");
const drinkArt = document.getElementById("drink-art");
const drinkFillLayer = document.getElementById("drink-fill-layer");
const visDrinkName = document.getElementById("vis-drink-name");
const visGrams = document.getElementById("vis-grams");
const visSaved = document.getElementById("vis-saved");

const btnModePreset = document.getElementById("btn-mode-preset");
const btnModeCustom = document.getElementById("btn-mode-custom");
const presetForm = document.getElementById("preset-drink-form");
const customForm = document.getElementById("custom-drink-form");
const customTitleInput = document.getElementById("custom-drink-title");
const customGramsInput = document.getElementById("custom-drink-grams");
const logListEl = document.getElementById("drink-log-list");
const editGoalBtn = document.getElementById("edit-goal-btn");
const goalLabelEl = document.getElementById("goal-label");

// Road Map
const roadmapStatusText = document.getElementById("roadmap-status-text");
const roadmapBadge = document.getElementById("roadmap-badge");
const mapGoalVal = document.getElementById("map-goal-val");
const roadWalker = document.getElementById("road-walker");
const walkerTag = document.getElementById("walker-tag");
const roadmapTip = document.getElementById("roadmap-tip");

// Journals & Pop-Up Modal
const journalListEl = document.getElementById("journal-list");
const filterChips = document.querySelectorAll(".filter-chip");
const addJournalForm = document.getElementById("add-journal-form");

const modalEl = document.getElementById("journal-modal");
const closeModalBtn = document.getElementById("close-journal-modal");
const modalDoneBtn = document.getElementById("modal-done-btn");
const modalBadge = document.getElementById("modal-j-badge");
const modalTitle = document.getElementById("modal-j-title");
const modalSource = document.getElementById("modal-j-source");
const modalSummary = document.getElementById("modal-j-summary");
const modalStep = document.getElementById("modal-j-step");
const modalLink = document.getElementById("modal-j-link");
const modalNoLink = document.getElementById("modal-j-nolink");

// Date
dateEl.textContent = new Date().toLocaleDateString("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric"
});

// Populate drink select
DRINK_OPTIONS.forEach((d) => {
  const opt = document.createElement("option");
  opt.value = d.id;
  opt.textContent = `${d.name} (~${d.base}g @ 100%)`;
  drinkSelect.appendChild(opt);
});

// Page switcher (separate pages per button click)
function openPage(name) {
  if (!pages[name]) return;
  Object.keys(pages).forEach((k) => {
    pages[k].classList.toggle("active", k === name);
  });
  subNavEl.classList.toggle("hidden", name === "home");
  document.querySelectorAll(".mini-pixel-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.go === name);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-go]").forEach((el) => {
  el.addEventListener("click", () => openPage(el.dataset.go));
});
brandBtn.addEventListener("click", () => openPage("home"));

function persistState() {
  localStorage.setItem("sw_px_goal", goalGrams);
  localStorage.setItem("sw_px_entries", JSON.stringify(entries));
  localStorage.setItem("sw_px_journals", JSON.stringify(journals));
}

// Visualizer calculation
function getSelectedPreset() {
  return DRINK_OPTIONS.find((d) => d.id === drinkSelect.value) || DRINK_OPTIONS[0];
}

function updateDrinkVisualizer() {
  const drink = getSelectedPreset();
  const fullSugar = drink.base;
  const currentGrams = Number(((fullSugar * activePct) / 100).toFixed(1));
  const savedGrams = Number((fullSugar - currentGrams).toFixed(1));

  drinkArt.className = `drink-art variant-${drink.variant}`;
  drinkFillLayer.style.height = `${Math.max(activePct, 6)}%`;
  visDrinkName.textContent = `${drink.name} (${activePct}%)`;
  visGrams.textContent = `${currentGrams} g`;
  visSaved.textContent = savedGrams > 0 ? `-${savedGrams} g` : "0 g";
}

drinkSelect.addEventListener("change", updateDrinkVisualizer);

pctButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    pctButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activePct = Number(btn.dataset.pct);
    updateDrinkVisualizer();
  });
});

// Mode switch
btnModePreset.addEventListener("click", () => {
  btnModePreset.classList.add("active");
  btnModeCustom.classList.remove("active");
  presetForm.classList.remove("hidden");
  customForm.classList.add("hidden");
});

btnModeCustom.addEventListener("click", () => {
  btnModeCustom.classList.add("active");
  btnModePreset.classList.remove("active");
  customForm.classList.remove("hidden");
  presetForm.classList.add("hidden");
});

// Add preset entry
presetForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const drink = getSelectedPreset();
  const grams = Number(((drink.base * activePct) / 100).toFixed(1));
  entries.unshift({
    id: Date.now(),
    name: drink.name,
    detail: `Preset • ${activePct}% sugar`,
    grams
  });
  persistState();
  renderAllTracker();
});

// Add custom entry
customForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = customTitleInput.value.trim();
  const grams = Number(customGramsInput.value);
  if (!name || isNaN(grams) || grams < 0) return;

  entries.unshift({
    id: Date.now(),
    name,
    detail: "Custom sugar log",
    grams: Number(grams.toFixed(1))
  });
  customTitleInput.value = "";
  customGramsInput.value = "";
  persistState();
  renderAllTracker();
});

// Delete entry
logListEl.addEventListener("click", (e) => {
  if (e.target.classList.contains("del-log-btn")) {
    const id = Number(e.target.dataset.id);
    entries = entries.filter((item) => item.id !== id);
    persistState();
    renderAllTracker();
  }
});

// Edit goal
editGoalBtn.addEventListener("click", () => {
  const raw = prompt("Set daily sugar goal (grams):", goalGrams);
  const val = Number(raw);
  if (!isNaN(val) && val > 0) {
    goalGrams = val;
    persistState();
    renderAllTracker();
  }
});

// Road map walker coordinates along the curve
const ROAD_POINTS = [
  { ratio: 0, left: "25%", top: "90%" },
  { ratio: 0.25, left: "66%", top: "76%" },
  { ratio: 0.5, left: "44%", top: "62%" },
  { ratio: 0.75, left: "28%", top: "40%" },
  { ratio: 1, left: "68%", top: "16%" }
];

function getWalkerPosition(ratio) {
  const clamped = Math.max(0, Math.min(ratio, 1.12));
  let chosen = ROAD_POINTS[0];
  for (let i = 0; i < ROAD_POINTS.length; i++) {
    if (clamped >= ROAD_POINTS[i].ratio) {
      chosen = ROAD_POINTS[i];
    }
  }
  return chosen;
}

function renderAllTracker() {
  const total = Number(entries.reduce((acc, item) => acc + item.grams, 0).toFixed(1));
  const left = Number(Math.max(goalGrams - total, 0).toFixed(1));
  const ratio = goalGrams > 0 ? total / goalGrams : 0;
  const pct = Math.round(ratio * 100);

  hudTotal.textContent = `${total}g`;
  hudTarget.textContent = `${goalGrams}g`;
  hudLeft.textContent = `${left}g`;

  goalLabelEl.textContent = `${goalGrams}g`;
  mapGoalVal.textContent = `${goalGrams}g`;

  document.getElementById("cp-25-g").textContent = `${Number((goalGrams * 0.25).toFixed(1))}g`;
  document.getElementById("cp-50-g").textContent = `${Number((goalGrams * 0.5).toFixed(1))}g`;
  document.getElementById("cp-80-g").textContent = `${Number((goalGrams * 0.8).toFixed(1))}g`;
  document.getElementById("cp-100-g").textContent = `${goalGrams}g`;

  document.querySelectorAll(".map-node").forEach((node) => {
    const milestone = Number(node.dataset.milestone);
    node.classList.toggle("reached", pct >= milestone);
  });

  const pos = getWalkerPosition(ratio);
  roadWalker.style.left = pos.left;
  roadWalker.style.top = pos.top;
  walkerTag.textContent = `${total}g`;

  if (pct <= 70) {
    roadmapBadge.textContent = "SAFE";
    roadmapBadge.className = "pixel-status ok";
    roadmapStatusText.textContent = `Walking steady (${pct}% of ${goalGrams}g goal).`;
    roadmapTip.textContent = `Tip: You still have ${left}g left today. Plain water or lower sweetness keeps the trail smooth.`;
  } else if (pct <= 100) {
    roadmapBadge.textContent = "NEAR GOAL";
    roadmapBadge.className = "pixel-status warn";
    roadmapStatusText.textContent = `Approaching daily goal (${pct}% of ${goalGrams}g).`;
    roadmapTip.textContent = `Tip: ${left}g remaining today—consider pausing sweet drinks or picking 0%–30%.`;
  } else {
    roadmapBadge.textContent = "OVER GOAL";
    roadmapBadge.className = "pixel-status over";
    roadmapStatusText.textContent = `Passed ${goalGrams}g goal (${total}g logged).`;
    roadmapTip.textContent = "Tip: No worries! Treat today as data and step gently back toward your goal tomorrow.";
  }

  logListEl.innerHTML = "";
  if (entries.length === 0) {
    logListEl.innerHTML = `<li class="log-row"><span>No drinks logged yet today.</span></li>`;
    return;
  }

  entries.forEach((item) => {
    const li = document.createElement("li");
    li.className = "log-row";
    li.innerHTML = `
      <div>
        <strong>${item.name}</strong>
        <small>${item.detail}</small>
      </div>
      <div>
        <strong>${item.grams}g</strong>
        <button type="button" class="del-log-btn" data-id="${item.id}">DEL</button>
      </div>
    `;
    logListEl.appendChild(li);
  });
}

// Journals & Pop-Up
function renderJournals() {
  const list =
    journalFilter === "all"
      ? journals
      : journals.filter((j) => j.category === journalFilter);

  journalListEl.innerHTML = "";
  if (list.length === 0) {
    journalListEl.innerHTML = `<p>No journal cards in this category yet.</p>`;
    return;
  }

  list.forEach((item) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "journal-item-card";
    const badgeLabel = item.category === "research" ? "JOURNAL" : "GUIDANCE";
    card.innerHTML = `
      <div class="journal-meta-line">
        <span class="pixel-badge">${badgeLabel}</span>
        <span>${item.source}</span>
      </div>
      <h4>${item.title}</h4>
      <span class="open-popup-hint">&#9654; OPEN JOURNAL POP-UP</span>
    `;
    card.addEventListener("click", () => openJournalPopup(item));
    journalListEl.appendChild(card);
  });
}

function openJournalPopup(item) {
  modalBadge.textContent = item.category === "research" ? "JOURNAL STUDY" : "GRADUAL GUIDANCE";
  modalTitle.textContent = item.title;
  modalSource.textContent = item.source || "Study Note";
  modalSummary.textContent = item.summary;
  modalStep.textContent = item.step;

  if (item.url && item.url.trim() !== "") {
    modalLink.href = item.url.trim();
    modalLink.classList.remove("hidden");
    modalNoLink.classList.add("hidden");
  } else {
    modalLink.classList.add("hidden");
    modalNoLink.classList.remove("hidden");
  }

  modalEl.classList.remove("hidden");
}

function closeJournalPopup() {
  modalEl.classList.add("hidden");
}

closeModalBtn.addEventListener("click", closeJournalPopup);
modalDoneBtn.addEventListener("click", closeJournalPopup);
modalEl.addEventListener("click", (e) => {
  if (e.target === modalEl) closeJournalPopup();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalEl.classList.contains("hidden")) {
    closeJournalPopup();
  }
});

filterChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    filterChips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    journalFilter = chip.dataset.jfilter;
    renderJournals();
  });
});

addJournalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const category = document.getElementById("j-cat").value;
  const title = document.getElementById("j-title").value.trim();
  const source = document.getElementById("j-source").value.trim() || "Personal Journal Entry";
  const url = document.getElementById("j-url").value.trim();
  const step = document.getElementById("j-step").value.trim();
  const summary = document.getElementById("j-summary").value.trim();

  if (!title || !step || !summary) return;

  journals.unshift({
    id: `j-${Date.now()}`,
    category,
    title,
    source,
    url,
    step,
    summary
  });

  addJournalForm.reset();
  persistState();
  renderJournals();
});

// Spilling Drink Pixel Stream Above the 3 Main Buttons
function startSpillCanvas(canvasId, liquidColor) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const drops = Array.from({ length: 14 }, (_, idx) => ({
    x: 52 + (idx % 5) * 6,
    y: 26 + idx * 4,
    speed: 1.1 + (idx % 3) * 0.45,
    size: idx % 2 === 0 ? 6 : 4
  }));

  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = liquidColor;
    drops.forEach((d) => {
      ctx.fillRect(Math.round(d.x), Math.round(d.y), d.size, d.size);
      d.y += d.speed;
      if (d.y > canvas.height - 4) {
        d.y = 26;
        d.x = 50 + Math.floor(Math.random() * 24);
      }
    });
    requestAnimationFrame(step);
  }

  step();
}

startSpillCanvas("spill-canvas-1", "#8b5a2b");
startSpillCanvas("spill-canvas-2", "#d97706");
startSpillCanvas("spill-canvas-3", "#c49a6c");

// Init
updateDrinkVisualizer();
renderAllTracker();
renderJournals();
