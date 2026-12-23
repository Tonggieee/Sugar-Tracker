const DRINKS_PRESET = [
  { id: "kopi-susu", name: "Es Kopi Susu Gula Aren", baseSugar: 24 },
  { id: "teh-manis", name: "Es Teh Manis", baseSugar: 20 },
  { id: "milk-tea", name: "Milk Tea + Boba", baseSugar: 35 },
  { id: "cokelat-es", name: "Es Cokelat Susu", baseSugar: 26 },
  { id: "soda-kaleng", name: "Minuman Soda (1 kaleng)", baseSugar: 32 }
];

let dailyTarget = Number(localStorage.getItem("sugar_target")) || 30;
let logs = JSON.parse(localStorage.getItem("sugar_logs")) || [];
let selectedLevel = 50;

// Elemen DOM
const currentDateEl = document.getElementById("current-date");
const targetDisplay = document.getElementById("target-display");
const totalDisplay = document.getElementById("total-display");
const remainingDisplay = document.getElementById("remaining-display");
const progressFill = document.getElementById("progress-fill");
const statusBadge = document.getElementById("status-badge");
const liveTip = document.getElementById("live-tip");
const editTargetBtn = document.getElementById("edit-target-btn");

const modePresetBtn = document.getElementById("mode-preset-btn");
const modeManualBtn = document.getElementById("mode-manual-btn");
const presetForm = document.getElementById("preset-form");
const manualForm = document.getElementById("manual-form");

const drinkSelect = document.getElementById("drink-select");
const levelButtons = document.querySelectorAll(".level-btn");
const previewGrams = document.getElementById("preview-grams");

const manualNameInput = document.getElementById("manual-name");
const manualGramsInput = document.getElementById("manual-grams");
const logList = document.getElementById("log-list");

// Tanggal hari ini
currentDateEl.textContent = new Date().toLocaleDateString("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
});

// Isi pilihan minuman preset
DRINKS_PRESET.forEach((drink) => {
  const option = document.createElement("option");
  option.value = drink.id;
  option.textContent = `${drink.name} (~${drink.baseSugar}g normal)`;
  drinkSelect.appendChild(option);
});

function calculatePresetSugar() {
  const drink = DRINKS_PRESET.find((d) => d.id === drinkSelect.value);
  if (!drink) return 0;
  return Number(((drink.baseSugar * selectedLevel) / 100).toFixed(1));
}

function updatePreview() {
  previewGrams.textContent = calculatePresetSugar();
}

function saveData() {
  localStorage.setItem("sugar_target", dailyTarget);
  localStorage.setItem("sugar_logs", JSON.stringify(logs));
}

// Ganti tab Preset / Manual
modePresetBtn.addEventListener("click", () => {
  modePresetBtn.classList.add("active");
  modeManualBtn.classList.remove("active");
  presetForm.classList.remove("hidden");
  manualForm.classList.add("hidden");
});

modeManualBtn.addEventListener("click", () => {
  modeManualBtn.classList.add("active");
  modePresetBtn.classList.remove("active");
  manualForm.classList.remove("hidden");
  presetForm.classList.add("hidden");
});

// Pilih persentase gula
levelButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    levelButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedLevel = Number(btn.dataset.level);
    updatePreview();
  });
});

drinkSelect.addEventListener("change", updatePreview);

// Tambah dari Preset
presetForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const drink = DRINKS_PRESET.find((d) => d.id === drinkSelect.value);
  const grams = calculatePresetSugar();

  logs.push({
    id: Date.now(),
    name: drink.name,
    meta: `Preset • Level ${selectedLevel}%`,
    grams
  });

  saveData();
  render();
});

// Tambah Manual
manualForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = manualNameInput.value.trim();
  const grams = Number(manualGramsInput.value);

  if (!name || isNaN(grams) || grams < 0) return;

  logs.push({
    id: Date.now(),
    name,
    meta: "Input manual",
    grams: Number(grams.toFixed(1))
  });

  manualNameInput.value = "";
  manualGramsInput.value = "";

  saveData();
  render();
});

// Hapus catatan
logList.addEventListener("click", (e) => {
  if (e.target.classList.contains("btn-delete")) {
    const id = Number(e.target.dataset.id);
    logs = logs.filter((item) => item.id !== id);
    saveData();
    render();
  }
});

// Ubah target harian
editTargetBtn.addEventListener("click", () => {
  const input = prompt("Masukkan target konsumsi gula harian (gram):", dailyTarget);
  const newTarget = Number(input);
  if (!isNaN(newTarget) && newTarget > 0) {
    dailyTarget = newTarget;
    saveData();
    render();
  }
});

function render() {
  const total = Number(logs.reduce((sum, item) => sum + item.grams, 0).toFixed(1));
  const remaining = Number((dailyTarget - total).toFixed(1));
  const percent = Math.min((total / dailyTarget) * 100, 100);

  targetDisplay.textContent = `${dailyTarget} g`;
  totalDisplay.textContent = `${total} g`;
  remainingDisplay.textContent = `${remaining >= 0 ? remaining : 0} g`;
  progressFill.style.width = `${percent}%`;

  if (total === 0) {
    progressFill.style.backgroundColor = "#0d9488";
    statusBadge.textContent = "Aman";
    statusBadge.className = "status-badge status-safe";
    liveTip.textContent =
      "Belum ada catatan hari ini. Coba mulai dengan level gula 50% atau 30% untuk langkah bertahap.";
  } else if (total <= dailyTarget * 0.7) {
    progressFill.style.backgroundColor = "#0d9488";
    statusBadge.textContent = "Aman";
    statusBadge.className = "status-badge status-safe";
    liveTip.textContent = `Masih aman! Sisa kuota hari ini ${remaining} g. Jika ingin minum lagi, pilih level 30% atau air putih.`;
  } else if (total <= dailyTarget) {
    progressFill.style.backgroundColor = "#d97706";
    statusBadge.textContent = "Mendekati Batas";
    statusBadge.className = "status-badge status-warn";
    liveTip.textContent = `Sisa kuota tinggal ${remaining} g. Sebaiknya pilih air mineral atau minuman tanpa gula untuk sisa hari ini.`;
  } else {
    progressFill.style.backgroundColor = "#dc2626";
    statusBadge.textContent = "Melewati Target";
    statusBadge.className = "status-badge status-over";
    liveTip.textContent = `Total hari ini melewati target ${Math.abs(remaining)} g. Tidak perlu stres—jadikan catatan evaluasi untuk besok.`;
  }

  logList.innerHTML = "";
  if (logs.length === 0) {
    logList.innerHTML = `<li class="empty-state">Belum ada minuman yang dicatat hari ini.</li>`;
    return;
  }

  logs.forEach((item) => {
    const li = document.createElement("li");
    li.className = "log-item";
    li.innerHTML = `
      <div>
        <span class="log-name">${item.name}</span>
        <span class="log-meta">${item.meta}</span>
      </div>
      <div class="log-right">
        <strong>${item.grams} g</strong>
        <button type="button" class="btn-delete" data-id="${item.id}">Hapus</button>
      </div>
    `;
    logList.appendChild(li);
  });
}

updatePreview();
render();
