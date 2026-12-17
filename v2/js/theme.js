/* Runs in <head> before paint so the saved theme never flashes. */
(function () {
  try {
    var t = localStorage.getItem("ls2-theme");
    if (!t) t = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
  } catch (e) { document.documentElement.setAttribute("data-theme", "light"); }
})();
