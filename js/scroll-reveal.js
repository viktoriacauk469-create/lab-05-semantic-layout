(() => {
  "use strict";

  const elements = document.querySelectorAll('[data-aos="fade-up"]');
  if (elements.length === 0) {
    return;
  }

  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window)
  ) {
    elements.forEach((element) => element.classList.add("aos-animate"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("aos-animate");
          currentObserver.unobserve(entry.target);
        }
      }
    },
    { rootMargin: "0px 0px -80px 0px" },
  );

  elements.forEach((element) => observer.observe(element));
})();
