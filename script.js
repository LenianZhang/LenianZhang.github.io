/* ------------------------------------------------------------------
   Lenian Zhang — personal site
   Vanilla JS only: theme persistence, an animated "network" background,
   scroll reveals, and a small panel that reports what the browser knows
   about its own connection (used in the CSI205TC network analysis).
   ------------------------------------------------------------------ */
"use strict";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- theme ---------------- */
const THEME_KEY = "lz-theme";

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const toggle = document.getElementById("themeToggle");
  if (toggle) {
    toggle.setAttribute("aria-pressed", String(theme === "light"));
    toggle.setAttribute("aria-label",
      theme === "light" ? "Switch to dark theme" : "Switch to light theme");
  }
}

(function initTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  const systemLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  applyTheme(stored || (systemLight ? "light" : "dark"));
})();

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("themeToggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
});

/* ---------------- background network graph ---------------- */
(function networkCanvas() {
  const canvas = document.getElementById("netCanvas");
  if (!canvas || prefersReducedMotion) return;

  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let nodes = [];
  let rafId = null;

  const NODE_COUNT = 46;
  const LINK_DISTANCE = 150;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    nodes = Array.from({ length: NODE_COUNT }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: 1.2 + Math.random() * 1.8,
    }));
  }

  function frame() {
    ctx.clearRect(0, 0, width, height);
    const accent = getComputedStyle(document.documentElement)
      .getPropertyValue("--accent").trim() || "#4c9aff";

    for (const node of nodes) {
      node.x += node.vx;
      node.y += node.vy;
      if (node.x < -20) node.x = width + 20;
      if (node.x > width + 20) node.x = -20;
      if (node.y < -20) node.y = height + 20;
      if (node.y > height + 20) node.y = -20;
    }

    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < LINK_DISTANCE) {
          ctx.globalAlpha = (1 - dist / LINK_DISTANCE) * 0.35;
          ctx.strokeStyle = accent;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    ctx.globalAlpha = 0.75;
    ctx.fillStyle = accent;
    for (const node of nodes) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    rafId = window.requestAnimationFrame(frame);
  }

  function start() {
    if (rafId === null) {
      rafId = window.requestAnimationFrame(frame);
    }
  }

  function stop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  resize();
  start();
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });
})();

/* ---------------- scroll reveal ---------------- */
(function scrollReveal() {
  const targets = document.querySelectorAll(".section, .skill-card, .project-card, .lab-card");
  if (!("IntersectionObserver" in window) || prefersReducedMotion) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  targets.forEach((el) => el.classList.add("reveal"));
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  targets.forEach((el) => observer.observe(el));
})();

/* ---------------- network lab panel ---------------- */
(function networkLab() {
  const $ = (id) => document.getElementById(id);
  if (!$("netStatus")) return;

  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  $("netStatus").textContent = navigator.onLine ? "online" : "offline";
  if (connection) {
    $("netType").textContent = connection.effectiveType || "unknown";
    $("netDownlink").textContent = connection.downlink ? `${connection.downlink} Mbit/s` : "—";
    $("netRtt").textContent = connection.rtt !== undefined ? `${connection.rtt} ms` : "—";
  } else {
    $("netType").textContent = "not exposed";
    $("netDownlink").textContent = "not exposed";
    $("netRtt").textContent = "not exposed";
  }

  $("pageProtocol").textContent = location.protocol.replace(":", "").toUpperCase() || "—";
  $("pageHost").textContent = location.host || "—";

  window.addEventListener("load", () => {
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav) {
      $("pageDomReady").textContent =
        `${Math.round(nav.domContentLoadedEventEnd)} ms after navigation start`;
    }
    const resources = performance.getEntriesByType("resource");
    $("pageResources").textContent = `${resources.length} requests`;
  });

  // One HTTPS request to a public IP echo service. It is deliberately visible
  // in the browser's network panel so the DNS/TCP/TLS/HTTP phases can be read
  // from the timing tab.
  const started = performance.now();
  const IP_ENDPOINT = "https://api64.ipify.org?format=json";
  fetch(IP_ENDPOINT, { cache: "no-store" })
    .then((response) => response.json())
    .then((data) => {
      $("publicIp").textContent = data.ip || "unavailable";
      $("lookupTime").textContent = `${Math.round(performance.now() - started)} ms (HTTPS round trip)`;
    })
    .catch(() => {
      $("publicIp").textContent = "lookup blocked";
      $("lookupTime").textContent = "—";
    })
    .finally(() => {
      const entry = performance.getEntriesByName(IP_ENDPOINT).pop();
      if (entry && entry.domainLookupEnd > entry.domainLookupStart) {
        $("publicDns").textContent =
          `${Math.round(entry.domainLookupEnd - entry.domainLookupStart)} ms`;
      }
    });
})();
