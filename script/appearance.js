(function () {
  'use strict';

  var themeKey = 'twonc-reader-theme';
  var previousThemeKey = 'ruii9326-theme';
  var themes = ['light', 'sepia', 'dark'];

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
    document.documentElement.dataset.theme = theme;
    if (!save) return;
    try { localStorage.setItem(themeKey, theme); } catch (error) {}
  }

  window.ruii9326Appearance = { storedTheme: storedTheme, apply: apply };
  apply(storedTheme() || 'light');
})();
