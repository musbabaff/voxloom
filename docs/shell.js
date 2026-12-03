import { initI18n } from "./i18n.js";

// Shared navigation transition, Dark/Light theme controller, and 6-language i18n across all routes
const THEME_KEY = "voxloom_theme";

function applyTheme(theme) {
  const next = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  const bench = document.getElementById("bench-mount");
  if (bench) bench.setAttribute("data-theme", next);
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(next === "dark"));
    btn.setAttribute("title", next === "dark" ? "Switch to Light Studio" : "Switch to Dark Studio");
    const lbl = btn.querySelector("[data-theme-label]");
    if (lbl) lbl.textContent = next === "dark" ? "Dark" : "Light";
  });
  try { localStorage.setItem(THEME_KEY, next); } catch {}
}

function initTheme() {
  const q = new URLSearchParams(window.location.search).get("theme");
  let saved = "dark";
  try { saved = localStorage.getItem(THEME_KEY) || "dark"; } catch {}
  applyTheme(q === "light" || q === "dark" ? q : saved);
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cur = document.documentElement.dataset.theme === "light" ? "light" : "dark";
      applyTheme(cur === "dark" ? "light" : "dark");
    });
  });
}

initTheme();
initI18n();

const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
if (!reduced) {
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    if (a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute("href") || "";
    if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("http")) return;
    const main = document.querySelector("main");
    if (!main) return;
    e.preventDefault();
    main.classList.add("is-leaving");
    setTimeout(() => { window.location.href = a.href; }, 135);
  });
}

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-copy-target]");
  if (!btn) return;
  const el = document.getElementById(btn.dataset.copyTarget);
  if (!el) return;
  try { await navigator.clipboard.writeText(el.textContent || ""); } catch {}
  const prev = btn.textContent;
  btn.textContent = "Copied";
  setTimeout(() => { btn.textContent = prev; }, 1300);
});
