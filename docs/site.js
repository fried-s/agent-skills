const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const root = document.documentElement, base = document.body.dataset.base;
const night = matchMedia("(prefers-color-scheme: dark)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
const theme = () => root.dataset.theme || (night.matches ? "dark" : "light");
const themed = new Set();

$("#theme").addEventListener("click", () => {
  root.dataset.theme = theme() === "dark" ? "light" : "dark";
  try { localStorage.setItem("skills-theme", root.dataset.theme); } catch {}
  themed.forEach((f) => f());
});
night.addEventListener("change", () => themed.forEach((f) => f()));

let due = false;
function paint() {
  due = false;
  const end = root.scrollHeight - innerHeight;
  $("#bar").style.transform = `scaleX(${end > 0 ? Math.min(1, scrollY / end) : 0})`;
}
const ask = () => { if (!due) { due = true; requestAnimationFrame(paint); } };
addEventListener("scroll", ask, { passive: true });
addEventListener("resize", ask);
paint();

async function copy(text, label) {
  const was = label.dataset.was ??= label.textContent;
  try { await navigator.clipboard.writeText(text); label.textContent = "Copied"; } catch { label.textContent = "Not copied"; }
  setTimeout(() => { label.textContent = was; }, 1800);
}
$$("[data-copy]").forEach((b) => b.addEventListener("click", () => copy($(b.dataset.copy).textContent, b.querySelector("span"))));
$$(".asks button").forEach((b) => b.addEventListener("click", () => copy(b.querySelector(".q").textContent, b.querySelector(".c"))));

const picks = $$("[data-cmd]");
function pick(b) {
  picks.forEach((p) => p.setAttribute("aria-pressed", String(p === b)));
  $("#cmd").textContent = b.dataset.cmd;
  $("#type").textContent = b.dataset.type;
}
picks.forEach((b) => b.addEventListener("click", () => pick(b)));

// File tabs: the hash names a file, or a heading inside one
const files = $$(".file");
function open(arrival) {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const file = target?.closest(".file") ?? files[0];
  files.forEach((f) => { f.hidden = f !== file; });
  $$(".tabs a").forEach((a) => a.toggleAttribute("aria-current", a.hash === `#${file.id}`));
  $("#source").href = file.dataset.source;
  $("#raw").href = file.dataset.raw;
  const start = $("#files");
  if (target && target !== file) target.scrollIntoView({ behavior: "instant" });
  else if (target && (arrival || start.getBoundingClientRect().top < 0)) start.scrollIntoView({ behavior: "instant" });
}
if (files.length) {
  addEventListener("hashchange", () => open(true));
  // After the own scroll of the browser
  addEventListener("load", () => requestAnimationFrame(() => open(true)));
  $$(".tabs a").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); history.replaceState(null, "", a.hash); open(false); }));
  $("#copy-file").addEventListener("click", async (e) => {
    const label = e.currentTarget.querySelector("span");
    try { copy(await (await fetch($("#raw").href)).text(), label); } catch { label.textContent = "Not copied"; }
  });
  open(true);
  const seen = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    $$(".toc a").forEach((a) => a.classList.toggle("on", a.hash === `#${e.target.id}`));
  }), { rootMargin: "-80px 0px -70% 0px" });
  $$(".md h2").forEach((h) => seen.observe(h));
}

const view = $("#view");
if (view) {
  const shield = $("#shield"), plays = $$("[data-go]");
  let frame, ready = false, next = null;
  const tell = (message) => frame.contentWindow.postMessage({ source: "maps-host", ...message }, "*");
  const go = (hash) => { if (ready) tell({ type: "map-go", hash }); else next = hash; };
  const mark = (button) => {
    plays.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    $("#name").textContent = button.textContent;
    $("#about").textContent = button.dataset.about;
  };
  addEventListener("message", (e) => {
    if (e.source !== frame?.contentWindow || e.data?.source !== "maps-viewer") return;
    if (e.data.type === "map-download") { const a = document.createElement("a"); a.href = `${base}maps.html`; a.download = "maps.html"; a.click(); return; }
    if (e.data.type !== "map-route") return;
    if (ready) {
      const at = new URLSearchParams(e.data.hash).get("v") ?? "";
      const button = plays.find((b) => b.dataset.go.split("&")[0] === `v=${at}`) ?? plays.find((b) => b.dataset.go.startsWith(`v=${at.split("/")[0]}/`));
      if (button) mark(button);
      return;
    }
    ready = true;
    tell({ type: "map-theme", theme: theme() });
    frame.classList.add("on");
    if (next) { const hash = next; next = null; go(hash); }
  });
  plays.forEach((b) => b.addEventListener("click", () => { mark(b); go(b.dataset.go); }));
  // No scroll capture before activation
  shield.addEventListener("click", () => { shield.hidden = true; frame.tabIndex = 0; frame.focus(); });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#card")) { shield.hidden = false; frame.tabIndex = -1; } });
  mark(plays[0]);
  frame = document.createElement("iframe");
  frame.title = "Example of an interactive map";
  frame.tabIndex = -1;
  frame.src = `${base}embed.html?v=${new URL(import.meta.url).searchParams.get("v")}`;
  view.prepend(frame);
  themed.add(() => ready && tell({ type: "map-theme", theme: theme() }));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!calm.matches) go(plays[0].dataset.go); } }, { threshold: .35 }).observe(view);
}
