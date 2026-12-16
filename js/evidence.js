/* project.html: a screenshot that has not been added yet is replaced by an "Evidence needed" box. */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll("img[data-evidence]"), function (img) {
    function swap() { var d = document.createElement("div"); d.className = "doc-slot"; d.innerHTML = img.getAttribute("data-evidence"); if (img.parentNode) img.replaceWith(d); }
    if (img.complete && img.naturalWidth === 0) swap(); else img.addEventListener("error", swap);
  });
})();
