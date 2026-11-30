/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        // Tipografía institucional: Helvetica (+ sus variables)
        sans: ['"Helvetica Neue"', "Helvetica", "Arial", "sans-serif"],
        serif: ['"Helvetica Neue"', "Helvetica", "Arial", "sans-serif"],
      },
      fontSize: {
        xs: ["0.78rem", { lineHeight: "1.45" }],
        sm: ["0.9rem", { lineHeight: "1.55" }],
        base: ["1rem", { lineHeight: "1.65" }],
        lg: ["1.1rem", { lineHeight: "1.6" }],
        xl: ["1.25rem", { lineHeight: "1.45" }],
        "2xl": ["1.52rem", { lineHeight: "1.3" }],
        "3xl": ["1.95rem", { lineHeight: "1.2" }],
      },
      colors: {
        // Tokens del rediseño, definidos en globals.css (:root)
        ds: {
          "navy-900": "var(--ds-navy-900)",
          "navy-800": "var(--ds-navy-800)",
          "navy-700": "var(--ds-navy-700)",
          "navy-100": "var(--ds-navy-100)",
          "navy-50": "var(--ds-navy-50)",
          "blue-600": "var(--ds-blue-600)",
          "n-200": "var(--ds-n-200)",
          "n-300": "var(--ds-n-300)",
          "n-600": "var(--ds-n-600)",
          "n-900": "var(--ds-n-900)",
          "green-700": "var(--ds-green-700)",
          "green-600": "var(--ds-green-600)",
          "green-100": "var(--ds-green-100)",
          "amber-100": "var(--ds-amber-100)",
          "amber-400": "var(--ds-amber-400)",
          "amber-800": "var(--ds-amber-800)",
          "red-900": "var(--ds-red-900)",
          "red-800": "var(--ds-red-800)",
          "red-700": "var(--ds-red-700)",
          "red-600": "var(--ds-red-600)",
          "red-100": "var(--ds-red-100)",
          "red-50": "var(--ds-red-50)",
          white: "var(--ds-white)",
        },
      },
      letterSpacing: {
        tighter: "-0.02em",
        tight: "-0.012em",
      },
      keyframes: {
        emergencyPulse: {
          "0%, 100%": {
            boxShadow: "0 0 0 0 oklch(0.5 0.25 25 / 0.7)",
          },
          "50%": {
            boxShadow: "0 0 0 14px oklch(0.5 0.25 25 / 0)",
          },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "emergency-pulse": "emergencyPulse 2s ease-in-out infinite",
        "slide-up": "slideUp 0.2s ease",
      },
      boxShadow: {
        "action-red": "0 8px 24px -4px oklch(0.7 0.15 25 / 0.25)",
        "action-blue": "0 8px 24px -4px oklch(0.6 0.1 250 / 0.2)",
        "action-yellow": "0 8px 24px -4px oklch(0.8 0.16 75 / 0.25)",
        "action-green": "0 8px 24px -4px oklch(0.6 0.12 150 / 0.2)",
        "ds-card": "0 4px 12px color-mix(in srgb, var(--ds-navy-900) 14%, transparent)",
        "ds-card-sm": "0 1px 2px color-mix(in srgb, var(--ds-navy-900) 10%, transparent)",
        // Hover de tarjetas: borde de 2px (1px de borde + 1px inset en --accent, sin mover el contenido) + sombra
        "ds-hover": "inset 0 0 0 1px var(--accent), 0 4px 12px color-mix(in srgb, var(--ds-navy-900) 14%, transparent)",
      },
    },
  },
  plugins: [],
};
