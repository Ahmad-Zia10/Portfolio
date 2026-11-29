/**
 * Progressive-enhancement UI behavior: the mobile nav and the hero portrait.
 *
 * This lives in a module imported by BaseLayout rather than in <script> tags
 * inside the components, because component-level scripts are not reliably
 * bundled when the component is rendered through a named slot.
 *
 * Everything here is additive — the nav links work without JS.
 */

export function initUI() {
  setupNav();
  setupPortrait();
  setupCountUps();
  setupClock();
}

/**
 * Case-study metrics count up when they scroll into view.
 *
 * Values are prose as often as numbers — "~88%", "500+", "<1s", but also
 * "All-India" and "Eliminated" — so each is split into prefix, number and
 * suffix, and anything without a number is left exactly as written. The
 * element keeps its final text in the HTML, so no-JS and reduced-motion
 * readers see the real figure and nothing animates.
 */
function setupCountUps() {
  const els = [...document.querySelectorAll<HTMLElement>("[data-countup]")];
  if (!els.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        io.unobserve(el);
        if (!claim(el, "Count")) return;
        animateValue(el, el.dataset.countup ?? el.textContent ?? "");
      });
    },
    { threshold: 0.6 },
  );

  els.forEach((el) => io.observe(el));
}

function animateValue(el: HTMLElement, raw: string) {
  // Anchor on the LAST number in the string. A value like "p95 <200ms" leads
  // with a number that is part of the label, and counting that one up instead
  // of the measurement reads as a glitch.
  const match = raw.match(/^(.*?)([\d.]+)(\D*)$/);
  if (!match) return; // "All-India", "Eliminated" — nothing to count.

  const [, prefix, digits, suffix] = match;
  const target = Number(digits);
  if (!Number.isFinite(target)) return;

  // Match the written precision so "<1s" does not animate to "1.00s".
  const dp = digits.includes(".") ? digits.split(".")[1].length : 0;
  const dur = 700;
  const t0 = performance.now();

  const step = (now: number) => {
    const p = Math.min((now - t0) / dur, 1);
    // easeOutCubic: fast first, settles gently on the real number.
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = prefix + (target * eased).toFixed(dp) + suffix;
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = raw; // land on the exact string, not a rounding of it
  };

  requestAnimationFrame(step);
}

/**
 * Local time in the status line, ticking once a minute.
 *
 * The markup ships a server-rendered time so the line is never blank; this
 * replaces it with the reader's view of the owner's clock and keeps it true.
 */
function setupClock() {
  const el = document.querySelector<HTMLElement>("[data-clock]");
  if (!el || !claim(el, "Clock")) return;

  const zone = el.dataset.clock || "Asia/Kolkata";

  const tick = () => {
    try {
      el.textContent = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: zone,
      }).format(new Date());
    } catch {
      /* unknown zone: leave the server-rendered value in place */
    }
  };

  tick();
  window.setInterval(tick, 30_000);
}

/**
 * True the first time this element is seen, false afterwards.
 *
 * initUI runs on first load and again on every view transition, and a
 * transition may reuse DOM (persisted islands) rather than replace it — so
 * binding must never stack. A toggle bound twice cancels itself out.
 */
function claim(el: Element, key: string) {
  const flag = `bound${key}`;
  if ((el as HTMLElement).dataset[flag] === "1") return false;
  (el as HTMLElement).dataset[flag] = "1";
  return true;
}

/**
 * Hero portrait sharpen.
 *
 * On pointer devices the effect is pure CSS (:hover). Touch devices have no
 * hover, so the sharpen plays once shortly after load instead — otherwise the
 * portrait would stay permanently coarse there.
 */
function setupPortrait() {
  const portrait = document.querySelector<HTMLElement>("[data-portrait]");
  if (!portrait) return;
  if (!claim(portrait, "Portrait")) return;

  const canHover = window.matchMedia("(hover: hover)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (canHover || reduced) return;

  window.setTimeout(() => {
    portrait.dataset.sharpen = "";
  }, 400);
}

function setupNav() {
  const toggle = document.querySelector<HTMLButtonElement>("[data-nav-toggle]");
  const overlay = document.querySelector<HTMLElement>("[data-nav-overlay]");
  const label = document.querySelector<HTMLElement>("[data-nav-label]");
  if (!toggle || !overlay || !label) return;
  if (!claim(toggle, "Nav")) return;

  const setOpen = (open: boolean) => {
    overlay.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Close" : "Menu";
    document.body.style.overflow = open ? "hidden" : "";
  };

  toggle.addEventListener("click", () =>
    setOpen(toggle.getAttribute("aria-expanded") !== "true"),
  );

  overlay
    .querySelectorAll("[data-nav-close]")
    .forEach((a) => a.addEventListener("click", () => setOpen(false)));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !overlay.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
}
