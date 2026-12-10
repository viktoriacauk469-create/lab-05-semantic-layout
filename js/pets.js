(() => {
  "use strict";

  const profilesKey = "pukhnastyi-pet-profiles-v1";
  const sessionKey = "pukhnastyi-pet-session-v1";
  const elements = {
    authView: document.getElementById("auth-view"),
    authTitle: document.getElementById("auth-title"),
    authDescription: document.getElementById("auth-description"),
    ownerForm: document.getElementById("owner-form"),
    ownerNameField: document.getElementById("owner-name-field"),
    ownerName: document.getElementById("owner-name"),
    ownerNameError: document.getElementById("owner-name-error"),
    ownerEmail: document.getElementById("owner-email"),
    ownerEmailError: document.getElementById("owner-email-error"),
    ownerFormStatus: document.getElementById("owner-form-status"),
    ownerSubmit: document.getElementById("owner-submit"),
    authModeToggle: document.getElementById("auth-mode-toggle"),
    dashboard: document.getElementById("owner-dashboard"),
    ownerHeading: document.getElementById("owner-heading"),
    addPetButton: document.getElementById("add-pet-button"),
    logoutButton: document.getElementById("logout-button"),
    createPetForm: document.getElementById("create-pet-form"),
    petName: document.getElementById("pet-name"),
    petNameError: document.getElementById("pet-name-error"),
    petSpecies: document.getElementById("pet-species"),
    otherSpeciesField: document.getElementById("other-species-field"),
    otherSpecies: document.getElementById("other-species"),
    petBreed: document.getElementById("pet-breed"),
    petBirthdate: document.getElementById("pet-birthdate"),
    petBirthdateError: document.getElementById("pet-birthdate-error"),
    petPhoto: document.getElementById("pet-photo"),
    petPhotoError: document.getElementById("pet-photo-error"),
    petPhotoPreview: document.getElementById("pet-photo-preview"),
    createPetSubmit: document.querySelector("#create-pet-form button[type='submit']"),
    createPetStatus: document.getElementById("create-pet-status"),
    cancelCreatePet: document.getElementById("cancel-create-pet"),
    emptyPetsState: document.getElementById("empty-pets-state"),
    petsList: document.getElementById("pets-list"),
  };

  let state = null;
  let authMode = "login";
  let photoPreviewUrl = null;

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function showStorageError(message) {
    elements.ownerFormStatus.textContent = message;
    elements.ownerFormStatus.classList.add("text-red-700");
  }

  function readState() {
    try {
      const saved = localStorage.getItem(profilesKey);
      if (saved === null) {
        return { owner: null, pets: [], activePetId: null };
      }
      const parsed = JSON.parse(saved);
      if (
        !parsed ||
        (parsed.owner !== null &&
          (!parsed.owner ||
            typeof parsed.owner.name !== "string" ||
            typeof parsed.owner.email !== "string")) ||
        !Array.isArray(parsed.pets)
      ) {
        throw new Error("Stored owner profile has an invalid format.");
      }
      return {
        owner: parsed.owner,
        pets: parsed.pets,
        activePetId: parsed.activePetId || null,
      };
    } catch (error) {
      console.error("Owner profile could not be loaded from this browser.", error);
      showStorageError("Не вдалося завантажити профіль із цього браузера.");
      return null;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(profilesKey, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Owner profile could not be saved to this browser.", error);
      elements.createPetStatus.textContent =
        "Не вдалося зберегти зміни. Перевірте вільне місце в браузері.";
      return false;
    }
  }

  function setAuthMode(mode) {
    authMode = mode;
    const registering = mode === "register";
    elements.authTitle.textContent = registering
      ? "Створити профіль власника"
      : "Увійти";
    elements.authDescription.textContent = registering
      ? "Вкажіть ім’я та пошту для демо-профілю."
      : "Введіть пошту, яку вказували під час реєстрації.";
    setVisible(elements.ownerNameField, registering);
    elements.ownerName.required = registering;
    setFieldError(elements.ownerName, elements.ownerNameError, "");
    setFieldError(elements.ownerEmail, elements.ownerEmailError, "");
    elements.ownerSubmit.textContent = registering
      ? "Зареєструватися"
      : "Увійти";
    elements.authModeToggle.textContent = registering
      ? "Уже маєте профіль? Увійти"
      : "Створити профіль власника";
    elements.ownerFormStatus.textContent = "";
    elements.ownerFormStatus.classList.remove("text-red-700");
  }

  function showDashboard() {
    setVisible(elements.authView, false);
    setVisible(elements.dashboard, true);
    elements.ownerHeading.textContent = `Вітаємо, ${state.owner.name}`;
    renderPets();
  }

  function setVisible(element, visible) {
    element.hidden = !visible;
    element.classList.toggle("hidden", !visible);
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
          : length > 30
            ? "Ім’я має містити не більше 30 символів."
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
          : length > 30
            ? "Ім’я має містити не більше 30 символів."
            : "";
    setFieldError(elements.petName, elements.petNameError, message);
    return !message;
  }

  function validatePetBirthdate() {
    const maxDate = localDateString(new Date());
    elements.petBirthdate.max = maxDate;
    const message =
      elements.petBirthdate.value && elements.petBirthdate.value > maxDate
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

  function clearPhotoPreview() {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
      photoPreviewUrl = null;
    }
    elements.petPhotoPreview.removeAttribute("src");
    setVisible(elements.petPhotoPreview, false);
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

  function renderPets() {
    elements.petsList.replaceChildren();
    setVisible(elements.emptyPetsState, state.pets.length === 0);
    for (const pet of state.pets) {
      const card = document.createElement("article");
      card.className = "card grid gap-4";
      if (
        typeof pet.photoDataUrl === "string" &&
        /^data:image\/(png|jpeg|webp);base64,/.test(pet.photoDataUrl)
      ) {
        const image = document.createElement("img");
        image.className = "h-32 w-32 rounded-xl object-cover";
        image.src = pet.photoDataUrl;
        image.alt = `Фото улюбленця ${pet.name}`;
        card.append(image);
      }
      const heading = document.createElement("h3");
      heading.className = "font-sans text-heading3 font-semibold";
      heading.textContent = pet.name;
      const summary = document.createElement("p");
      summary.className = "text-small text-muted";
      summary.textContent = [
        pet.species === "Інша тварина" && pet.speciesDetail
          ? pet.speciesDetail
          : pet.species,
        pet.breed,
      ]
        .filter(Boolean)
        .join(" · ");
      const openButton = document.createElement("a");
      openButton.className = "btn btn--primary justify-self-start";
      openButton.href = `pet.html?id=${encodeURIComponent(pet.id)}`;
      openButton.textContent = `Відкрити щоденник ${pet.name}`;
      card.append(heading, summary, openButton);
      elements.petsList.append(card);
    }
  }

  function makeId() {
    return `pet-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function updateOtherSpeciesField() {
    const isOtherSpecies = elements.petSpecies.value === "Інша тварина";
    setVisible(elements.otherSpeciesField, isOtherSpecies);
    elements.otherSpecies.required = isOtherSpecies;
    if (!isOtherSpecies) {
      elements.otherSpecies.value = "";
      elements.otherSpecies.setCustomValidity("");
    }
  }

  function resetCreatePetForm() {
    elements.createPetForm.reset();
    setFieldError(elements.petName, elements.petNameError, "");
    setFieldError(elements.petBirthdate, elements.petBirthdateError, "");
    setFieldError(elements.petPhoto, elements.petPhotoError, "");
    elements.otherSpecies.setCustomValidity("");
    clearPhotoPreview();
    updateOtherSpeciesField();
    elements.createPetStatus.textContent = "";
  }

  elements.authModeToggle.addEventListener("click", () => {
    setAuthMode(authMode === "register" ? "login" : "register");
  });

  elements.ownerName.addEventListener("input", validateOwnerName);
  elements.ownerEmail.addEventListener("input", validateOwnerEmail);

  elements.ownerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const isNameValid = authMode !== "register" || validateOwnerName();
    const isEmailValid = validateOwnerEmail();

    if (!isNameValid || !isEmailValid || !elements.ownerForm.reportValidity()) {
      return;
    }

    const email = elements.ownerEmail.value.trim().toLowerCase();

    if (authMode === "register") {
      if (state.owner) {
        elements.ownerFormStatus.textContent =
          "У цьому браузері вже є демо-профіль. Увійдіть із його поштою.";
        return;
      }
      state.owner = {
        name: elements.ownerName.value.trim(),
        email,
      };
      if (!state.owner.name || !saveState()) {
        state.owner = null;
        if (!state.owner) {
          elements.ownerFormStatus.textContent =
            "Не вдалося створити профіль. Спробуйте ще раз.";
        }
        return;
      }
    } else if (!state.owner || state.owner.email.toLowerCase() !== email) {
      elements.ownerFormStatus.textContent =
        "У цьому браузері не знайдено профілю з такою поштою.";
      return;
    }

    sessionStorage.setItem(sessionKey, email);
    showDashboard();
  });

  elements.addPetButton.addEventListener("click", () => {
    elements.petBirthdate.max = localDateString(new Date());
    setVisible(elements.createPetForm, true);
    elements.petName.focus();
  });

  elements.petSpecies.addEventListener("change", updateOtherSpeciesField);

  elements.petPhoto.addEventListener("change", () => {
    clearPhotoPreview();
    if (!validatePetPhoto()) {
      return;
    }
    const file = elements.petPhoto.files[0];
    if (file) {
      photoPreviewUrl = URL.createObjectURL(file);
      elements.petPhotoPreview.src = photoPreviewUrl;
      setVisible(elements.petPhotoPreview, true);
    }
  });

  elements.cancelCreatePet.addEventListener("click", () => {
    resetCreatePetForm();
    setVisible(elements.createPetForm, false);
  });

  elements.createPetForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const isNameValid = validatePetName();
    const isDateValid = validatePetBirthdate();
    const isPhotoValid = validatePetPhoto();

    if (
      !isNameValid ||
      !isDateValid ||
      !isPhotoValid ||
      !elements.createPetForm.reportValidity()
    ) {
      return;
    }

    const speciesDetail =
      elements.petSpecies.value === "Інша тварина"
        ? elements.otherSpecies.value.trim()
        : "";

    if (elements.petSpecies.value === "Інша тварина" && !speciesDetail) {
      elements.otherSpecies.setCustomValidity("Вкажіть, яка саме це тварина.");
      elements.otherSpecies.reportValidity();
      return;
    }
    elements.otherSpecies.setCustomValidity("");

    let photoDataUrl = null;
    const photoFile = elements.petPhoto.files[0];
    if (photoFile) {
      try {
        if (elements.createPetSubmit) {
          elements.createPetSubmit.disabled = true;
        }
        photoDataUrl = await readFileAsDataUrl(photoFile);
      } catch (error) {
        console.error("Photo could not be processed.", error);
        setFieldError(
          elements.petPhoto,
          elements.petPhotoError,
          "Не вдалося обробити вибране фото.",
        );
        elements.petPhoto.reportValidity();
        return;
      } finally {
        if (elements.createPetSubmit) {
          elements.createPetSubmit.disabled = false;
        }
      }
    }

    const previousActivePetId = state.activePetId;
    const pet = {
      id: makeId(),
      name: elements.petName.value.trim(),
      species: elements.petSpecies.value,
      speciesDetail,
      breed: elements.petBreed.value.trim(),
      sex: "",
      birthDate: elements.petBirthdate.value || null,
      photoSrc: null,
      photoDataUrl,
      currentWeightKg: null,
      currentWeightDate: null,
      healthyMinKg: null,
      healthyMaxKg: null,
    };

    state.pets.push(pet);
    state.activePetId = pet.id;
    if (!saveState()) {
      state.pets.pop();
      state.activePetId = previousActivePetId;
      return;
    }

    resetCreatePetForm();
    setVisible(elements.createPetForm, false);
    renderPets();
  });

  elements.petName.addEventListener("input", validatePetName);
  elements.petBirthdate.addEventListener("change", validatePetBirthdate);
  elements.petBirthdate.addEventListener("input", validatePetBirthdate);
  elements.otherSpecies.addEventListener("input", () => {
    elements.otherSpecies.setCustomValidity("");
  });

  elements.logoutButton.addEventListener("click", () => {
    sessionStorage.removeItem(sessionKey);
    setVisible(elements.dashboard, false);
    setVisible(elements.authView, true);
    elements.ownerForm.reset();
    setAuthMode("login");
  });

  elements.petBirthdate.max = localDateString(new Date());
  state = readState();
  if (state) {
    const requestedMode = new URLSearchParams(location.search).get("mode");
    const sessionEmail = sessionStorage.getItem(sessionKey);
    if (state.owner && sessionEmail === state.owner.email.toLowerCase()) {
      showDashboard();
    } else {
      setAuthMode(
        requestedMode === "register" || !state.owner ? "register" : "login",
      );
    }
  } else {
    elements.ownerForm
      .querySelectorAll("input, button[type='submit']")
      .forEach((control) => {
        control.disabled = true;
      });
    elements.authModeToggle.disabled = true;
  }
})();