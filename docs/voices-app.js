import { ACOUSTIC_BENCH_CSS, ACOUSTIC_BENCH_HTML, mountAcousticBench } from "./acoustic-bench.js";
import { VOICES, escapeHtml } from "./audio-core.js";

const $ = (s) => document.querySelector(s);

let activeFilter = "all";
let query = "";
let showAll = false;

function renderVoices() {
  const grid = $("#voice-grid");
  if (!grid) return;
  const q = query.trim().toLowerCase();
  const list = VOICES.filter((v) => {
    if (activeFilter === "live" && !v.live) return false;
    if (activeFilter !== "all" && activeFilter !== "live" && v.group !== activeFilter) return false;
    if (q && !`${v.id} ${v.name} ${v.locale} ${v.badge} ${v.license} ${v.desc}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const limit = !showAll && activeFilter === "all" && !q ? 12 : list.length;
  const visible = list.slice(0, limit);

  grid.innerHTML = visible
    .map(
      (v) => `<article class="voice-card">
        <div class="voice-top">
          <span class="voice-id">${escapeHtml(v.id)}</span>
          <span class="voice-badge ${v.live ? "voice-badge--live" : ""}">${escapeHtml(v.badge)}</span>
        </div>
        <div class="voice-bars" aria-hidden="true">${v.profile.map((h) => `<span style="height:${Math.max(20, h)}%"></span>`).join("")}</div>
        <p class="voice-desc">${escapeHtml(v.desc)}</p>
        <div class="voice-foot">
          <span>${v.locale} · ${v.rate} · ${v.license}</span>
          <div style="display:inline-flex;gap:6px;flex-shrink:0">
            <button type="button" class="cue-chip" data-copy-id="${escapeHtml(v.id)}">Copy ID</button>
            <a class="btn btn--sm" href="./studio.html?voice=${encodeURIComponent(v.id)}">Studio</a>
          </div>
        </div>
      </article>`,
    )
    .join("");

  const count = $("#voice-count");
  if (count) {
    count.innerHTML = `Showing ${visible.length} of ${list.length} featured browser/GPU voices (71 total via CLI <code>npx voxloom voices</code>).`;
  }
  const moreBtn = $("#btn-toggle-all-voices");
  if (moreBtn) {
    const canExpand = activeFilter === "all" && !q && list.length > 12;
    moreBtn.hidden = !canExpand;
    moreBtn.textContent = showAll ? "Show Top 12" : `Show All ${list.length} Voices`;
  }
}

$("#voice-filters")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-vfilter]");
  if (!b) return;
  activeFilter = b.dataset.vfilter;
  document.querySelectorAll("[data-vfilter]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  renderVoices();
});
$("#voice-search")?.addEventListener("input", (e) => {
  query = e.target.value;
  renderVoices();
});
$("#btn-toggle-all-voices")?.addEventListener("click", () => {
  showAll = !showAll;
  renderVoices();
});
$("#voice-grid")?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-copy-id]");
  if (!btn) return;
  try { await navigator.clipboard.writeText(btn.dataset.copyId); } catch {}
  const prev = btn.textContent;
  btn.textContent = "Copied";
  setTimeout(() => { btn.textContent = prev; }, 1200);
});
renderVoices();

// Mount dark/light interactive /anatomy Fig 1 bench
const mount = $("#bench-mount");
if (mount) {
  if (!document.getElementById("anatomy-kit-css")) {
    const s = document.createElement("style");
    s.id = "anatomy-kit-css";
    s.textContent = ACOUSTIC_BENCH_CSS;
    document.head.appendChild(s);
  }
  mount.innerHTML = ACOUSTIC_BENCH_HTML;
  const curTheme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  mount.setAttribute("data-theme", curTheme);
  const cards = [...document.querySelectorAll(".stage-card")];
  const setStage = (idx) => cards.forEach((c, i) => c.setAttribute("aria-pressed", String(i === idx)));
  const ctrl = mountAcousticBench(mount, setStage);
  cards.forEach((c, idx) => c.addEventListener("click", () => { setStage(idx); ctrl.selectStage(idx); }));
  setStage(3);
}
