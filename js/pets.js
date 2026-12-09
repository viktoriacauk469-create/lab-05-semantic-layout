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
    ownerEmail: document.getElementById("owner-email"),
    ownerFormStatus: document.getElementById("owner-form-status"),
    ownerSubmit: document.getElementById("owner-submit"),
    authModeToggle: document.getElementById("auth-mode-toggle"),
    dashboard: document.getElementById("owner-dashboard"),
    ownerHeading: document.getElementById("owner-heading"),
    addPetButton: document.getElementById("add-pet-button"),
    logoutButton: document.getElementById("logout-button"),
    createPetForm: document.getElementById("create-pet-form"),
    petName: document.getElementById("pet-name"),
    petSpecies: document.getElementById("pet-species"),
    otherSpeciesField: document.getElementById("other-species-field"),
    otherSpecies: document.getElementById("other-species"),
    petBreed: document.getElementById("pet-breed"),
    petBirthdate: document.getElementById("pet-birthdate"),
    createPetStatus: document.getElementById("create-pet-status"),
    cancelCreatePet: document.getElementById("cancel-create-pet"),
    emptyPetsState: document.getElementById("empty-pets-state"),
    petsList: document.getElementById("pets-list"),
  };

  let state = null;
  let authMode = "login";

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

  function renderPets() {
    elements.petsList.replaceChildren();
    setVisible(elements.emptyPetsState, state.pets.length === 0);
    for (const pet of state.pets) {
      const card = document.createElement("article");
      card.className = "card grid gap-4";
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

  elements.authModeToggle.addEventListener("click", () => {
    setAuthMode(authMode === "register" ? "login" : "register");
  });

  elements.ownerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = elements.ownerEmail.value.trim().toLowerCase();
    if (!elements.ownerForm.reportValidity()) {
      return;
    }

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
    setVisible(elements.createPetForm, true);
    elements.petName.focus();
  });

  elements.petSpecies.addEventListener("change", updateOtherSpeciesField);

  elements.cancelCreatePet.addEventListener("click", () => {
    elements.createPetForm.reset();
    updateOtherSpeciesField();
    elements.createPetStatus.textContent = "";
    setVisible(elements.createPetForm, false);
  });

  elements.createPetForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!elements.createPetForm.reportValidity()) {
      return;
    }
    const previousActivePetId = state.activePetId;
    const pet = {
      id: makeId(),
      name: elements.petName.value.trim(),
      species: elements.petSpecies.value,
      speciesDetail:
        elements.petSpecies.value === "Інша тварина"
          ? elements.otherSpecies.value.trim()
          : "",
      breed: elements.petBreed.value.trim(),
      sex: "",
      birthDate: elements.petBirthdate.value || null,
      photoSrc: null,
      photoDataUrl: null,
      currentWeightKg: null,
      currentWeightDate: null,
      healthyMinKg: null,
      healthyMaxKg: null,
    };
    if (!pet.name) {
      elements.petName.setCustomValidity("Введіть ім’я улюбленця.");
      elements.petName.reportValidity();
      return;
    }
    if (pet.species === "Інша тварина" && !pet.speciesDetail) {
      elements.otherSpecies.setCustomValidity("Вкажіть, яка саме це тварина.");
      elements.otherSpecies.reportValidity();
      return;
    }
    elements.otherSpecies.setCustomValidity("");
    state.pets.push(pet);
    state.activePetId = pet.id;
    if (!saveState()) {
      state.pets.pop();
      state.activePetId = previousActivePetId;
      return;
    }
    elements.createPetForm.reset();
    updateOtherSpeciesField();
    setVisible(elements.createPetForm, false);
    elements.createPetStatus.textContent = "";
    renderPets();
  });

  elements.petName.addEventListener("input", () => {
    elements.petName.setCustomValidity("");
  });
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
