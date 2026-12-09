(() => {
  "use strict";

  const profilesKey = "pukhnastyi-pet-profiles-v1";
  const diariesKey = "pukhnastyi-pet-diaries-v1";
  const sessionKey = "pukhnastyi-pet-session-v1";
  const maxPhotoBytes = 500 * 1024;
  const maxPhotos = 6;
  const today = localDateString(new Date());
  const dateFormatter = new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const elements = {
    heading: document.getElementById("pet-heading"),
    summary: document.getElementById("pet-summary"),
    pageStatus: document.getElementById("pet-page-status"),
    logout: document.getElementById("pet-logout"),
    noteForm: document.getElementById("note-form"),
    noteText: document.getElementById("note-text"),
    noteStatus: document.getElementById("note-status"),
    emptyNotesState: document.getElementById("empty-notes-state"),
    notesList: document.getElementById("notes-list"),
    foodForm: document.getElementById("food-form"),
    foodName: document.getElementById("food-name"),
    foodGrams: document.getElementById("food-grams"),
    foodSubmit: document.getElementById("food-submit"),
    foodCancel: document.getElementById("food-cancel"),
    foodStatus: document.getElementById("food-status"),
    addFoodButton: document.getElementById("add-food-button"),
    replaceFoodButton: document.getElementById("replace-food-button"),
    foodRationDate: document.getElementById("food-ration-date"),
    emptyFoodState: document.getElementById("empty-food-state"),
    foodList: document.getElementById("food-list"),
    emptyFoodHistoryState: document.getElementById("empty-food-history-state"),
    foodHistoryList: document.getElementById("food-history-list"),
    photoForm: document.getElementById("photo-form"),
    photoFile: document.getElementById("photo-file"),
    photoStatus: document.getElementById("photo-status"),
    emptyGalleryState: document.getElementById("empty-gallery-state"),
    photoGallery: document.getElementById("photo-gallery"),
  };
  const tabs = Array.from(document.querySelectorAll("[data-tab]"));
  const panels = Array.from(document.querySelectorAll("[data-tab-panel]"));
  const params = new URLSearchParams(location.search);
  const petId = params.get("id");
  let profileState;
  let pet;
  let diary;
  let foodMode = "add";

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatDate(dateString) {
    if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return "Дата не вказана";
    }
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return "Дата не вказана";
    }
    return dateFormatter.format(date);
  }

  function showPageError(message, error) {
    if (error) {
      console.error(message, error);
    }
    elements.pageStatus.textContent = message;
  }

  function readJson(key, fallback) {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? fallback : JSON.parse(saved);
    } catch (error) {
      showPageError("Не вдалося завантажити збережені дані.", error);
      return null;
    }
  }

  function saveDiary() {
    try {
      diaryMap[petId] = diary;
      localStorage.setItem(diariesKey, JSON.stringify(diaryMap));
      return true;
    } catch (error) {
      console.error("Pet diary could not be saved to this browser.", error);
      elements.pageStatus.textContent =
        "Не вдалося зберегти запис. Перевірте вільне місце в браузері.";
      return false;
    }
  }

  function commitDiary(update, render = renderAll) {
    const previousDiary = { ...diary };
    update();
    if (!saveDiary()) {
      diary = previousDiary;
      diaryMap[petId] = diary;
      render();
      return false;
    }
    render();
    elements.pageStatus.textContent = "Зміни збережено в цьому браузері.";
    return true;
  }

  function makeId() {
    return `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function createListItem(title, detail) {
    const item = document.createElement("li");
    item.className = "rounded-xl border border-border p-4";
    const primary = document.createElement("p");
    primary.className = "font-semibold";
    primary.textContent = title;
    const secondary = document.createElement("p");
    secondary.className = "mt-1 text-small text-muted";
    secondary.textContent = detail;
    item.append(primary, secondary);
    return item;
  }

  function formatFood(portion) {
    return `${portion.grams} г ${portion.name}`;
  }

  function renderNotes() {
    const notes = Array.isArray(diary.notes) ? [...diary.notes] : [];
    elements.emptyNotesState.hidden = notes.length > 0;
    elements.notesList.replaceChildren();
    for (const note of notes.reverse()) {
      elements.notesList.append(
        createListItem(note.text, formatDate(note.date)),
      );
    }
  }

  function renderFood() {
    const portions = Array.isArray(diary.ration) ? [...diary.ration] : [];
    elements.emptyFoodState.hidden = portions.length > 0;
    elements.foodRationDate.textContent = `Останнє оновлення: ${formatDate(diary.rationDate)}`;
    elements.foodList.replaceChildren();
    for (const portion of portions) {
      const item = document.createElement("li");
      item.textContent = formatFood(portion);
      elements.foodList.append(item);
    }

    const history = Array.isArray(diary.history) ? diary.history.slice(0, 3) : [];
    elements.emptyFoodHistoryState.hidden = history.length > 0;
    elements.foodHistoryList.replaceChildren();
    for (const previousRation of history) {
      elements.foodHistoryList.append(
        createListItem(previousRation, "Попередній раціон"),
      );
    }
  }

  function renderGallery() {
    const photos = Array.isArray(diary.gallery) ? diary.gallery : [];
    elements.emptyGalleryState.hidden = photos.length > 0;
    elements.photoGallery.replaceChildren();
    for (const photo of photos) {
      const card = document.createElement("article");
      card.className = "card grid gap-3";
      const image = document.createElement("img");
      image.className = "aspect-square w-full rounded-xl object-cover";
      image.src = photo.dataUrl;
      image.alt = `Фото ${pet.name}`;
      const caption = document.createElement("p");
      caption.className = "text-small text-muted";
      caption.textContent = formatDate(photo.date);
      const removeButton = document.createElement("button");
      removeButton.className = "btn btn--outline btn--sm justify-self-start";
      removeButton.type = "button";
      removeButton.dataset.removePhoto = photo.id;
      removeButton.textContent = "Видалити фото";
      card.append(image, caption, removeButton);
      elements.photoGallery.append(card);
    }
  }

  function renderAll() {
    renderNotes();
    renderFood();
    renderGallery();
  }

  function setTab(tabName, focusTab) {
    for (const tab of tabs) {
      const selected = tab.dataset.tab === tabName;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle("btn--primary", selected);
      tab.classList.toggle("btn--outline", !selected);
      if (selected && focusTab) {
        tab.focus();
      }
    }
    for (const panel of panels) {
      const visible = panel.dataset.tabPanel === tabName;
      panel.hidden = !visible;
      panel.classList.toggle("hidden", !visible);
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => setTab(tab.dataset.tab, false));
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
        return;
      }
      event.preventDefault();
      const offset = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (index + offset + tabs.length) % tabs.length;
      setTab(tabs[nextIndex].dataset.tab, true);
    });
  });

  elements.noteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!elements.noteForm.reportValidity()) {
      return;
    }
    const text = elements.noteText.value.trim();
    if (!text) {
      elements.noteText.setCustomValidity("Введіть текст нотатки.");
      elements.noteText.reportValidity();
      return;
    }
    elements.noteText.setCustomValidity("");
    const saved = commitDiary(() => {
      const notes = Array.isArray(diary.notes) ? diary.notes : [];
      diary.notes = [...notes, { id: makeId(), text, date: today }];
      diary.note = text;
    }, renderNotes);
    if (saved) {
      elements.noteForm.reset();
      elements.noteStatus.textContent = "Нотатку збережено.";
    }
  });

  elements.noteText.addEventListener("input", () => {
    elements.noteText.setCustomValidity("");
    elements.noteStatus.textContent = "";
  });

  function openFoodForm(mode) {
    foodMode = mode;
    elements.foodSubmit.textContent =
      mode === "replace" ? "Зберегти новий раціон" : "Додати до раціону";
    elements.foodStatus.textContent = "";
    setFoodFormVisible(true);
    elements.foodName.focus();
  }

  function setFoodFormVisible(visible) {
    elements.foodForm.hidden = !visible;
    elements.foodForm.classList.toggle("hidden", !visible);
    elements.foodForm.classList.toggle("grid", visible);
    elements.addFoodButton.parentElement.classList.toggle("hidden", visible);
    elements.addFoodButton.parentElement.classList.toggle("flex", !visible);
  }

  elements.addFoodButton.addEventListener("click", () => openFoodForm("add"));
  elements.replaceFoodButton.addEventListener("click", () =>
    openFoodForm("replace"),
  );

  elements.foodCancel.addEventListener("click", () => {
    elements.foodForm.reset();
    setFoodFormVisible(false);
    elements.foodName.setCustomValidity("");
    elements.foodGrams.setCustomValidity("");
    elements.foodStatus.textContent = "";
    (foodMode === "replace"
      ? elements.replaceFoodButton
      : elements.addFoodButton
    ).focus();
  });

  elements.foodForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!elements.foodForm.reportValidity()) {
      return;
    }
    const name = elements.foodName.value.trim();
    const grams = Number(elements.foodGrams.value);
    if (!name || !Number.isInteger(grams) || grams < 1) {
      if (!name) {
        elements.foodName.setCustomValidity("Вкажіть назву корму або продукту.");
        elements.foodName.reportValidity();
      } else {
        elements.foodGrams.setCustomValidity("Вкажіть кількість від 1 до 10 000 г.");
        elements.foodGrams.reportValidity();
      }
      return;
    }
    elements.foodName.setCustomValidity("");
    elements.foodGrams.setCustomValidity("");
    const mode = foodMode;
    const saved = commitDiary(() => {
      let ration = Array.isArray(diary.ration) ? diary.ration : [];
      let history = Array.isArray(diary.history) ? diary.history : [];
      if (mode === "replace") {
        const previousRation = ration.map(formatFood).join(", ");
        if (previousRation && history[0] !== previousRation) {
          history = [previousRation, ...history];
        }
        diary.history = history.slice(0, 3);
        ration = [];
      }
      diary.ration = [...ration, { id: makeId(), name, grams, date: today }];
      diary.rationDate = today;
    }, renderFood);
    if (saved) {
      elements.foodForm.reset();
      setFoodFormVisible(false);
      elements.foodStatus.textContent =
        mode === "replace"
          ? "Новий раціон збережено."
          : "Додано до раціону.";
    }
  });

  elements.foodName.addEventListener("input", () => {
    elements.foodName.setCustomValidity("");
    elements.foodStatus.textContent = "";
  });
  elements.foodGrams.addEventListener("input", () => {
    elements.foodGrams.setCustomValidity("");
    elements.foodStatus.textContent = "";
  });

  function readPhoto(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("The selected photo could not be read."));
        }
      });
      reader.addEventListener("error", () => {
        reject(reader.error || new Error("The selected photo could not be read."));
      });
      reader.readAsDataURL(file);
    });
  }

  elements.photoForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!elements.photoForm.reportValidity()) {
      return;
    }
    const file = elements.photoFile.files[0];
    if (
      !file ||
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > maxPhotoBytes
    ) {
      elements.photoStatus.textContent =
        "Оберіть PNG, JPEG або WebP розміром до 500 КБ.";
      return;
    }
    if ((diary.gallery || []).length >= maxPhotos) {
      elements.photoStatus.textContent =
        "У галереї вже є 6 фото. Видаліть одне, щоб додати інше.";
      return;
    }
    try {
      const dataUrl = await readPhoto(file);
      const saved = commitDiary(() => {
        const gallery = Array.isArray(diary.gallery) ? diary.gallery : [];
        diary.gallery = [...gallery, {
          id: makeId(),
          dataUrl,
          date: today,
        }];
      }, renderGallery);
      if (saved) {
        elements.photoForm.reset();
        elements.photoStatus.textContent = "Фото додано до галереї.";
      }
    } catch (error) {
      console.error("Pet gallery photo could not be read.", error);
      elements.photoStatus.textContent = "Не вдалося прочитати фото.";
    }
  });

  elements.photoGallery.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-photo]");
    if (!button) {
      return;
    }
    const photoId = button.dataset.removePhoto;
    const saved = commitDiary(() => {
      diary.gallery = (diary.gallery || []).filter(
        (photo) => photo.id !== photoId,
      );
    }, renderGallery);
    if (saved) {
      elements.photoStatus.textContent = "Фото видалено.";
    }
  });

  elements.logout.addEventListener("click", () => {
    sessionStorage.removeItem(sessionKey);
    location.href = "pets.html?mode=login";
  });

  const sessionEmail = sessionStorage.getItem(sessionKey);
  profileState = readJson(profilesKey, null);
  if (
    !profileState ||
    !profileState.owner ||
    sessionEmail !== profileState.owner.email.toLowerCase()
  ) {
    location.replace("pets.html?mode=login");
    return;
  }

  pet = profileState.pets.find((item) => item.id === petId);
  if (!pet) {
    location.replace("pets.html");
    return;
  }

  const diaryMap = readJson(diariesKey, {});
  if (!diaryMap || typeof diaryMap !== "object" || Array.isArray(diaryMap)) {
    showPageError("Не вдалося прочитати щоденники з цього браузера.");
    return;
  }
  diary = diaryMap[petId] || {
    note: "",
    notes: [],
    ration: [],
    history: [],
    rationDate: today,
    weightLog: [],
    gallery: [],
  };
  if (!Array.isArray(diary.weightLog)) {
    diary.weightLog = [];
  }
  diary.weightLog.sort((a, b) => a.date.localeCompare(b.date));
  if (
    diary.weightLog.length === 0 &&
    Number.isFinite(pet.currentWeightKg) &&
    typeof pet.currentWeightDate === "string"
  ) {
    diary.weightLog.push({
      day: 0,
      weightKg: pet.currentWeightKg,
      date: pet.currentWeightDate,
    });
  }
  if (!Array.isArray(diary.notes)) {
    diary.notes = diary.note
      ? [{ id: makeId(), text: diary.note, date: today }]
      : [];
  }
  if (!Array.isArray(diary.gallery)) {
    diary.gallery = [];
  }
  if (!Array.isArray(diary.history)) {
    diary.history = [];
  }

  elements.heading.textContent = `Щоденник ${pet.name}`;
  elements.summary.textContent = [
    pet.species === "Інша тварина" && pet.speciesDetail
      ? pet.speciesDetail
      : pet.species,
    pet.breed,
  ]
    .filter(Boolean)
    .join(" · ");
  renderAll();

  window.addEventListener("pet-weight-log-changed", (event) => {
    const detail = event.detail || {};
    if (detail.profileId !== pet.id) {
      return;
    }
    if (
      !Array.isArray(detail.weightLog) ||
      !detail.weightLog.every(
        (entry) =>
          entry &&
          Number.isInteger(entry.day) &&
          entry.day >= 0 &&
          Number.isFinite(entry.weightKg) &&
          entry.weightKg >= 0.001 &&
          entry.weightKg <= 60 &&
          formatDate(entry.date) !== "Дата не вказана",
      )
    ) {
      showPageError("Не вдалося зберегти зважування: отримано некоректні дані.");
      return;
    }

    const previousDiary = { ...diary };
    const previousWeight = pet.currentWeightKg;
    const previousDate = pet.currentWeightDate;
    let previousDiaryStorage;
    let previousProfileStorage;
    let hasStorageSnapshot = false;

    try {
      previousDiaryStorage = localStorage.getItem(diariesKey);
      previousProfileStorage = localStorage.getItem(profilesKey);
      hasStorageSnapshot = true;
      diary.weightLog = detail.weightLog.map((entry) => ({ ...entry }));
      const latest = diary.weightLog[diary.weightLog.length - 1] || null;
      pet.currentWeightKg = latest ? latest.weightKg : null;
      pet.currentWeightDate = latest ? latest.date : null;
      diaryMap[petId] = diary;
      localStorage.setItem(diariesKey, JSON.stringify(diaryMap));
      localStorage.setItem(profilesKey, JSON.stringify(profileState));
      elements.pageStatus.textContent = "Зважування збережено.";
    } catch (error) {
      diary = previousDiary;
      pet.currentWeightKg = previousWeight;
      pet.currentWeightDate = previousDate;
      diaryMap[petId] = diary;
      if (hasStorageSnapshot) {
        try {
          if (previousDiaryStorage === null) {
            localStorage.removeItem(diariesKey);
          } else {
            localStorage.setItem(diariesKey, previousDiaryStorage);
          }
          if (previousProfileStorage === null) {
            localStorage.removeItem(profilesKey);
          } else {
            localStorage.setItem(profilesKey, previousProfileStorage);
          }
        } catch (restoreError) {
          console.error("Pet weight data rollback failed.", restoreError);
        }
      }
      showPageError(
        "Не вдалося зберегти зважування. Перевірте вільне місце в браузері.",
        error,
      );
    }
  });

  window.addEventListener("pet-weight-range-changed", (event) => {
    const detail = event.detail || {};
    if (detail.profileId !== pet.id) {
      return;
    }
    if (
      !Number.isFinite(detail.minKg) ||
      !Number.isFinite(detail.maxKg) ||
      detail.minKg < 0.001 ||
      detail.maxKg > 60 ||
      detail.minKg >= detail.maxKg
    ) {
      showPageError("Не вдалося зберегти норму ваги: перевірте її межі.");
      return;
    }

    const previousMin = pet.healthyMinKg;
    const previousMax = pet.healthyMaxKg;
    pet.healthyMinKg = detail.minKg;
    pet.healthyMaxKg = detail.maxKg;
    try {
      localStorage.setItem(profilesKey, JSON.stringify(profileState));
      elements.pageStatus.textContent = "Норму ваги збережено.";
    } catch (error) {
      pet.healthyMinKg = previousMin;
      pet.healthyMaxKg = previousMax;
      showPageError("Не вдалося зберегти норму ваги. Перевірте вільне місце в браузері.", error);
    }
  });

  window.dispatchEvent(
    new CustomEvent("pet-profile-changed", {
      detail: {
        id: pet.id,
        name: pet.name,
        weightLog: diary.weightLog.map((entry) => ({ ...entry })),
        healthyMinKg: Number.isFinite(pet.healthyMinKg)
          ? pet.healthyMinKg
          : null,
        healthyMaxKg: Number.isFinite(pet.healthyMaxKg)
          ? pet.healthyMaxKg
          : null,
      },
    }),
  );
})();
