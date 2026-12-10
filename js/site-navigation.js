(() => {
  const navigation = document.querySelector("#main-navigation");
  const toggle = document.querySelector(".main-navigation-toggle");

  if (!navigation || !toggle) {
    return;
  }

  const closeMenu = (restoreFocus = false) => {
    navigation.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Відкрити меню");
    document.body.classList.remove("main-navigation-open");

    if (restoreFocus) {
      toggle.focus();
    }
  };

  toggle.addEventListener("click", () => {
    if (toggle.getAttribute("aria-expanded") === "true") {
      closeMenu();
      return;
    }

    navigation.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Закрити меню");
    document.body.classList.add("main-navigation-open");
  });

  document.addEventListener("pointerdown", (event) => {
    if (
      toggle.getAttribute("aria-expanded") === "true" &&
      !navigation.contains(event.target) &&
      !toggle.contains(event.target)
    ) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      closeMenu(true);
    }
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      closeMenu();
    }
  });

  window.matchMedia("(min-width: 621px)").addEventListener("change", () => {
    closeMenu();
  });
})();
