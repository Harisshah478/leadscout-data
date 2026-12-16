/* Home page: ?target=... pre-fills the free trial form. */
(function () {
  var target = new URLSearchParams(location.search).get('target');
  if (!target) return;
  var input = document.getElementById('trial-target');
  if (input) input.value = target;
})();
