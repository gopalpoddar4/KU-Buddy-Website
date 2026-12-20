// Synchronous pre-paint theme initializer (loaded in <head> to prevent theme flash)
(function () {
  var THEME_KEY = "ku_buddy_theme";
  var saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch (e) {
    saved = null;
  }
  var theme =
    saved === "dark" || saved === "light"
      ? saved
      : window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  document.documentElement.setAttribute("data-theme", theme);
})();
