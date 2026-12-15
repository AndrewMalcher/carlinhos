"use client";

import { useLayoutEffect, useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";

const storageKey = "carlinhos-theme";

export default function ThemeToggle() {
  // O tema precisa estar definido antes do primeiro desenho da página.
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <script
        dangerouslySetInnerHTML={{
          __html: `
        (() => {
          let theme;
          try { theme = localStorage.getItem("${storageKey}"); } catch {}
          if (theme !== "dark" && theme !== "light") {
            theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
          }
          document.documentElement.dataset.theme = theme;
        })();
      `,
        }}
      />
    );
  });

  useLayoutEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    function syncTheme() {
      let theme;
      try {
        theme = localStorage.getItem(storageKey);
      } catch {
        // O navegador pode bloquear o armazenamento local.
      }
      document.documentElement.dataset.theme =
        theme === "dark" || theme === "light"
          ? theme
          : system.matches
            ? "dark"
            : "light";
    }

    syncTheme();
    system.addEventListener("change", syncTheme);
    window.addEventListener("storage", syncTheme);
    window.addEventListener("pageshow", syncTheme);
    return () => {
      system.removeEventListener("change", syncTheme);
      window.removeEventListener("storage", syncTheme);
      window.removeEventListener("pageshow", syncTheme);
    };
  }, []);

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // A troca continua disponível nesta página mesmo sem armazenamento.
    }
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggleTheme}>
      <span className="sr-only">Ativar </span>
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          className="to-dark"
          d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"
        />
        <g className="to-light">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </g>
      </svg>
      <span className="max-sm:sr-only">
        <span className="to-dark">Modo escuro</span>
        <span className="to-light">Modo claro</span>
      </span>
    </button>
  );
}
