const THEME_KEY = "pixelloss.theme";
const themeChoices = ["system", "light", "dark"];
const root = document.documentElement;
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

function writeStoredTheme(mode) {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch (error) {}
}

function resolvedTheme(mode) {
  return mode === "system" ? (systemTheme.matches ? "dark" : "light") : mode;
}

function applyTheme(mode, options = {}) {
  const safeMode = themeChoices.includes(mode) ? mode : "system";
  root.dataset.themeMode = safeMode;
  root.dataset.theme = resolvedTheme(safeMode);

  const meta = document.getElementById("theme-color-meta");
  if (meta) meta.content = getComputedStyle(root).getPropertyValue("--page").trim();

  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.setAttribute("aria-checked", button.dataset.themeChoice === safeMode ? "true" : "false");
  });

  const toggle = document.querySelector("[data-theme-toggle]");
  const selected = document.querySelector(`[data-theme-choice="${safeMode}"]`);
  if (toggle && selected) {
    const label = `Color theme: ${safeMode[0].toUpperCase() + safeMode.slice(1)}`;
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    toggle.querySelector("[data-theme-icon]").replaceChildren(selected.querySelector(".icon").cloneNode(true));
  }

  if (options.persist) writeStoredTheme(safeMode);
}

function initThemeControls() {
  applyTheme(root.dataset.themeMode);
  const picker = document.querySelector("[data-theme-picker]");
  const toggle = picker?.querySelector("[data-theme-toggle]");
  const menu = picker?.querySelector("[role=menu]");
  const choices = [...document.querySelectorAll("[data-theme-choice]")];
  if (!picker || !toggle || !menu) return;

  function close(restoreFocus = false) {
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }

  function open(index = choices.findIndex((button) => button.getAttribute("aria-checked") === "true")) {
    const navToggle = document.querySelector("[data-nav-toggle]");
    if (navToggle?.getAttribute("aria-expanded") === "true") navToggle.click();
    menu.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    choices[Math.max(0, index)]?.focus({ preventScroll: true });
  }

  toggle.addEventListener("click", () => {
    if (menu.hidden) open();
    else close(true);
  });
  toggle.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    open(event.key === "ArrowUp" ? choices.length - 1 : 0);
  });
  menu.addEventListener("keydown", (event) => {
    const index = choices.indexOf(document.activeElement);
    const next = {
      ArrowDown: (index + 1) % choices.length,
      ArrowUp: (index - 1 + choices.length) % choices.length,
      Home: 0,
      End: choices.length - 1
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      choices[next].focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choices[index]?.click();
    } else if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab") {
      // Return to the trigger so the browser continues the normal page tab order.
      close(true);
    }
  });
  document.addEventListener("click", (event) => {
    if (!picker.contains(event.target)) close();
  });
  picker.addEventListener("focusout", (event) => {
    if (!picker.contains(event.relatedTarget)) close();
  });

  choices.forEach((button) => {
    button.addEventListener("click", () => {
      applyTheme(button.dataset.themeChoice, { persist: true });
      close(true);
    });
  });

  systemTheme.addEventListener("change", () => {
    if (root.dataset.themeMode === "system") applyTheme("system");
  });
}

function initSiteShare() {
  const button = document.querySelector("[data-share-site]");
  const status = document.querySelector("[data-share-status]");
  const url = document.querySelector('link[rel="canonical"]').href;
  let clearStatus;

  button.addEventListener("click", async () => {
    clearTimeout(clearStatus);
    status.textContent = "";

    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      status.textContent = "Link copied";
      clearStatus = setTimeout(() => { status.textContent = ""; }, 2500);
    } catch {
      window.prompt("Copy the Pixel Loss link", url);
    }
  });
}

function initNavigation() {
  const toggle = document.querySelector("[data-nav-toggle]");
  const menu = document.querySelector("[data-nav-menu]");
  if (!toggle || !menu) return;

  function setOpen(isOpen) {
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    toggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
    menu.classList.toggle("is-open", isOpen);
  }

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (!menu.classList.contains("is-open")) return;
    const target = event.target;
    if (target instanceof Node && !menu.contains(target) && !toggle.contains(target)) setOpen(false);
  });

  window.addEventListener("blur", () => setOpen(false));
  document.addEventListener("focusin", (event) => {
    if (!menu.contains(event.target) && event.target !== toggle) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus({ preventScroll: true });
    }
  });
}

