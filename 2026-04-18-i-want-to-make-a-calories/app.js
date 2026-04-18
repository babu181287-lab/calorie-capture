const STORAGE_KEY = "calorie-capture-app";

const state = {
  selectedDate: todayISO(),
  data: loadState(),
  pendingPhoto: "",
  estimate: null,
  isEstimating: false,
};

const elements = {
  quotaForm: document.getElementById("quotaForm"),
  entryForm: document.getElementById("entryForm"),
  defaultQuota: document.getElementById("defaultQuota"),
  dayQuota: document.getElementById("dayQuota"),
  clearDayQuota: document.getElementById("clearDayQuota"),
  datePicker: document.getElementById("datePicker"),
  entryDate: document.getElementById("entryDate"),
  mealPhoto: document.getElementById("mealPhoto"),
  photoPreview: document.getElementById("photoPreview"),
  estimateButton: document.getElementById("estimateButton"),
  estimateStatus: document.getElementById("estimateStatus"),
  estimateResult: document.getElementById("estimateResult"),
  estimateMealName: document.getElementById("estimateMealName"),
  estimateConfidence: document.getElementById("estimateConfidence"),
  estimateCalories: document.getElementById("estimateCalories"),
  estimateSummary: document.getElementById("estimateSummary"),
  estimateReasoning: document.getElementById("estimateReasoning"),
  applyEstimateButton: document.getElementById("applyEstimateButton"),
  dismissEstimateButton: document.getElementById("dismissEstimateButton"),
  mealTitle: document.getElementById("mealTitle"),
  mealDescription: document.getElementById("mealDescription"),
  mealCalories: document.getElementById("mealCalories"),
  dayList: document.getElementById("dayList"),
  entriesList: document.getElementById("entriesList"),
  entriesEmpty: document.getElementById("entriesEmpty"),
  consumedCalories: document.getElementById("consumedCalories"),
  remainingCalories: document.getElementById("remainingCalories"),
  entryCount: document.getElementById("entryCount"),
  quotaLabel: document.getElementById("quotaLabel"),
  progressPercent: document.getElementById("progressPercent"),
  progressBar: document.getElementById("progressBar"),
  heroTitle: document.getElementById("heroTitle"),
  heroSubtitle: document.getElementById("heroSubtitle"),
  selectedDateBadge: document.getElementById("selectedDateBadge"),
  entriesHeadingDate: document.getElementById("entriesHeadingDate"),
  entriesHeadingCount: document.getElementById("entriesHeadingCount"),
  template: document.getElementById("entryTemplate"),
};

bindEvents();
refreshPhotoPreview();
render();

function bindEvents() {
  elements.quotaForm.addEventListener("submit", handleQuotaSave);
  elements.clearDayQuota.addEventListener("click", clearSelectedDayQuota);
  elements.entryForm.addEventListener("submit", handleEntrySave);
  elements.datePicker.addEventListener("change", (event) => {
    updateSelectedDate(event.target.value || todayISO());
  });
  elements.mealPhoto.addEventListener("change", handlePhotoSelection);
  elements.estimateButton.addEventListener("click", handleEstimateCalories);
  elements.applyEstimateButton.addEventListener("click", applyEstimateSuggestion);
  elements.dismissEstimateButton.addEventListener("click", clearEstimate);
}

function handleQuotaSave(event) {
  event.preventDefault();

  state.data.defaultQuota = Number(elements.defaultQuota.value) || 0;

  const dayQuotaValue = elements.dayQuota.value.trim();
  if (dayQuotaValue) {
    state.data.quotaOverrides[state.selectedDate] = Number(dayQuotaValue);
  } else {
    delete state.data.quotaOverrides[state.selectedDate];
  }

  persist();
  render();
}

function clearSelectedDayQuota() {
  delete state.data.quotaOverrides[state.selectedDate];
  persist();
  render();
}

