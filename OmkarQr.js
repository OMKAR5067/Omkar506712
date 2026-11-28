// Education is edited in index.html (search for: EDIT YOUR EDUCATION)

const $ = id => document.getElementById(id);
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;
const hasGsap = typeof gsap !== "undefined";
const tiles = [...document.querySelectorAll(".tile")];

// Missing profile photo: show initials instead
document.querySelectorAll(".avatar img").forEach(img => {
  const hide = () => img.remove();
  if (img.complete && !img.naturalWidth) hide();
  else img.addEventListener("error", hide);
});

// ---------- toast ----------
let toastTimer;
function toast(message) {
  const t = $("toast");
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

// ---------- education: tap to open details ----------
document.querySelectorAll(".timeline li").forEach(li => li.addEventListener("click", () => li.classList.toggle("open")));

// ---------- intro card (your original animation) ----------
const card = document.getElementById("card");
const container = document.querySelector(".container");
tiles.forEach((tile, i) => tile.style.setProperty("--i", i));

function startPage() {
  container.style.display = "none";
  document.body.classList.add("ready"); // starts the phone / tablet / desktop animation
  toast("✔ Card scanned successfully");
}

if (hasGsap) {
  let tl = gsap.timeline({ onComplete: startPage });
  tl.from(card, { scale: 0, opacity: 0, duration: 1, ease: "back.out(1.7)" })
    .to(card, { rotateY: 180, duration: 1, ease: "power2.inOut" })
    .to(card, { duration: 0.4 })
    .to(card, { rotateY: 360, duration: 1, ease: "power2.inOut" })
    .to(card, { scale: 0, opacity: 0, duration: 0.8, ease: "power2.in" })
    .to(container, { opacity: 0, duration: 0.6 });

  // Click to flip
  let flipped = false;
  card.addEventListener("click", () => {
    flipped = !flipped;
    gsap.to(card, { rotateY: flipped ? 180 : 0, duration: 0.8, ease: "power2.inOut" });
  });
} else {
  startPage();
}

// ---------- preview card ----------
const preview = $("preview");
let current, showTimer, hideTimer;

function openPreview(tile, asSheet) {
  clearTimeout(hideTimer);
  current = tile;
  const color = tile.style.getPropertyValue("--c");
  preview.style.cssText = `--c:${color}`;
  $("pIcon").className = tile.querySelector("i").className;
  $("pName").textContent = tile.querySelector("span").textContent;
  $("pHandle").textContent = tile.dataset.handle;
  $("pInfo").textContent = tile.dataset.info;

  const open = $("pOpen");
  open.textContent = tile.dataset.action;
  open.href = tile.getAttribute("href");
  if (tile.target) { open.target = tile.target; open.rel = tile.rel; }
  else { open.removeAttribute("target"); }

  // Live view only for your own website (big platforms block embedding)
  const live = $("pLive");
  live.replaceChildren();
  live.hidden = !tile.dataset.live;
  if (tile.dataset.live) {
    const frame = document.createElement("iframe");
    frame.src = tile.href;
    frame.title = "Live website preview";
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    live.appendChild(frame);
  }

  preview.classList.toggle("sheet", asSheet);
  $("backdrop").hidden = !asSheet;
  preview.hidden = false;

  if (!asSheet) {
    const r = tile.getBoundingClientRect();
    const w = preview.offsetWidth, h = preview.offsetHeight;
    // beside the tile if there is room, otherwise above or below it
    let left = r.right + 10, top = r.top + r.height / 2 - h / 2;
    if (left + w > innerWidth - 12) left = r.left - w - 10;
    if (left < 12) {
      left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), innerWidth - w - 12);
      top = r.bottom + h + 10 < innerHeight ? r.bottom + 10 : r.top - h - 10;
    }
    preview.style.left = `${left}px`;
    preview.style.top = `${Math.min(Math.max(12, top), Math.max(12, innerHeight - h - 12))}px`;
  }
}
function closePreview() {
  clearTimeout(showTimer);
  preview.hidden = true;
  $("backdrop").hidden = true;
  $("pLive").replaceChildren();
}
function closeSoon() {
  clearTimeout(showTimer);
  hideTimer = setTimeout(closePreview, 250);
}