function initCurrentSection() {
  const links = [...document.querySelectorAll(".site-nav__link")];
  const sections = links.map((link) => document.querySelector(link.hash));
  let activeIndex = 0;

  function update() {
    const atBottom = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const top = Math.max(100, window.innerHeight * 0.3);
    let current = 0;
    for (let i = 1; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= top) current = i;
    }
    if (atBottom) {
      // On tall screens both the guide and schedule can fit at the end of the page.
      const target = links.findIndex((link) => link.hash === location.hash);
      current = target > 0 && sections[target].getBoundingClientRect().top >= 0
        ? target
        : sections.length - 1;
    }

    if (activeIndex === current) return;
    links[activeIndex].removeAttribute("aria-current");
    links[current].setAttribute("aria-current", "location");
    activeIndex = current;
  }

  update();
  window.addEventListener("hashchange", update);
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

function initFullscreenControls() {
  const shell = document.querySelector("[data-map-shell]");
  const button = shell.querySelector("[data-fullscreen-toggle]");
  const label = button.querySelector("[data-fullscreen-label]");
  const preview = shell.querySelector(".game-preview");
  const frame = shell.querySelector("iframe");
  const compact = window.matchMedia("(max-width: 818px), (pointer: coarse), (max-width: 1024px) and (max-height: 540px)");
  const background = document.querySelectorAll(".site-header, .page-intro, .content-band, .site-footer");
  let returnFocus;
  let scrollTop = 0;

  function syncPreview() {
    if (root.classList.contains("map-expanded")) return;
    root.classList.toggle("map-compact", compact.matches);
    preview.hidden = !compact.matches;
    frame.inert = compact.matches;
  }

  // The keyboard can shrink the visual viewport without resizing an iframe.
  const viewport = window.visualViewport;
  function fitGame() {
    if (!viewport || viewport.scale !== 1) return;
    shell.style.setProperty("--game-height", viewport.height + "px");
    shell.style.setProperty("--game-top", viewport.offsetTop + "px");
  }

  function setExpanded(expanded) {
    if (expanded === root.classList.contains("map-expanded")) return;
    if (expanded) {
      scrollTop = window.scrollY;
      returnFocus = document.activeElement === preview ? preview : button;
      root.style.setProperty("--map-placeholder", shell.parentElement.offsetHeight + "px");
      preview.hidden = true;
      frame.inert = false;
    }
    root.classList.toggle("map-expanded", expanded);
    background.forEach((element) => { element.inert = expanded; });
    const playing = expanded && root.classList.contains("map-compact");
    label.textContent = playing ? "Done" : expanded ? "Exit Full Screen" : "Full Screen";
    button.title = playing ? "Done, return to Pixel Loss" : expanded ? "Exit full screen" : "Enter full screen";
    button.setAttribute("aria-label", button.title);
    if (playing) {
      fitGame();
      viewport?.addEventListener("resize", fitGame);
      viewport?.addEventListener("scroll", fitGame);
      button.focus({ preventScroll: true });
    }
    if (!expanded) {
      viewport?.removeEventListener("resize", fitGame);
      viewport?.removeEventListener("scroll", fitGame);
      shell.style.removeProperty("--game-height");
      shell.style.removeProperty("--game-top");
      root.style.removeProperty("--map-placeholder");
      syncPreview();
      window.scrollTo({ top: scrollTop, behavior: "instant" });
      (returnFocus === preview && !preview.hidden ? preview : button).focus({ preventScroll: true });
    }
  }

  syncPreview();
  compact.addEventListener("change", syncPreview);
  preview.addEventListener("click", () => setExpanded(true));

  button.addEventListener("click", async () => {
    if (document.fullscreenElement === shell) {
      await document.exitFullscreen();
      return;
    }
    if (root.classList.contains("map-expanded")) {
      setExpanded(false);
      return;
    }
    if (compact.matches) {
      setExpanded(true);
      return;
    }

    // Keep the same iframe and map position even if the browser denies fullscreen.
    if (document.fullscreenEnabled && shell.requestFullscreen) {
      try {
        await shell.requestFullscreen();
        return;
      } catch {
        // Fall through to a viewport-sized map without opening a popup.
      }
    }
    setExpanded(true);
  });

  document.addEventListener("fullscreenchange", () => {
    setExpanded(document.fullscreenElement === shell);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.fullscreenElement && root.classList.contains("map-expanded")) {
      setExpanded(false);
    }
  });
}

initThemeControls();
initSiteShare();
initNavigation();
initCurrentSection();
initFullscreenControls();