function handleEntrySave(event) {
  event.preventDefault();

  const formData = new FormData(elements.entryForm);
  const entry = {
    id: crypto.randomUUID(),
    date: formData.get("date"),
    title: String(formData.get("title") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    calories: Number(formData.get("calories")) || 0,
    photo: state.pendingPhoto,
    createdAt: new Date().toISOString(),
  };

  state.data.entries.unshift(entry);
  state.pendingPhoto = "";
  state.estimate = null;
  persist();

  elements.entryForm.reset();
  elements.entryDate.value = entry.date;
  refreshPhotoPreview();
  updateSelectedDate(entry.date);
}

async function handleEstimateCalories() {
  if (state.isEstimating) {
    return;
  }

  const title = elements.mealTitle.value.trim();
  const description = elements.mealDescription.value.trim();
  const photoDataUrl = state.pendingPhoto;

  if (!description && !photoDataUrl && !title) {
    setEstimateStatus("Add a meal note or a photo first so AI has something to analyze.");
    return;
  }

  state.isEstimating = true;
  state.estimate = null;
  renderEstimate();
  setEstimateStatus("Estimating calories...");

  try {
    const response = await fetch(resolveEstimateEndpoint(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title,
        description,
        photoDataUrl,
      }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Could not estimate calories right now.");
    }

    state.estimate = payload;
    setEstimateStatus("Estimate ready. Review it and apply if it looks right.");
  } catch (error) {
    const fallbackMessage = location.protocol === "file:"
      ? "AI estimate needs the hosted backend. Deploy the site or run it on a platform with the serverless function."
      : error.message;
    setEstimateStatus(fallbackMessage);
  } finally {
    state.isEstimating = false;
    renderEstimate();
  }
}

function handlePhotoSelection(event) {
  const [file] = event.target.files || [];
  if (!file) {
    state.pendingPhoto = "";
    refreshPhotoPreview();
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    state.pendingPhoto = String(reader.result || "");
    refreshPhotoPreview();
  };
  reader.readAsDataURL(file);
}

function updateSelectedDate(date) {
  state.selectedDate = date;
  render();
}

function applyEstimateSuggestion() {
  if (!state.estimate) {
    return;
  }

  if (!elements.mealTitle.value.trim()) {
    elements.mealTitle.value = state.estimate.mealName || "";
  }

  if (!elements.mealDescription.value.trim() && state.estimate.summary) {
    elements.mealDescription.value = state.estimate.summary;
  }

  elements.mealCalories.value = state.estimate.estimatedCalories || "";
  setEstimateStatus("Estimate applied to the form. You can adjust it before saving.");
}

function clearEstimate() {
  state.estimate = null;
  renderEstimate();
  setEstimateStatus("Estimate dismissed.");
}

function deleteEntry(id) {
  state.data.entries = state.data.entries.filter((entry) => entry.id !== id);
  persist();
  render();
}

function render() {
  const selectedDate = state.selectedDate;
  const allEntries = state.data.entries;
  const selectedEntries = allEntries.filter((entry) => entry.date === selectedDate);
  const totalCalories = selectedEntries.reduce(
    (sum, entry) => sum + Number(entry.calories || 0),
    0,
  );
  const quota = getQuotaForDate(selectedDate);
  const remaining = quota - totalCalories;
  const progress = quota > 0 ? Math.min((totalCalories / quota) * 100, 100) : 0;

  elements.defaultQuota.value = state.data.defaultQuota;
  elements.dayQuota.value = state.data.quotaOverrides[selectedDate] ?? "";
  elements.datePicker.value = selectedDate;
  elements.entryDate.value = selectedDate;
  elements.selectedDateBadge.textContent = formatDateShort(selectedDate);
  elements.heroTitle.textContent = isToday(selectedDate)
    ? "Today"
    : formatDateLong(selectedDate);
  elements.heroSubtitle.textContent = `Tracking meals for ${formatDateLong(
    selectedDate,
  )}.`;
  elements.consumedCalories.textContent = totalCalories;
  elements.remainingCalories.textContent = remaining;
  elements.entryCount.textContent = selectedEntries.length;
  elements.quotaLabel.textContent = `Quota ${quota} kcal`;
  elements.progressPercent.textContent = `${Math.round(progress)}%`;
  elements.progressBar.style.width = `${progress}%`;
  elements.progressBar.classList.toggle("over", totalCalories > quota && quota > 0);
  elements.entriesHeadingDate.textContent = formatDateShort(selectedDate);
  elements.entriesHeadingCount.textContent = `${selectedEntries.length} meal${
    selectedEntries.length === 1 ? "" : "s"
  }`;

  renderDayList();
  renderEntries(selectedEntries);
  renderEstimate();
}

function renderDayList() {
  const dates = new Set([
    state.selectedDate,
    ...Object.keys(state.data.quotaOverrides),
    ...state.data.entries.map((entry) => entry.date),
  ]);

  const orderedDates = [...dates].sort((a, b) => b.localeCompare(a));

  elements.dayList.innerHTML = "";

  orderedDates.forEach((date) => {
    const dayEntries = state.data.entries.filter((entry) => entry.date === date);
    const totalCalories = dayEntries.reduce((sum, entry) => sum + entry.calories, 0);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `day-item${date === state.selectedDate ? " active" : ""}`;
    button.innerHTML = `
      <span class="date-copy">
        <strong>${formatDateShort(date)}</strong>
        <span>${isToday(date) ? "Today" : formatWeekday(date)}</span>
      </span>
      <span class="day-stats">
        <strong>${totalCalories} kcal</strong>
        <span>${dayEntries.length} meal${dayEntries.length === 1 ? "" : "s"}</span>
      </span>
    `;
    button.addEventListener("click", () => updateSelectedDate(date));
    elements.dayList.appendChild(button);
  });
}

function renderEntries(entries) {
  elements.entriesList.innerHTML = "";
  elements.entriesEmpty.hidden = entries.length > 0;

  entries
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .forEach((entry) => {
      const fragment = elements.template.content.cloneNode(true);
      const card = fragment.querySelector(".entry-item");
      const image = fragment.querySelector(".entry-media");
      const mediaWrap = fragment.querySelector(".entry-media-wrap");
      const title = fragment.querySelector(".entry-title");
      const calories = fragment.querySelector(".entry-calories");
      const description = fragment.querySelector(".entry-description");
      const time = fragment.querySelector(".entry-time");
      const removeButton = fragment.querySelector(".entry-delete");

      title.textContent = entry.title;
      calories.textContent = `${entry.calories} kcal`;
      description.textContent = entry.description;
      time.textContent = formatTime(entry.createdAt);
      removeButton.addEventListener("click", () => deleteEntry(entry.id));

      if (entry.photo) {
        image.src = entry.photo;
      } else {
        mediaWrap.hidden = true;
      }

      elements.entriesList.appendChild(card);
    });
}

function refreshPhotoPreview() {
  elements.photoPreview.innerHTML = "";
  elements.photoPreview.classList.toggle("empty", !state.pendingPhoto);

  if (!state.pendingPhoto) {
    elements.photoPreview.textContent = "No photo selected";
    return;
  }

  const img = document.createElement("img");
  img.src = state.pendingPhoto;
  img.alt = "Selected meal preview";
  elements.photoPreview.appendChild(img);
}

function renderEstimate() {
  const estimate = state.estimate;
  const isVisible = Boolean(estimate);

  elements.estimateButton.disabled = state.isEstimating;
  elements.estimateButton.textContent = state.isEstimating
    ? "Estimating..."
    : "Estimate calories with AI";
  elements.estimateResult.hidden = !isVisible;

  if (!isVisible) {
    return;
  }

  elements.estimateMealName.textContent = estimate.mealName || "Meal estimate";
  elements.estimateConfidence.textContent = `${capitalize(estimate.confidence)} confidence`;
  elements.estimateCalories.textContent = `${estimate.estimatedCalories} kcal`;
  elements.estimateSummary.textContent = estimate.summary || "";
  elements.estimateReasoning.textContent = estimate.reasoning || "";
}

function setEstimateStatus(message) {
  elements.estimateStatus.textContent = message;
}

function resolveEstimateEndpoint() {
  return "/.netlify/functions/estimate-calories";
}

function getQuotaForDate(date) {
  return state.data.quotaOverrides[date] ?? state.data.defaultQuota;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaultState();
    }

    const parsed = JSON.parse(raw);
    return {
      defaultQuota: Number(parsed.defaultQuota) || 2000,
      quotaOverrides: parsed.quotaOverrides || {},
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    };
  } catch (error) {
    console.warn("Could not load saved calorie data", error);
    return defaultState();
  }
}

function defaultState() {
  return {
    defaultQuota: 2000,
    quotaOverrides: {},
    entries: [],
  };
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split("T")[0];
}

function isToday(date) {
  return date === todayISO();
}

function formatDateShort(date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

function formatDateLong(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

function formatWeekday(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
  }).format(new Date(`${date}T00:00:00`));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function capitalize(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
}
