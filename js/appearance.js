// Dark, Light or Automatic, as in the app (somare-app js/appearance.js). Dark is
// the default. Loaded in <head> without defer, so the saved look is on the page
// before the first paint. The choice stays in this browser.
(function () {
  var KEY = 'vamav:appearance';
  var CHOICES = [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Automatic']];
  var BAR = { dark: '#0b0e1a', light: '#faf5ee' };
  var prefersLight = matchMedia('(prefers-color-scheme: light)');
  var choice = 'dark';
  function read(v) { choice = CHOICES.some(function (c) { return c[0] === v; }) ? v : 'dark'; }
  try { read(localStorage.getItem(KEY)); } catch (e) { /* storage blocked: dark */ }

  function apply() {
    var mode = choice === 'auto' ? (prefersLight.matches ? 'light' : 'dark') : choice;
    document.documentElement.setAttribute('data-theme', mode);
    var bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.setAttribute('content', BAR[mode]);
    document.querySelectorAll('.appearance [data-mode]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === choice));
    });
  }
  apply();
  if (prefersLight.addEventListener) prefersLight.addEventListener('change', apply);
  // Another tab changed it.
  addEventListener('storage', function (e) { if (e.key === KEY) { read(e.newValue); apply(); } });

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.appearance').forEach(function (row) {
      CHOICES.forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button'; b.dataset.mode = c[0]; b.textContent = c[1];
        b.addEventListener('click', function () {
          choice = c[0];
          try { localStorage.setItem(KEY, choice); } catch (e) { /* holds until the page closes */ }
          apply();
        });
        row.appendChild(b);
      });
    });
    apply();
  });
})();
