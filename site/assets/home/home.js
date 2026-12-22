const select = (selector) => document.querySelector(selector);
const nav = select("nav");
const toggle = select("#toggle");
function closeMenu() {
  nav.querySelectorAll("details").forEach((menu) => (menu.open = false));
  nav.classList.remove("open");
  toggle.setAttribute("aria-expanded", "false");
}
toggle.onclick = () => {
  if (nav.classList.contains("open")) return closeMenu();
  nav.classList.add("open");
  toggle.setAttribute("aria-expanded", "true");
};
document.addEventListener("click", (event) => {
  if (!event.target.closest("nav,#toggle") || event.target.closest("nav a")) closeMenu();
  else
    nav.querySelectorAll("details").forEach((menu) => {
      if (!menu.contains(event.target)) menu.open = false;
    });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !select("dialog[open]")) {
    if (nav.classList.contains("open")) toggle.focus();
    else nav.querySelector("details[open] summary")?.focus();
    closeMenu();
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !select("dialog[open]")) {
    event.preventDefault();
    select("#find").click();
  }
});
document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (event.target === dialog && !dialog.matches(":hover")) dialog.close();
  };
});

const tour = select("#tour");
const video = select("video");
select("#watch").onclick = () => {
  tour.showModal();
  video.play().catch(() => {}); // Native controls remain available.
};
tour.onclose = () => video.pause();

// Jekyll renders each published guide once, including new pages and their descriptions.
const search = select("#finder input");
const results = select("#results");
const topics = Array.from(results.querySelectorAll("a"));
const normalize = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
search.oninput = () => {
  const words = normalize(search.value).split(" ");
  const matches = topics
    .map((link) => {
      const title = normalize(link.textContent);
      const text = title + " " + normalize(link.dataset.description);
      return {
        link,
        score: words.every((w) => title.includes(w)) ? 2 : words.every((w) => text.includes(w)) ? 1 : 0,
      };
    })
    .filter((item) => item.score)
    .sort((a, b) => b.score - a.score);
  results.replaceChildren(...matches.map((item) => item.link));
  if (!matches.length) results.textContent = "No matching topics. Try “routes” or “letter”.";
  results.scrollTop = 0;
};
search.onkeydown = (event) => {
  if (event.key === "Enter") results.querySelector("a")?.click();
};
select("#find").onclick = () => {
  search.value = "";
  search.oninput();
  select("#finder").showModal();
};
document
  .querySelectorAll(".dates a")
  .forEach((link) =>
    link.insertAdjacentHTML("beforeend", '<svg aria-hidden="true"><use href="#arrow"/></svg>'),
  );

// Actual screens from the in-memory Dev preview at #demo. Coordinates are in
// the original 1280 x 830 viewport. Each scene frames the result, then follows
// the pointer to the control that produced the next screen.
const scenes = [
  {
    id: "routes",
    title: "Compare team routes",
    alt: "Route 02 has six stops and ten families. The route starts at the North Pole.",
    focus: [762, 530, 1040],
    mobile: [933, 477, 686],
    target: [345, 445],
  },
  {
    id: "comparison",
    title: "See each stop",
    alt: "Selecting Route 03 changes the map to show seven numbered stops.",
    focus: [917, 480, 725],
    mobile: [924, 464, 700],
    target: [1201, 23],
  },
  {
    id: "letters",
    title: "Preview route letters",
    alt: "Mail merge shows letters for Route 03 in stop order and flags a letter for review.",
    focus: [880, 512, 705],
    mobile: [774, 520, 486],
    target: [603, 23],
  },
  {
    id: "sorting",
    title: "Prepare toy wish lists",
    alt: "The Priority 1 wish list for Entry ID 004 shows two toy choices per child and a setting for stickers per family.",
    focus: [752, 347, 1000],
    mobile: [563, 481, 580],
    target: [63, 78],
  },
  {
    id: "families",
    title: "Review sign-ups",
    alt: "The family list shows which deliveries still need an address check.",
    focus: [710, 241, 1000],
    mobile: [611, 250, 562],
    target: [456, 23],
  },
  {
    id: "address",
    title: "Check map pins",
    alt: "Address review shows five uncertain addresses beside the map.",
    focus: [759, 331, 1040],
    mobile: [908, 272, 580],
    target: [79, 115],
  },
];
const stage = select(".stage");
const screenImage = select(".screen");
const pointer = select("#pointer");
const ring = select("#click");
const playback = select("#playback");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const duration = 4600;
let current = 0,
  elapsed = 0,
  running = !reduced.matches,
  visible = false,
  transition = false,
  last = 0,
  frame;
