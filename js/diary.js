(() => {
  "use strict";

  const demoPetId = "demo-mars";
  const storageKey = "pukhnastyi-pet-diaries-v1";
  const legacyStorageKey = "pukhnastyi-mars-diary-v1";
  const noteForm = document.getElementById("note-form");
  const noteField = document.getElementById("note");
  const noteLabel = document.getElementById("note-label");
  const noteStatus = document.getElementById("note-save-status");
  const rationForm = document.getElementById("ration-form");
  const rationList = document.getElementById("ration-list");
  const rationHistory = document.getElementById("ration-history");
  const rationDate = document.getElementById("ration-date");
  const foodField = document.getElementById("ration-food");
  const gramsField = document.getElementById("ration-grams");
  const rationSubmit = document.getElementById("ration-submit");
  const rationCancel = document.getElementById("ration-cancel");
  const rationActionButtons = Array.from(
    document.querySelectorAll("[data-ration-action]"),
  );
  const dateFormatter = new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const timeFormatter = new Intl.DateTimeFormat("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (
    !noteForm ||
    !noteField ||
    !noteLabel ||
    !noteStatus ||
    !rationForm ||
    !rationList ||
    !rationHistory ||
    !rationDate ||
    !foodField ||
    !gramsField ||
    !rationSubmit ||
    !rationCancel
  ) {
    console.error("Pet diary initialization stopped: required diary elements are missing.");
    return;
  }

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const defaultDiary = {
    note: noteField.value,
    ration: Array.from(rationList.querySelectorAll("[data-food]"), (item) => ({
      name: item.dataset.food,
      grams: Number(item.dataset.grams),
    })),
    history: Array.from(rationHistory.querySelectorAll("li"), (item) =>
      item.textContent.trim().replace(/\s+/g, " "),
    ),
    rationDate: rationDate.dateTime,
    weightLog: null,
  };
  const diaries = { [demoPetId]: defaultDiary };
  let activePetId = demoPetId;
  let activePetName = "Марс";
  let diary = defaultDiary;
  let rationMode = "add";

  function isDateString(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }

  function isValidWeightLog(weightLog) {
    return (
      weightLog === null ||
      (Array.isArray(weightLog) &&
        weightLog.length <= 20 &&
        weightLog.every(
          (entry) =>
            entry &&
            Number.isFinite(entry.day) &&
            entry.day >= 0 &&
            Number.isFinite(entry.weightKg) &&
            entry.weightKg >= 0.001 &&
            entry.weightKg <= 60 &&
            isDateString(entry.date),
        ))
    );
  }

  function isValidDiary(value) {
    return (
      value &&
      typeof value.note === "string" &&
      Array.isArray(value.ration) &&
      value.ration.every(
        (item) =>
          item &&
          typeof item.name === "string" &&
          item.name.trim() !== "" &&
          Number.isInteger(item.grams) &&
          item.grams > 0 &&
          item.grams <= 10000,
      ) &&
      Array.isArray(value.history) &&
      value.history.every((item) => typeof item === "string") &&
      isDateString(value.rationDate) &&
      isValidWeightLog(value.weightLog)
    );
  }

  function setStatus(element, message, isError) {
    element.classList.toggle("badge--success", !isError);
    element.classList.toggle("badge--warning", isError);
    element.querySelector("span").textContent = message;
  }

  function persistDiaries() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(diaries));
      return true;
    } catch (error) {
      console.error("Pet diary data could not be saved to this browser.", error);
      setStatus(noteStatus, "Не вдалося зберегти записи в цьому браузері.", true);
      return false;
    }
  }

  try {
    const savedDiaries = localStorage.getItem(storageKey);
    if (savedDiaries !== null) {
      const parsedDiaries = JSON.parse(savedDiaries);
      if (!parsedDiaries || typeof parsedDiaries !== "object" || Array.isArray(parsedDiaries)) {
        throw new Error("Stored pet diary data has an invalid format.");
      }
      for (const [petId, savedDiary] of Object.entries(parsedDiaries)) {
        if (isValidDiary(savedDiary)) {
          diaries[petId] = savedDiary;
        } else {
          console.error(`Ignoring invalid diary data for profile ${petId}.`);
        }
      }
    } else {
      const legacyDiary = localStorage.getItem(legacyStorageKey);
      if (legacyDiary !== null) {
        const parsedLegacyDiary = JSON.parse(legacyDiary);
        if (!isValidDiary({ ...parsedLegacyDiary, weightLog: null })) {
          throw new Error("Stored Mars diary data has an invalid format.");
        }
        diaries[demoPetId] = {
          ...parsedLegacyDiary,
          weightLog: null,
        };
      }
    }
  } catch (error) {
    console.error("Pet diary data could not be loaded from this browser.", error);
    setStatus(noteStatus, "Не вдалося завантажити збережені записи.", true);
  }

  function createEmptyDiary(profile) {
    const today = localDateString(new Date());
    const hasStartingWeight =
      Number.isFinite(profile.currentWeightKg) &&
      profile.currentWeightKg >= 1 &&
      profile.currentWeightKg <= 60;
    return {
      note: "",
      ration: [],
      history: [],
      rationDate: today,
      weightLog: hasStartingWeight
        ? [{ day: 0, weightKg: profile.currentWeightKg, date: today }]
        : [],
    };
  }

  function formatFood(item) {
    return `${item.grams} г ${item.name}`;
  }

  function renderRation() {
    rationList.replaceChildren();
    for (const item of diary.ration) {
      const listItem = document.createElement("li");
      listItem.textContent = formatFood(item);
      rationList.append(listItem);
    }

    rationHistory.replaceChildren();
    for (const entry of diary.history.slice(0, 3)) {
      const listItem = document.createElement("li");
      listItem.className =
        "flex items-center gap-4 border-b border-border pb-4";
      const icon = document.createElement("span");
      icon.className =
        "grid h-8 w-8 flex-none place-items-center rounded-lg bg-success-bg text-success";
      const iconSvg = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      iconSvg.setAttribute("class", "h-5 w-5 flex-none");
      iconSvg.setAttribute("aria-hidden", "true");
      const iconUse = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "use",
      );
      iconUse.setAttribute("href", "#icon-check");
      iconSvg.append(iconUse);
      icon.append(iconSvg);
      const text = document.createElement("p");
      text.className = "text-small";
      text.textContent = entry;
      listItem.append(icon, text);
      rationHistory.append(listItem);
    }

    rationDate.dateTime = diary.rationDate;
    rationDate.textContent = dateFormatter.format(
      new Date(`${diary.rationDate}T00:00:00`),
    );
  }

  function renderDiary() {
    noteField.value = diary.note;
    noteField.setCustomValidity("");
    noteLabel.textContent = `Як почувається ${activePetName}?`;
    setStatus(noteStatus, "Збережено в цьому браузері", false);
    renderRation();
  }

  function dispatchActiveProfile(profile) {
    window.dispatchEvent(
      new CustomEvent("pet-profile-changed", {
        detail: {
          ...profile,
          weightLog: diary.weightLog,
        },
      }),
    );
  }

  window.addEventListener("pet-profile-selected", (event) => {
    const { profile, weightUpdated } = event.detail || {};
    if (!profile || typeof profile.id !== "string") {
      console.error("Pet diary received an invalid profile selection.");
      return;
    }

    activePetId = profile.id;
    activePetName = profile.name;
    if (!diaries[activePetId]) {
      diaries[activePetId] = createEmptyDiary(profile);
    } else if (weightUpdated) {
      const existingLog = diaries[activePetId].weightLog;
      if (Number.isFinite(profile.currentWeightKg)) {
        const updatedLog = Array.isArray(existingLog) ? [...existingLog] : [];
        const lastEntry = updatedLog[updatedLog.length - 1];
        if (lastEntry) {
          updatedLog[updatedLog.length - 1] = {
            ...lastEntry,
            weightKg: profile.currentWeightKg,
          };
        } else {
          updatedLog.push({
            day: 0,
            weightKg: profile.currentWeightKg,
            date: localDateString(new Date()),
          });
        }
        diaries[activePetId].weightLog = updatedLog.slice(-20);
      } else {
        diaries[activePetId].weightLog = [];
      }
    }
    diary = diaries[activePetId];
    renderDiary();
    dispatchActiveProfile(profile);
    persistDiaries();
  });

  window.addEventListener("pet-weight-log-changed", (event) => {
    const { profileId, weightLog, latest, minKg, maxKg } = event.detail || {};
    if (
      typeof profileId !== "string" ||
      !(weightLog === null || Array.isArray(weightLog)) ||
      !isValidWeightLog(weightLog) ||
      !diaries[profileId]
    ) {
      console.error("Pet diary received an invalid weight log.");
      return;
    }
    diaries[profileId].weightLog = weightLog;
    if (profileId === activePetId) {
      diary = diaries[profileId];
    }
    persistDiaries();
    window.dispatchEvent(
      new CustomEvent("pet-profile-weight-updated", {
        detail: {
          profileId,
          weightKg: latest?.weightKg ?? null,
          date: latest?.date ?? null,
        },
      }),
    );
    if (
      Number.isFinite(minKg) &&
      Number.isFinite(maxKg) &&
      minKg < maxKg
    ) {
      window.dispatchEvent(
        new CustomEvent("pet-profile-range-updated", {
          detail: { profileId, minKg, maxKg },
        }),
      );
    }
  });

  window.addEventListener("pet-weight-range-changed", (event) => {
    const { profileId, minKg, maxKg } = event.detail || {};
    if (
      typeof profileId !== "string" ||
      !diaries[profileId] ||
      !Number.isFinite(minKg) ||
      !Number.isFinite(maxKg) ||
      minKg >= maxKg
    ) {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("pet-profile-range-updated", {
        detail: { profileId, minKg, maxKg },
      }),
    );
  });
  function openRationForm(mode) {
    rationMode = mode;
    rationSubmit.textContent =
      mode === "replace" ? "Зберегти новий раціон" : "Додати до раціону";
    setRationFormVisible(true);
    foodField.focus();
  }

  function setRationFormVisible(visible) {
    rationForm.hidden = !visible;
    rationForm.classList.toggle("hidden", !visible);
    rationForm.classList.toggle("grid", visible);
    rationActionButtons.forEach((button) => {
      button.classList.toggle("hidden", visible);
    });
  }

  rationActionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      openRationForm(button.dataset.rationAction);
    });
  });

  rationCancel.addEventListener("click", () => {
    rationForm.reset();
    setRationFormVisible(false);
  });

  rationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!rationForm.reportValidity()) {
      return;
    }

    const item = {
      name: foodField.value.trim(),
      grams: Number(gramsField.value),
    };
    if (!item.name || !Number.isInteger(item.grams) || item.grams < 1) {
      return;
    }

    if (rationMode === "replace") {
      if (diary.ration.length > 0) {
        const previousRation = diary.ration.map(formatFood).join(", ");
        if (diary.history[0] !== previousRation) {
          diary.history.unshift(previousRation);
        }
        diary.history = diary.history.slice(0, 3);
      }
      diary.ration = [item];
    } else {
      diary.ration = [...diary.ration, item];
    }
    diary.rationDate = localDateString(new Date());
    renderRation();
    persistDiaries();
    rationForm.reset();
    setRationFormVisible(false);
  });

  noteForm.addEventListener("input", () => {
    noteField.setCustomValidity("");
    setStatus(noteStatus, "Є незбережені зміни.", false);
  });

  noteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const note = noteField.value.trim();
    if (!note) {
      noteField.setCustomValidity("Введіть текст нотатки.");
      noteField.reportValidity();
      return;
    }
    noteField.setCustomValidity("");
    diary.note = note;
    if (persistDiaries()) {
      const savedAt = timeFormatter.format(new Date());
      setStatus(noteStatus, `Збережено о ${savedAt}.`, false);
    }
  });
})();
