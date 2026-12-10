/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./*.html", "./*.js", "./js/**/*.js"],
  theme: {
    screens: {
      sm: "640px",
      md: "768px",
      tablet: "760px",
      wide: "900px",
      cards: "1000px",
      lg: "1024px"
    },
    extend: {
      colors: {
  background: "var(--color-bg)",
  surface: "var(--color-surface)",
  elevated: "var(--color-surface-elevated)",
  tint: "var(--color-tint)",

  text: "var(--color-text)",
  muted: "var(--color-muted)",
  disabled: "var(--color-disabled)",

  primary: "var(--color-primary)",
  "primary-hover": "var(--color-primary-hover)",
  "primary-active": "var(--color-primary-active)",
  "primary-soft": "var(--color-primary-soft)",
  "on-primary": "var(--color-on-primary)",

  "secondary-strong": "var(--color-secondary-strong)",
  "secondary-soft": "var(--color-secondary-soft)",

  border: "var(--color-border)",
  "border-strong": "var(--color-border-strong)",
  focus: "var(--color-focus)",
 
  success: "var(--color-success)",
  "success-bg": "var(--color-success-bg)",
  warning: "var(--color-warning)",
  "warning-bg": "var(--color-warning-bg)",
  danger: "var(--color-danger)",
  "danger-bg": "var(--color-danger-bg)"
},
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"]
      },
      fontSize: {
        caption: "0.75rem",
        small: "0.875rem",
        lead: "1.125rem",
        axis: "11px",
        heading1: ["clamp(2.25rem, 5vw, 3.5rem)", { lineHeight: "1.1" }],
        heading2: ["clamp(1.5rem, 3vw, 2rem)", { lineHeight: "1.2" }],
        heading3: ["1.125rem", { lineHeight: "1.2" }],
        quote: ["clamp(1.25rem, 2.5vw, 1.75rem)", { lineHeight: "1.3" }]
      },
      maxWidth: {
        container: "1200px",
        section: "640px",
        copy: "560px",
        lead: "52ch",
        faq: "900px",
        cta: "22ch"
      },
      minHeight: {
        hero: "clamp(480px, 75vh, 680px)"
      },
      inset: {
        skip: "60px"
      },
      zIndex: {
        1: "1"
      },
      width: {
        pet: "154px"
      },
      height: {
        pet: "126px"
      },
      flex: {
        pet: "1 1 200px"
      },
      gridTemplateColumns: {
        features: "repeat(auto-fit, minmax(280px, 1fr))",
        steps: "repeat(auto-fit, minmax(240px, 1fr))",
        form: "repeat(auto-fit, minmax(160px, 1fr))",
        diary: "220px 1fr",
        story: "1fr 1.6fr",
        footer: "1fr auto"
      },
      scrollPadding: {
        24: "96px"
      },
      borderRadius: {
        card: "20px"
      },
      boxShadow: {
  card: "var(--shadow-card)"
},
      transitionDuration: {
        fast: "150ms"
      },
      transitionProperty: {
        card: "box-shadow, transform"
      },
      aspectRatio: {
        story: "5 / 4"
      },
      scale: {
        160: "1.6"
      },
      strokeWidth: {
        3: "3"
      }
    }
  },
  plugins: []
};