tiles.forEach(tile => {
  if (canHover) {
    tile.addEventListener("mouseenter", () => {
      clearTimeout(hideTimer);
      showTimer = setTimeout(() => openPreview(tile, false), 180);
    });
    tile.addEventListener("mouseleave", closeSoon);
    tile.addEventListener("focus", () => { if (tile.matches(":focus-visible")) openPreview(tile, false); });
  } else {
    // phones have no hover: first tap shows the preview, its button opens the link
    tile.addEventListener("click", e => { e.preventDefault(); openPreview(tile, true); });
  }
  tile.addEventListener("pointermove", e => {
    const r = tile.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    tile.style.setProperty("--x", `${x * 100}%`);
    tile.style.setProperty("--y", `${y * 100}%`);
    if (canHover && !calm) tile.style.transform = `perspective(500px) rotateX(${(.5 - y) * 18}deg) rotateY(${(x - .5) * 18}deg) translateY(-4px)`;
  });
  tile.addEventListener("pointerleave", () => tile.style.transform = "");
});
preview.addEventListener("mouseenter", () => clearTimeout(hideTimer));
preview.addEventListener("mouseleave", () => { if (!preview.classList.contains("sheet")) closeSoon(); });
$("close").addEventListener("click", closePreview);
$("backdrop").addEventListener("click", closePreview);
addEventListener("scroll", () => { if (!preview.classList.contains("sheet")) closePreview(); }, { passive: true });

// ---------- copy ----------
async function copy(text, message) {
  try { await navigator.clipboard.writeText(text); toast(message); }
  catch { prompt("Copy this:", text); }
}
$("pCopy").addEventListener("click", () => {
  const href = current.getAttribute("href");
  const text = /^(tel|mailto|upi):/.test(href) ? current.dataset.handle : href;
  copy(text, "Copied!");
});

// ---------- search and filter ----------
let group = "all";
function applyFilter() {
  const q = $("search").value.trim().toLowerCase();
  let shown = 0;
  tiles.forEach(t => {
    const match = (group === "all" || t.dataset.group === group) && t.textContent.toLowerCase().includes(q);
    t.hidden = !match;
    if (match) shown++;
  });
  $("empty").hidden = shown > 0;
  closePreview();
}
$("search").addEventListener("input", applyFilter);
document.querySelectorAll("[data-filter]").forEach(btn => btn.addEventListener("click", () => {
  group = btn.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach(b => b.classList.toggle("on", b === btn));
  applyFilter();
}));
addEventListener("keydown", e => {
  if (e.key === "Escape") closePreview();
  if (e.key === "/" && document.activeElement !== $("search")) { e.preventDefault(); $("search").focus(); }
});

// ---------- save contact, share, theme ----------
$("save").addEventListener("click", () => {
  const card = ["BEGIN:VCARD", "VERSION:3.0", "N:Patil;Omkar;;;", "FN:Omkar Patil",
    "TEL;TYPE=CELL:+917400410039", "EMAIL:omkarpatil5067@gmail.com",
    "URL:https://omkar5067.github.io/Ompa/", "END:VCARD"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([card], { type: "text/vcard" }));
  a.download = "Omkar_Patil.vcf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Contact file downloaded");
});
$("share").addEventListener("click", () => {
  if (navigator.share) navigator.share({ title: "Omkar Patil", url: location.href }).catch(() => {});
  else copy(location.href, "Page link copied");
});
try { if (localStorage.getItem("theme") === "light") root.classList.add("light"); } catch {}
$("theme").addEventListener("click", () => {
  const light = root.classList.toggle("light");
  try { localStorage.setItem("theme", light ? "light" : "dark"); } catch {}
});

// ---------- typing effect ----------
const lines = ["Welcome to my contact page.", "Pick any platform to reach me.", "Hover or tap to preview."];
if (!calm) {
  let line = 0, pos = 0, step = 1;
  (function type() {
    pos += step;
    $("typed").textContent = lines[line].slice(0, pos);
    let wait = step > 0 ? 60 : 30;
    if (pos === lines[line].length) { step = -1; wait = 1600; }
    else if (pos === 0) { step = 1; line = (line + 1) % lines.length; }
    setTimeout(type, wait);
  })();
}

// ---------- floating particles ----------
const canvas = $("stars"), ctx = canvas.getContext("2d");
let dots = [];
function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  dots = Array.from({ length: Math.min(70, innerWidth / 14) }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35
  }));
}
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = ctx.strokeStyle = "#8f85ff";
  dots.forEach((d, i) => {
    d.x = (d.x + d.vx + canvas.width) % canvas.width;
    d.y = (d.y + d.vy + canvas.height) % canvas.height;
    ctx.globalAlpha = .7;
    ctx.fillRect(d.x, d.y, 2, 2);
    dots.slice(i + 1).forEach(o => {
      const dist = Math.hypot(d.x - o.x, d.y - o.y);
      if (dist < 110) {
        ctx.globalAlpha = (1 - dist / 110) * .25;
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(o.x, o.y); ctx.stroke();
      }
    });
  });
  if (!calm) requestAnimationFrame(draw);
}
addEventListener("resize", () => { resize(); if (calm) draw(); });
resize();
draw();
