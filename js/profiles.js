(() => {
  "use strict";

  const demoPetId = "demo-mars";
  const storageKey = "pukhnastyi-pet-profiles-v1";
  const today = new Date();
  const todayString = localDateString(today);
  const dateFormatter = new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const elements = {
    registerButton: document.getElementById("register-owner-button"),
    heroRegisterButton: document.getElementById("hero-register-owner-button"),
    heroRegisterLabel: document.getElementById("hero-register-owner-label"),
    footerRegisterButton: document.getElementById("footer-register-owner-button"),
    gateRegisterButton: document.getElementById("register-owner-from-gate"),
    createFirstPetButton: document.getElementById("create-first-pet"),
    ownerRequiredState: document.getElementById("owner-required-state"),
    firstPetRequiredState: document.getElementById("first-pet-required-state"),
    petDiaryContent: document.getElementById("pet-diary-content"),
    weightCheckSection: document.getElementById("weight-check"),
    profileSelect: document.getElementById("pet-profile-select"),
    addButton: document.getElementById("add-pet-profile"),
    editButton: document.getElementById("edit-pet-profile"),
    dialog: document.getElementById("pet-profile-dialog"),
    dialogTitle: document.getElementById("pet-profile-dialog-title"),
    form: document.getElementById("pet-profile-form"),
    closeButton: document.getElementById("close-pet-profile-dialog"),
    cancelButton: document.getElementById("cancel-pet-profile"),
    saveButton: document.getElementById("save-pet-profile"),
    formStatus: document.getElementById("pet-profile-form-status"),
    ownerFields: document.getElementById("owner-profile-fields"),
    petFields: document.getElementById("pet-profile-fields"),
    ownerName: document.getElementById("owner-name"),
    ownerNameError: document.getElementById("owner-name-error"),
    ownerEmail: document.getElementById("owner-email"),
    ownerEmailError: document.getElementById("owner-email-error"),
    petName: document.getElementById("pet-name"),
    petNameError: document.getElementById("pet-name-error"),
    petSpecies: document.getElementById("pet-species"),
    petBreed: document.getElementById("pet-breed"),
    petSex: document.getElementById("pet-sex"),
    petBirthdate: document.getElementById("pet-birthdate"),
    petBirthdateError: document.getElementById("pet-birthdate-error"),
    petPhoto: document.getElementById("pet-photo"),
    petPhotoError: document.getElementById("pet-photo-error"),
    photoPreview: document.getElementById("pet-photo-preview"),
    currentWeight: document.getElementById("pet-current-weight"),
    weightMin: document.getElementById("pet-weight-min"),
    weightMax: document.getElementById("pet-weight-max"),
    cardName: document.getElementById("pet-profile-name"),
    cardSummary: document.getElementById("pet-profile-summary"),
    cardImage: document.getElementById("pet-profile-image"),
    cardImagePlaceholder: document.getElementById(
      "pet-profile-image-placeholder",
    ),
    cardStatus: document.getElementById("pet-profile-status"),
    cardRangeLabel: document.getElementById("pet-profile-range-label"),
    cardRange: document.getElementById("pet-profile-range"),
    latestWeight: document.getElementById("diary-latest-weight"),
    latestWeighingDate: document.getElementById(
      "diary-latest-weighing-date",
    ),
    diaryTitle: document.getElementById("diary-title"),
    ownerGreeting: document.getElementById("owner-greeting"),
    weightTitle: document.getElementById("weight-check-title"),
    weightChartCaption: document.getElementById("weight-chart-caption"),
  };

  if (Object.values(elements).some((element) => !element)) {
    console.error("Pet profile initialization stopped: required profile elements are missing.");
    return;
  }

  const demoProfile = {
    id: demoPetId,
    name: "Марс",
    species: "Собака",
    breed: "Вельш-коргі",
    sex: "Самець",
    birthDate: "2023-10-07",
    photoSrc: "assets/images/mars.webp",
    photoDataUrl: null,
    currentWeightKg: 12,
    currentWeightDate: todayString,
    healthyMinKg: 10,
    healthyMaxKg: 13,
  };

  let owner = null;
  let pets = [];
  let activePetId = null;
  let dialogMode = "create";
  let editedPetId = null;
  let previewObjectUrl = null;
  let loadError = "";
  let lastFocusedElement = null;

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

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

  function isValidPet(pet) {
    return (
      pet &&
      typeof pet.id === "string" &&
      pet.id.startsWith("pet-") &&
      typeof pet.name === "string" &&
      pet.name.trim() !== "" &&
      ["Собака", "Кіт", "Інша тварина"].includes(pet.species) &&
      typeof pet.breed === "string" &&
      typeof pet.sex === "string" &&
      (pet.birthDate === null || isDateString(pet.birthDate)) &&
      (pet.photoDataUrl === null ||
        (typeof pet.photoDataUrl === "string" &&
          /^data:image\/(png|jpeg|webp);base64,/.test(pet.photoDataUrl) &&
          pet.photoDataUrl.length <= 2800000)) &&
      (pet.currentWeightKg === null ||
        (Number.isFinite(pet.currentWeightKg) &&
          pet.currentWeightKg >= 0.001 &&
          pet.currentWeightKg <= 60)) &&
      ((pet.healthyMinKg === null && pet.healthyMaxKg === null) ||
        (Number.isFinite(pet.healthyMinKg) &&
          Number.isFinite(pet.healthyMaxKg) &&
          pet.healthyMinKg >= 0.001 &&
          pet.healthyMaxKg <= 60 &&
          pet.healthyMinKg < pet.healthyMaxKg))
    );
  }

  function showFormStatus(message) {
    elements.formStatus.textContent = message;
    elements.formStatus.classList.remove("hidden");
  }

  function clearFormStatus() {
    elements.formStatus.textContent = "";
    elements.formStatus.classList.add("hidden");
  }

  function setFieldError(field, errorElement, message) {
    field.setCustomValidity(message);
    field.setAttribute("aria-invalid", String(Boolean(message)));
    errorElement.textContent = message;
    errorElement.hidden = !message;
    errorElement.classList.toggle("hidden", !message);
  }

  function validateOwnerName() {
    const length = Array.from(elements.ownerName.value.trim()).length;
    const message =
      length === 0
        ? "Введіть ім’я власника."
        : length < 2
          ? "Ім’я має містити щонайменше 2 символи."
          : length > 100
            ? "Ім’я має містити не більше 100 символів."
            : "";
    setFieldError(elements.ownerName, elements.ownerNameError, message);
    return !message;
  }

  function validateOwnerEmail() {
    const email = elements.ownerEmail.value.trim();
    const message = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? ""
      : "Введіть адресу у форматі name@example.com.";
    setFieldError(elements.ownerEmail, elements.ownerEmailError, message);
    return !message;
  }

  function validatePetName() {
    const length = Array.from(elements.petName.value.trim()).length;
    const message =
      length === 0
        ? "Введіть ім’я улюбленця."
        : length < 2
          ? "Ім’я має містити щонайменше 2 символи."
          : length > 50
            ? "Ім’я має містити не більше 50 символів."
            : "";
    setFieldError(elements.petName, elements.petNameError, message);
    return !message;
  }

  function validatePetBirthdate() {
    const message =
      elements.petBirthdate.value && elements.petBirthdate.value > todayString
        ? "Дата народження не може бути пізніше сьогодні."
        : "";
    setFieldError(
      elements.petBirthdate,
      elements.petBirthdateError,
      message,
    );
    return !message;
  }

  function validatePetPhoto() {
    const file = elements.petPhoto.files[0];
    const message =
      file &&
      (!["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 2 * 1024 * 1024)
        ? "Оберіть PNG, JPG або WebP розміром до 2 МБ."
        : "";
    setFieldError(elements.petPhoto, elements.petPhotoError, message);
    return !message;
  }

  function clearFieldErrors() {
    setFieldError(elements.ownerName, elements.ownerNameError, "");
    setFieldError(elements.ownerEmail, elements.ownerEmailError, "");
    setFieldError(elements.petName, elements.petNameError, "");
    setFieldError(
      elements.petBirthdate,
      elements.petBirthdateError,
      "",
    );
    setFieldError(elements.petPhoto, elements.petPhotoError, "");
  }

  function persistProfiles() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ owner, pets, activePetId }),
      );
      return true;
    } catch (error) {
      console.error("Pet profiles could not be saved to this browser.", error);
      if (elements.dialog.open) {
        showFormStatus(
          "Не вдалося зберегти профіль. Перевірте доступне місце у браузері.",
        );
      }
      return false;
    }
  }

  try {
    const savedState = localStorage.getItem(storageKey);
    if (savedState !== null) {
      const parsedState = JSON.parse(savedState);
      const validOwner =
        parsedState.owner === null ||
        (parsedState.owner &&
          typeof parsedState.owner.name === "string" &&
          typeof parsedState.owner.email === "string");
      if (
        !validOwner ||
        !Array.isArray(parsedState.pets) ||
        !parsedState.pets.every(isValidPet)
      ) {
        throw new Error("Stored pet profile data has an invalid format.");
      }
      owner = parsedState.owner;
      pets = parsedState.pets;
      activePetId = pets.some((pet) => pet.id === parsedState.activePetId)
        ? parsedState.activePetId
        : pets[0]?.id || null;
    }
  } catch (error) {
    console.error("Pet profiles could not be loaded from this browser.", error);
    loadError = "Не вдалося завантажити збережені профілі.";
  }

  function getProfile(id) {
    return id === demoPetId
      ? demoProfile
      : pets.find((pet) => pet.id === id) || null;
  }

  function formatKg(value) {
    return Number(value)
      .toFixed(3)
      .replace(/0+$/, "")
      .replace(/\.$/, "")
      .replace(".", ",");
  }

  function ukrainianPlural(value, one, few, many) {
    const lastTwo = value % 100;
    const last = value % 10;
    if (lastTwo >= 11 && lastTwo <= 14) {
      return many;
    }
    if (last === 1) {
      return one;
    }
    return last >= 2 && last <= 4 ? few : many;
  }

  function formatAge(birthDate) {
    if (!birthDate) {
      return "";
    }
    const [year, month, day] = birthDate.split("-").map(Number);
    let years = today.getFullYear() - year;
    let months = today.getMonth() + 1 - month;
    if (today.getDate() < day) {
      months -= 1;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    if (years < 0) {
      return "";
    }
    if (years > 0) {
      return `${years} ${ukrainianPlural(years, "рік", "роки", "років")}`;
    }
    return `${Math.max(months, 0)} ${ukrainianPlural(Math.max(months, 0), "місяць", "місяці", "місяців")}`;
  }

  function formatDate(dateString) {
    if (!isDateString(dateString)) {
      return "Ще не зважували";
    }
    const [year, month, day] = dateString.split("-").map(Number);
    return dateFormatter.format(new Date(year, month - 1, day));
  }

  function setStatusIcon(href) {
    const useElement = elements.cardStatus.querySelector("svg use");
    if (useElement) {
      useElement.setAttribute("href", href);
    }
  }

  function renderProfile(profile) {
    if (!profile) {
      return;
    }
    elements.cardName.textContent = profile.name;
    elements.diaryTitle.textContent = `Щоденник ${profile.name}`;
    elements.weightTitle.textContent = `Перевірте динаміку ваги ${profile.name}`;
    elements.weightChartCaption.textContent = `Динаміка ваги ${profile.name}`;
    elements.cardRangeLabel.textContent = `Здорова межа ${profile.name}`;

    const summary = [
      profile.species,
      profile.breed,
      profile.sex,
      formatAge(profile.birthDate),
    ].filter(Boolean);
    elements.cardSummary.textContent =
      summary.length > 0 ? summary.join(" · ") : profile.species;

    const photo = profile.photoDataUrl || profile.photoSrc;
    elements.cardImage.classList.toggle("hidden", !photo);
    elements.cardImagePlaceholder.classList.toggle("hidden", Boolean(photo));
    if (photo) {
      elements.cardImage.src = photo;
      elements.cardImage.alt = `Фото улюбленця ${profile.name}`;
    } else {
      elements.cardImage.removeAttribute("src");
      elements.cardImage.alt = "";
    }

    const hasRange =
      Number.isFinite(profile.healthyMinKg) &&
      Number.isFinite(profile.healthyMaxKg);
    elements.cardRange.textContent = hasRange
      ? `${formatKg(profile.healthyMinKg)}–${formatKg(profile.healthyMaxKg)} кг`
      : "Не вказано";

    const hasWeight = Number.isFinite(profile.currentWeightKg);
    if (hasWeight) {
      elements.latestWeight.textContent = `${formatKg(profile.currentWeightKg)} кг`;
      elements.latestWeighingDate.textContent = formatDate(
        profile.currentWeightDate,
      );
    } else {
      elements.latestWeight.textContent = "Не вказано";
      elements.latestWeighingDate.textContent = "Ще не зважували";
    }

    const inRange =
      hasWeight &&
      hasRange &&
      profile.currentWeightKg >= profile.healthyMinKg &&
      profile.currentWeightKg <= profile.healthyMaxKg;
    const statusText = !hasRange
      ? "Межу не вказано"
      : !hasWeight
        ? "Додайте перше зважування"
        : inRange
          ? "У межах норми"
          : "Поза здоровою межею";
    elements.cardStatus.querySelector("span").textContent = statusText;
    elements.cardStatus.classList.toggle(
      "badge--success",
      hasRange && hasWeight && inRange,
    );
    elements.cardStatus.classList.toggle(
      "badge--warning",
      hasRange && hasWeight && !inRange,
    );
    elements.cardStatus.classList.toggle("badge--info", !hasRange || !hasWeight);
    setStatusIcon(
      hasRange && hasWeight && inRange
        ? "#icon-circle-check"
        : "#icon-scale",
    );
    elements.editButton.classList.toggle("hidden", profile.id === demoPetId);
  }

  function renderPetOptions() {
    elements.profileSelect.replaceChildren();
    const option = document.createElement("option");
    option.value = demoProfile.id;
    option.textContent = `${demoProfile.name} — ${demoProfile.species}`;
    elements.profileSelect.append(option);
    elements.profileSelect.value = demoProfile.id;
  }

  function renderGreeting() {
    elements.ownerGreeting.textContent = "Демонстраційний щоденник Марса.";
  }

  function setVisible(element, visible) {
    element.hidden = !visible;
    element.classList.toggle("hidden", !visible);
  }

  function renderAccountState() {
    const hasOwner = owner !== null;
    setVisible(elements.ownerRequiredState, false);
    setVisible(elements.firstPetRequiredState, false);
    setVisible(elements.petDiaryContent, true);
    setVisible(elements.weightCheckSection, true);
    const ownerActionLabel = hasOwner ? "Мої улюбленці" : "Зареєструватися";
    elements.registerButton.textContent = ownerActionLabel;
    elements.heroRegisterLabel.textContent = hasOwner
      ? "Увійти"
      : ownerActionLabel;
    elements.heroRegisterButton.firstElementChild.classList.toggle(
      "hidden",
      hasOwner,
    );
    elements.footerRegisterButton.textContent = ownerActionLabel;
  }

  function selectPet(id, weightUpdated = false) {
    const profile = getProfile(id);
    const isDemoProfile = profile?.id === demoPetId;
    if (!profile || !isDemoProfile) {
      console.error(`Cannot select missing pet profile: ${id}.`);
      return;
    }
    activePetId = id;
    renderPetOptions();
    renderProfile(profile);
    renderGreeting();
    renderAccountState();
    if (!isDemoProfile) {
      persistProfiles();
    }
    window.dispatchEvent(
      new CustomEvent("pet-profile-selected", {
        detail: { profile, weightUpdated },
      }),
    );
  }

  function setPreview(source) {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    if (!source) {
      elements.photoPreview.removeAttribute("src");
      elements.photoPreview.classList.add("hidden");
      return;
    }
    elements.photoPreview.src = source;
    elements.photoPreview.classList.remove("hidden");
  }

  function setFormValues(profile) {
    elements.petName.value = profile?.name || "";
    elements.petSpecies.value = profile?.species || "";
    elements.petBreed.value = profile?.breed || "";
    elements.petSex.value = profile?.sex || "";
    elements.petBirthdate.value = profile?.birthDate || "";
    elements.currentWeight.value =
      Number.isFinite(profile?.currentWeightKg)
        ? String(profile.currentWeightKg)
        : "";
    elements.weightMin.value = Number.isFinite(profile?.healthyMinKg)
      ? String(profile.healthyMinKg)
      : "";
    elements.weightMax.value = Number.isFinite(profile?.healthyMaxKg)
      ? String(profile.healthyMaxKg)
      : "";
    elements.petPhoto.value = "";
    setPreview(profile?.photoDataUrl || null);
  }

  function openDialog(mode) {
    if (mode === "register" && owner) {
      mode = "edit-owner";
    } else if (mode === "edit-owner" && !owner) {
      mode = "register";
    }
    if (mode === "create" && !owner) {
      mode = "register";
    }
    dialogMode = mode;
    const profile = mode === "edit" ? getProfile(activePetId) : null;
    if (mode === "edit" && (!profile || profile.id === demoPetId)) {
      return;
    }
    editedPetId = profile?.id || null;
    elements.form.reset();
    clearFormStatus();
    clearFieldErrors();
    if (loadError) {
      showFormStatus(loadError);
      loadError = "";
    }
    elements.dialogTitle.textContent =
      mode === "register"
        ? "Реєстрація власника"
        : mode === "edit-owner"
          ? "Профіль власника"
          : mode === "edit"
            ? "Редагувати профіль улюбленця"
            : "Створити профіль улюбленця";
    elements.saveButton.textContent =
      mode === "register"
        ? "Зареєструватися"
        : mode === "edit-owner" || mode === "edit"
          ? "Зберегти зміни"
          : "Створити профіль";
    const ownerMode = mode === "register" || mode === "edit-owner";
    elements.ownerFields.hidden = !ownerMode;
    elements.ownerFields.classList.toggle("hidden", !ownerMode);
    elements.ownerFields.disabled = !ownerMode;
    elements.petFields.hidden = ownerMode;
    elements.petFields.classList.toggle("hidden", ownerMode);
    elements.petFields.disabled = ownerMode;
    elements.ownerName.value = owner?.name || "";
    elements.ownerEmail.value = owner?.email || "";
    elements.ownerName.setCustomValidity("");
    elements.ownerEmail.setCustomValidity("");
    elements.petBirthdate.max = todayString;
    if (!ownerMode) {
      setFormValues(profile);
    }
    lastFocusedElement = document.activeElement;
    elements.dialog.showModal();
    (ownerMode ? elements.ownerName : elements.petName).focus();
  }

  function readFileAsDataUrl(file) {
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

  function setRangeValidation() {
    elements.weightMin.setCustomValidity("");
    elements.weightMax.setCustomValidity("");
    const hasMin = elements.weightMin.value !== "";
    const hasMax = elements.weightMax.value !== "";
    if (hasMin !== hasMax) {
      elements.weightMin.setCustomValidity(
        "Вкажіть обидві межі або залиште їх порожніми.",
      );
      elements.weightMax.setCustomValidity(
        "Вкажіть обидві межі або залиште їх порожніми.",
      );
      return false;
    }
    if (hasMin && Number(elements.weightMin.value) >= Number(elements.weightMax.value)) {
      elements.weightMax.setCustomValidity(
        "Максимум має бути більшим за мінімум.",
      );
      return false;
    }
    return true;
  }

  async function saveProfile(event) {
    event.preventDefault();
    clearFormStatus();
    if (!owner) {
      showFormStatus("Спершу зареєструйте профіль власника.");
      return;
    }
    elements.petName.value = elements.petName.value.trim();
    const file = elements.petPhoto.files[0];
    validatePetName();
    validatePetBirthdate();
    validatePetPhoto();
    setRangeValidation();
    if (!elements.form.reportValidity()) {
      return;
    }

    elements.saveButton.disabled = true;
    try {
      const previousProfile =
        dialogMode === "edit" ? getProfile(editedPetId) : null;
      const photoDataUrl = file
        ? await readFileAsDataUrl(file)
        : previousProfile?.photoDataUrl || null;
      const currentWeightKg =
        elements.currentWeight.value === ""
          ? null
          : Number(elements.currentWeight.value);
      const profile = {
        id: previousProfile?.id ||
          `pet-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        name: elements.petName.value.trim(),
        species: elements.petSpecies.value,
        breed: elements.petBreed.value.trim(),
        sex: elements.petSex.value,
        birthDate: elements.petBirthdate.value || null,
        photoDataUrl,
        photoSrc: null,
        currentWeightKg,
        currentWeightDate: currentWeightKg
          ? previousProfile?.currentWeightDate || todayString
          : null,
        healthyMinKg:
          elements.weightMin.value === ""
            ? null
            : Number(elements.weightMin.value),
        healthyMaxKg:
          elements.weightMax.value === ""
            ? null
            : Number(elements.weightMax.value),
      };
      if (!isValidPet(profile)) {
        showFormStatus("Перевірте введені дані профілю.");
        return;
      }

      const previousPets = pets;
      const previousActivePetId = activePetId;
      if (previousProfile) {
        pets = pets.map((pet) => (pet.id === profile.id ? profile : pet));
      } else {
        pets = [...pets, profile];
      }
      activePetId = profile.id;
      if (!persistProfiles()) {
        pets = previousPets;
        activePetId = previousActivePetId;
        return;
      }

      renderPetOptions();
      selectPet(demoPetId);
      elements.dialog.close();
    } catch (error) {
      console.error("Pet profile could not be created.", error);
      showFormStatus("Не вдалося прочитати фото. Спробуйте інший файл.");
    } finally {
      elements.saveButton.disabled = false;
    }
  }

  function saveOwnerProfile(event) {
    event.preventDefault();
    clearFormStatus();
    elements.ownerName.value = elements.ownerName.value.trim();
    elements.ownerEmail.value = elements.ownerEmail.value.trim();
    validateOwnerName();
    validateOwnerEmail();
    if (!elements.form.reportValidity()) {
      return;
    }

    const previousOwner = owner;
    owner = {
      name: elements.ownerName.value,
      email: elements.ownerEmail.value,
    };
    if (!persistProfiles()) {
      owner = previousOwner;
      return;
    }

    renderGreeting();
    renderAccountState();
    selectPet(demoPetId);
    elements.dialog.close();
  }

  elements.profileSelect.addEventListener("change", () => {
    selectPet(elements.profileSelect.value);
  });
  const openOwnerSpace = () => {
    location.href = "pets.html?mode=login";
  };
  elements.registerButton.addEventListener("click", () => {
    if (owner) {
      openOwnerSpace();
    } else {
      openDialog("register");
    }
  });
  elements.heroRegisterButton.addEventListener("click", () => {
    if (owner) {
      openOwnerSpace();
    } else {
      openDialog("register");
    }
  });
  elements.footerRegisterButton.addEventListener("click", () => {
    if (owner) {
      openOwnerSpace();
    } else {
      openDialog("register");
    }
  });
  elements.gateRegisterButton.addEventListener("click", () =>
    openDialog("register"),
  );
  elements.createFirstPetButton.addEventListener("click", openOwnerSpace);
  elements.addButton.addEventListener("click", openOwnerSpace);
  elements.editButton.addEventListener("click", () => openDialog("edit"));
  elements.closeButton.addEventListener("click", () => elements.dialog.close());
  elements.cancelButton.addEventListener("click", () => elements.dialog.close());
  elements.form.addEventListener("submit", (event) => {
    if (dialogMode === "register" || dialogMode === "edit-owner") {
      saveOwnerProfile(event);
    } else {
      saveProfile(event);
    }
  });
  elements.ownerName.addEventListener("input", validateOwnerName);
  elements.ownerEmail.addEventListener("input", validateOwnerEmail);
  elements.petName.addEventListener("input", validatePetName);
  elements.petBirthdate.addEventListener("input", validatePetBirthdate);
  elements.petPhoto.addEventListener("change", () => {
    const file = elements.petPhoto.files[0];
    validatePetPhoto();
    if (!file) {
      setPreview(null);
      return;
    }
    if (elements.petPhoto.validationMessage) {
      setPreview(null);
      return;
    }
    clearFormStatus();
    setPreview(URL.createObjectURL(file));
  });

  elements.dialog.addEventListener("close", () => {
    setPreview(null);
    if (lastFocusedElement instanceof HTMLElement) {
      lastFocusedElement.focus();
    }
  });

  window.addEventListener("pet-profile-weight-updated", (event) => {
    const { profileId, weightKg, date } = event.detail || {};
    const profile = getProfile(profileId);
    const hasValidWeight =
      weightKg === null && date === null
        ? true
        : Number.isFinite(weightKg) && isDateString(date);
    if (!profile || !hasValidWeight) {
      console.error("Pet profile received an invalid weighing update.");
      return;
    }
    profile.currentWeightKg = weightKg;
    profile.currentWeightDate = date;
    renderProfile(profile);
    if (profileId !== demoPetId) {
      persistProfiles();
    }
  });

  window.addEventListener("pet-profile-range-updated", (event) => {
    const { profileId, minKg, maxKg } = event.detail || {};
    const profile = getProfile(profileId);
    if (!profile || !Number.isFinite(minKg) || !Number.isFinite(maxKg)) {
      return;
    }
    profile.healthyMinKg = minKg;
    profile.healthyMaxKg = maxKg;
    renderProfile(profile);
    if (profileId !== demoPetId) {
      persistProfiles();
    }
  });

  renderPetOptions();
  renderGreeting();
  renderAccountState();
  selectPet(demoPetId);
})();