const tabs = scenes.map((scene, index) => {
  const asset = new Image();
  asset.src = document.querySelector("link[data-frame=" + scene.id + "]").href;
  scene.image = asset;
  const button = document.createElement("button");
  button.title = scene.title;
  button.setAttribute("aria-label", scene.title);
  button.onclick = () => show(index);
  select("#chapters").append(button);
  return button;
});
const clamp = (n, max = 1) => Math.min(max, Math.max(0, n));
function ease(n) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}
function draw() {
  if (!stage.clientWidth || !stage.clientHeight) return;
  const step = scenes[current];
  const t = elapsed / duration;
  const aspect = stage.clientWidth / stage.clientHeight;
  const title = aspect < 1.7 && current === 0 ? "View a route" : step.title;
  if (select("#caption").textContent !== title) select("#caption").textContent = title;
  const narrow = aspect < 1.7;
  const [cx, cy, detailWidth] = narrow ? step.mobile : step.focus;
  const [x, y] = step.target;
  const move = reduced.matches ? 0 : ease((t - 0.48) / 0.39);
  const zoomWidth = detailWidth;
  const previous = scenes[(current + scenes.length - 1) % scenes.length];
  const enter = transition && !reduced.matches ? 1 - ease(t / 0.22) : 0;
  const overview = narrow ? 790 : 1280;
  const width = zoomWidth + (overview - zoomWidth) * (move + enter);
  const height = width / aspect;
  const center = (detail, target, from, size, total) => {
    const start = (v) => clamp(v - size / 2, total - size);
    return start(detail) * (1 - move - enter) + start(target) * move + start(from) * enter;
  };
  const left = center(cx, x, previous.target[0], width, 1280);
  const top = center(cy, y, previous.target[1], height, 830);
  const scale = 1280 / width;
  screenImage.style.transform =
    "scale(" + scale + ") translate(" + (-100 * left) / 1280 + "%," + (-100 * top) / 830 + "%)";
  const glide = ease((t - 0.57) / 0.32);
  const px = (100 * ((cx + 52) * (1 - glide) + x * glide - left)) / width;
  const py = (100 * ((cy + 24) * (1 - glide) + y * glide - top)) / height;
  pointer.style.left = ring.style.left = px + "%";
  pointer.style.top = ring.style.top = py + "%";
  pointer.style.opacity = reduced.matches ? 0 : ease((t - 0.39) / 0.14);
  const click = ease((t - 0.89) / 0.11);
  ring.style.opacity = reduced.matches ? 0 : Math.sin(click * Math.PI);
  ring.style.transform = "translate(-50%,-50%) scale(" + (click + 0.25) + ")";
  tabs[current].style.setProperty("--fill", Math.max(0.06, t));
}
function show(index, auto = false) {
  transition = auto;
  current = (index + scenes.length) % scenes.length;
  elapsed = 0;
  const scene = scenes[current];

  screenImage.src = scene.image.src;
  screenImage.alt = scene.alt;
  tabs.forEach((button, i) => {
    button.setAttribute("aria-current", String(i === current));
    button.style.setProperty("--fill", i < current ? 1 : 0);
  });
  draw();
}
function tick(now) {
  elapsed += Math.min(80, now - last);
  last = now;
  if (elapsed >= duration) show(current + 1, true);
  else draw();
  frame = requestAnimationFrame(tick);
}
function syncPlayback() {
  cancelAnimationFrame(frame);
  playback.setAttribute("aria-label", running ? "Pause demo" : "Play demo");
  playback.title = playback.getAttribute("aria-label");
  playback.querySelector("use").setAttribute("href", running ? "#pause" : "#play");
  if (running && visible && !select("#preview").hidden && !document.hidden && !select("dialog[open]")) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
playback.onclick = () => {
  running = !running;
  syncPlayback();
};
select("#back").onclick = () => show(current - 1);
select("#forward").onclick = () => show(current + 1);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncPlayback();
}).observe(stage);
new ResizeObserver(draw).observe(stage);
document
  .querySelectorAll("dialog")
  .forEach((dialog) =>
    new MutationObserver(syncPlayback).observe(dialog, { attributes: true, attributeFilter: ["open"] }),
  );
document.addEventListener("visibilitychange", syncPlayback);
reduced.addEventListener("change", () => {
  running = !reduced.matches;
  show(current);
  syncPlayback();
});
show(current);
syncPlayback();

// Load the regional road graph only on request. Closing drops all practice edits.
const practice = select("#practice");
const preview = select("#preview");
function focusDemo(panel) {
  panel.focus({ preventScroll: true });
  panel.scrollIntoView({ block: "start" });
}
async function tryDemo(scene) {
  if (!practice.hidden) return focusDemo(practice);
  select("#try").setAttribute("aria-expanded", "true");
  preview.hidden = true;
  practice.hidden = false;
  syncPlayback();
  practice.innerHTML = '<p role="status">Loading sample families and Pasadena roads…</p>';
  focusDemo(practice);
  const close = () => {
    practice.hidden = true;
    preview.hidden = false;
    select("#try").setAttribute("aria-expanded", "false");
    const trigger = scene ? stage : select("#try");
    trigger.focus({ preventScroll: true });
    trigger.scrollIntoView({ block: "center" });
    syncPlayback();
  };
  try {
    const { start } = await import("./live/demo.js");
    start(practice, close, scene);
  } catch {
    practice.innerHTML =
      '<p role="alert">The demo could not load. Refresh the page or watch the tour.</p><button>Back to preview</button>';
    practice.querySelector("button").onclick = close;
  }
}
select("#try").onclick = () => tryDemo();
stage.onclick = () => tryDemo(scenes[current].id);
if (location.hash === "#watch") select("#watch").click();
if (location.hash === "#try") tryDemo();
if (location.hash === "#sorting") tryDemo("sorting");
