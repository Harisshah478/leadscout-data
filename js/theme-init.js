/* Sets the light/dark theme before the page paints (loaded in <head>, not deferred, to avoid a flash). */
(function () {
  try {
    var stored = localStorage.getItem("lsd-theme");
    var theme = stored || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0a0e14" : "#ffffff");
  } catch (e) {}
})();
