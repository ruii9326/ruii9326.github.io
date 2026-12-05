(function () {
  'use strict';

  var themeKey = 'twonc-reader-theme';
  var previousThemeKey = 'ruii9326-theme';
  var themes = ['light', 'sepia', 'dark'];
  var root = document.documentElement;
  var themeAttribute = document.currentScript.hasAttribute('data-reader') ? 'data-reader-theme' : 'data-theme';
  var fontSizeKey = 'twonc-reader-font-size';
  var defaultFontSize = 18;
  var minFontSize = 15;
  var maxFontSize = 24;
  var fontSize = storedFontSize() || defaultFontSize;

  function storedTheme() {
    try {
      var theme = localStorage.getItem(themeKey);
      if (themes.includes(theme)) return theme;
      var previous = localStorage.getItem(previousThemeKey);
      if (themes.includes(previous)) return previous;
    } catch (error) {}
    return null;
  }

  function apply(theme, save) {
    if (!themes.includes(theme)) return;
    root.setAttribute(themeAttribute, theme);
    if (!save) return;
    try { localStorage.setItem(themeKey, theme); } catch (error) {}
  }

  function clampFontSize(size) {
    return Math.min(maxFontSize, Math.max(minFontSize, size));
  }

  function storedFontSize() {
    try {
      var saved = localStorage.getItem(fontSizeKey);
      if (!saved || !/^\d+$/.test(saved)) return null;
      return clampFontSize(Number(saved));
    } catch (error) {
      return null;
    }
  }

  function setFontSize(size, save) {
    fontSize = clampFontSize(size);
    root.style.setProperty('--reader-font-size', fontSize + 'px');
    if (!save) return;
    try { localStorage.setItem(fontSizeKey, String(fontSize)); } catch (error) {}
  }

  function bindFontControls(onChange) {
    var smaller = document.getElementById('fontDecBtn');
    var larger = document.getElementById('fontIncBtn');
    var value = document.getElementById('fontSizeVal');
    if (!smaller || !larger || !value) return;

    function update(size, save) {
      setFontSize(size, save);
      value.textContent = fontSize + 'px';
      smaller.disabled = fontSize === minFontSize;
      larger.disabled = fontSize === maxFontSize;
      if (onChange) onChange();
    }

    smaller.addEventListener('click', function () { update(fontSize - 1, true); });
    larger.addEventListener('click', function () { update(fontSize + 1, true); });
    window.addEventListener('pageshow', function () { update(storedFontSize() || fontSize); });
    window.addEventListener('storage', function (event) {
      if (event.key === fontSizeKey || event.key === null) update(storedFontSize() || defaultFontSize);
    });
    update(fontSize);
  }

  window.ruii9326Appearance = { storedTheme: storedTheme, apply: apply, bindFontControls: bindFontControls };
  apply(storedTheme() || 'light');
  setFontSize(fontSize);
})();
