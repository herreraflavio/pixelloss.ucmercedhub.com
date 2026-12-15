// Run before the stylesheet to avoid flashing the wrong theme.
(() => {
  const root = document.documentElement;
  const systemDark = matchMedia("(prefers-color-scheme: dark)").matches;
  let mode = "system";
  try {
    mode = localStorage.getItem("pixelloss.theme") || "system";
  } catch (error) {}
  if (!["system", "light", "dark"].includes(mode)) mode = "system";
  root.dataset.themeMode = mode;
  root.dataset.theme = mode === "system" ? (systemDark ? "dark" : "light") : mode;
  const meta = document.getElementById("theme-color-meta");
  if (meta) meta.content = root.dataset.theme === "dark" ? "#141616" : "#f7f8f8";
})();
