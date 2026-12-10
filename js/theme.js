(() => {
  "use strict";

  const storageKey = "pukhnastyi-theme-v1";
  const root = document.documentElement;
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function getStoredTheme() {
    try {
      const value = localStorage.getItem(storageKey);
      return value === "dark" || value === "light" ? value : null;
    } catch {
      return null;
    }
  }

  function resolveTheme() {
    return getStoredTheme() || (mediaQuery.matches ? "dark" : "light");
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    updateToggleButtons(theme);
  }

  function createIcon(theme) {
    if (theme === "dark") {
      // Іконка сонця (перемкнути на світлу)
      return `<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="12" cy="12" r="4"></circle>
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
      </svg>`;
    }
    // Іконка місяця (перемкнути на темну)
    return `<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
    </svg>`;
  }

  function updateToggleButtons(theme) {
    const isDark = theme === "dark";
    const label = isDark ? "Увімкнути світлу тему" : "Увімкнути темну тему";
    const shortText = isDark ? "Світла" : "Темна";

    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);
      button.setAttribute("aria-pressed", String(isDark));
      button.innerHTML = `${createIcon(theme)}<span class="hidden sm:inline">${shortText}</span>`;
    });
  }

  function toggleTheme() {
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(storageKey, nextTheme);
    } catch {
      // Ігноруємо помилку, якщо сховище недоступне
    }
    applyTheme(nextTheme);
  }

  function mountToggleButton() {
    if (document.querySelector("[data-theme-toggle]")) {
      updateToggleButtons(root.dataset.theme || resolveTheme());
      return;
    }

    const header = document.querySelector("header");
    if (!header) {
      return;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.dataset.themeToggle = "true";
    button.className =
      "inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 text-small font-medium text-text transition-colors duration-fast hover:bg-tint";
    button.addEventListener("click", toggleTheme);

    // Вставляємо кнопку в кінець контейнера хедера або навігації
    const container = header.querySelector("div") || header;
    container.append(button);
    updateToggleButtons(root.dataset.theme || resolveTheme());
  }

  // 1. Застосовуємо тему одразу під час парсингу <head>
  applyTheme(resolveTheme());

  // 2. Слухаємо зміну системної теми, якщо користувач не зафіксував вибір вручну
  mediaQuery.addEventListener("change", (event) => {
    if (!getStoredTheme()) {
      applyTheme(event.matches ? "dark" : "light");
    }
  });

  // 3. Монтуємо кнопку після завантаження DOM
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountToggleButton);
  } else {
    mountToggleButton();
  }
})();