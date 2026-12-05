/* Điều hướng, cài đặt đọc và nhạc nền. Mỗi trang khai báo cấu hình trong window.RUII9326_PAGE. */

(function () {
  var page = window.RUII9326_PAGE || {};
  var root = document.documentElement;
  root.classList.add('js');

  var langListeners = [];
  var closeSettingsMenu = null;
  var closeMusicMenu = null;
  window.RUII9326 = window.RUII9326 || {};

  // ===== CẤU HÌNH DANH SÁCH NHẠC THEO KHU VỰC =====
  var MUSIC_GROUPS = {
    home: {
      labelVi: 'Trang chủ',
      labelEn: 'Home',
      tracks: [
        { id: 'subzero-overture', title: 'Subzero Overture', author: 'ruii9326', duration: '2:15', file: 'audio/subzero-overture.mp3' },
        { id: 'aurora-over-the-city', title: 'Aurora Over the City', author: 'ruii9326', duration: '3:39', file: 'audio/aurora-over-the-city.mp3' }
      ]
    },
    'nine-continents': {
      labelVi: 'Chín Đại Lục',
      labelEn: 'Nine Continents',
      tracks: [
        { id: 'echoes-of-the-cham', title: 'Echoes of the Cham', author: 'ruii9326', duration: '3:32', file: 'audio/echoes-of-the-cham.mp3' }
      ]
    },
    stories: {
      labelVi: 'Truyện ngắn',
      labelEn: 'Short Stories',
      tracks: [
        { id: 'midnight-at-the-opera', title: 'Midnight at the Opera', author: 'ruii9326', duration: '2:53', file: 'audio/midnight-at-the-opera.mp3' },
        { id: 'evening-at-the-table', title: 'Evening at the Table', author: 'ruii9326', duration: '2:08', file: 'audio/evening-at-the-table.mp3' }
      ]
    }
  };

  function resolveMusicGroupKey() {
    if (page.musicGroup && MUSIC_GROUPS[page.musicGroup]) return page.musicGroup;
    var p = (window.location.pathname || '').toLowerCase();
    if (p.indexOf('/theworldofninecontinents') !== -1) return 'nine-continents';
    if (p.indexOf('/truyen-ngan/') !== -1) return 'stories';
    return 'home';
  }

  function resolveAudioBase() {
    if (typeof page.audioBase === 'string') return page.audioBase;
    var scripts = document.querySelectorAll('script[src*="script/site.js"]');
    if (scripts.length) {
      var src = scripts[scripts.length - 1].getAttribute('src') || '';
      return src.replace(/script\/site\.js.*$/, '');
    }
    return '';
  }

  var musicGroupKey = resolveMusicGroupKey();
  var musicGroup = MUSIC_GROUPS[musicGroupKey] || MUSIC_GROUPS.home;
  var audioBase = resolveAudioBase();

  // Gắn trình phát nhạc vào thanh công cụ trước khi áp dụng ngôn ngữ.
  (function mountMusicDock() {
    var tools = document.getElementById('mastTools');
    if (document.getElementById('musicDock') || !tools) return;
    var dock = document.createElement('div');
    dock.className = 'music-dock';
    dock.id = 'musicDock';
    dock.innerHTML =
      '<div class="music-popover" id="musicPopover" role="dialog" aria-label="Danh sách nhạc nền" data-aria-vi="Danh sách nhạc nền" data-aria-en="Background music playlist">' +
        '<div class="music-popover__head">' +
          '<div>' +
            '<p class="music-popover__eyebrow" data-i18n data-vi="Nhạc nền" data-en="Soundtrack">Nhạc nền</p>' +
            '<p class="music-popover__section" id="musicSectionLabel" data-i18n data-vi="' + musicGroup.labelVi + '" data-en="' + musicGroup.labelEn + '">' + musicGroup.labelVi + '</p>' +
          '</div>' +
          '<span class="music-badge" id="musicBadge">' +
            '<span class="music-badge__dot" aria-hidden="true"></span>' +
            '<span id="musicBadgeText">Tắt</span>' +
          '</span>' +
        '</div>' +
        '<div class="music-controls">' +
          '<button class="music-ctrl-btn" type="button" id="musicPlayBtn" aria-pressed="false">' +
            '<span class="music-ctrl-btn__icon" id="musicPlayIcon" aria-hidden="true"></span>' +
            '<span id="musicPlayText">Phát</span>' +
          '</button>' +
          '<button class="music-ctrl-btn" type="button" id="musicRepeatBtn" aria-pressed="false">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/>' +
              '<path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>' +
              '<path d="M11 10h1.5v5"/><path d="M11 15h3"/>' +
            '</svg>' +
            '<span data-i18n data-vi="Lặp 1 bài" data-en="Repeat 1">Lặp 1 bài</span>' +
          '</button>' +
        '</div>' +
        '<div class="music-progress">' +
          '<div class="music-progress__bar" id="musicProgressTrack" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Tiến độ phát" data-aria-vi="Tiến độ phát" data-aria-en="Playback progress">' +
            '<span class="music-progress__fill" id="musicProgressFill"></span>' +
          '</div>' +
          '<div class="music-progress__times">' +
            '<span id="musicTimeNow">0:00</span>' +
            '<span id="musicTimeTotal">' + musicGroup.tracks[0].duration + '</span>' +
          '</div>' +
        '</div>' +
        '<ul class="music-list" id="musicList" role="listbox" aria-label="Danh sách bài hát" data-aria-vi="Danh sách bài hát" data-aria-en="Track list">' +
          musicGroup.tracks.map(function (t, idx) {
            var num = (idx + 1 < 10 ? '0' : '') + (idx + 1);
            return (
              '<li>' +
                '<button class="music-track" type="button" role="option" aria-selected="false" data-track-idx="' + idx + '">' +
                  '<span class="music-track__idx" aria-hidden="true">' +
                    '<span class="music-track__num">' + num + '</span>' +
                    '<span class="music-track__bars"><span></span><span></span><span></span></span>' +
                  '</span>' +
                  '<span class="music-track__info">' +
                    '<span class="music-track__title">' + t.title + '</span>' +
                    '<span class="music-track__author">' + (t.author || 'ruii9326') + '</span>' +
                  '</span>' +
                  '<span class="music-track__dur">' + t.duration + '</span>' +
                '</button>' +
              '</li>'
            );
          }).join('') +
        '</ul>' +
        '<div class="music-foot">' +
          '<label class="music-vol" for="musicVolumeSlider">' +
            '<span class="music-vol__icon" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>' +
            '</span>' +
            '<input class="music-vol__slider" id="musicVolumeSlider" type="range" min="0" max="100" step="1" value="30" aria-label="Âm lượng nhạc nền" data-aria-vi="Âm lượng nhạc nền" data-aria-en="Music volume">' +
            '<span class="music-vol__pct" id="musicVolumePct">30%</span>' +
          '</label>' +
          '<p class="music-credit" data-i18n data-vi="Tác giả: ruii9326 · Bản quyền © 2026 thuộc về tác giả" data-en="Music by ruii9326 · Copyright © 2026 by the author">Tác giả: ruii9326 · Bản quyền © 2026 thuộc về tác giả</p>' +
        '</div>' +
      '</div>' +
      '<button class="music-fab" type="button" id="musicFab" aria-haspopup="dialog" aria-expanded="false" aria-controls="musicPopover" aria-label="Danh sách nhạc nền" data-aria-vi="Danh sách nhạc nền" data-aria-en="Background music playlist">' +
        '<span class="music-fab__icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>' +
        '</span>' +
        '<span class="music-fab__bars" aria-hidden="true"><span></span><span></span><span></span></span>' +
        '<span class="music-fab__label" data-i18n data-vi="Nhạc" data-en="Music">Nhạc</span>' +
      '</button>';
    tools.insertBefore(dock, tools.querySelector('.menu-toggle'));
  })();

  // ===== LANGUAGE SWITCHER =====
  (function () {
    var switcher = document.getElementById('languageSwitcher');
    if (!switcher) return;
    var buttons = switcher.querySelectorAll('.lang-btn');
    var translatable = document.querySelectorAll('[data-i18n]');
    var ariaEls = document.querySelectorAll('[data-aria-vi]');
    var images = document.querySelectorAll('[data-alt-vi]');

    function applyLanguage(lang, save) {
      document.documentElement.lang = lang;

      translatable.forEach(function (el) {
        var value = el.getAttribute('data-' + lang);
        if (value !== null) el.innerHTML = value;
      });

      ariaEls.forEach(function (el) {
        var value = el.getAttribute('data-aria-' + lang);
        if (value !== null) el.setAttribute('aria-label', value);
      });

      images.forEach(function (img) {
        var alt = img.getAttribute('data-alt-' + lang);
        if (alt !== null) img.alt = alt;
      });

      buttons.forEach(function (button) {
        var active = button.getAttribute('data-lang') === lang;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      switcher.classList.toggle('en', lang === 'en');

      if (page.titleVi && page.titleEn) {
        document.title = lang === 'en' ? page.titleEn : page.titleVi;
      }

      var description = document.querySelector('meta[name="description"]');
      if (description && page.descVi && page.descEn) {
        description.setAttribute('content', lang === 'en' ? page.descEn : page.descVi);
      }

      if (typeof page.onLanguageChange === 'function') {
        page.onLanguageChange(lang);
      }
      langListeners.forEach(function (fn) { try { fn(lang); } catch (e) {} });
      if (save) {
        try { localStorage.setItem('ruii9326-language', lang); } catch (e) {}
      }
    }

    window.setLanguage = applyLanguage;

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var lang = button.getAttribute('data-lang');
        if (document.documentElement.lang !== lang) window.setLanguage(lang, true);
      });
    });

    var saved = null;
    try { saved = localStorage.getItem('ruii9326-language'); } catch (e) {}
    // Always apply on load, even with no saved preference, and do it
    // immediately (no fade/delay). This guarantees [data-i18n] elements
    // get their innerHTML applied (escaped markup in data-vi/data-en
    // parsed into real tags) on every first-time visit, not just when a
    // prior localStorage value exists. Without this, first-time visitors
    // (e.g. via in-app browsers that don't share cookies/localStorage
    // with a normal browser session) would see raw escaped HTML as plain
    // text instead of rendered links.
    applyLanguage(saved === 'en' ? 'en' : 'vi', false);
  })();

  // ===== THEME SWITCHER (light / dark) =====
  (function () {
    var switcher = document.getElementById('themeSwitcher');
    if (!switcher) return;
    var buttons = switcher.querySelectorAll('.theme-btn');

    var appearance = window.ruii9326Appearance;
    if (!appearance) return;

    function selectTheme(theme, save) {
      appearance.apply(theme, save);
      buttons.forEach(function (button) {
        var active = button.getAttribute('data-theme-choice') === theme;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    function syncTheme() {
      selectTheme(appearance.storedTheme() || root.dataset.theme || 'light');
    }

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        selectTheme(button.getAttribute('data-theme-choice'), true);
      });
    });
    syncTheme();
    window.addEventListener('pageshow', syncTheme);
    window.addEventListener('storage', function (event) {
      if (event.key === 'twonc-reader-theme' || event.key === null) syncTheme();
    });
  })();

  // ===== SETTINGS MENU (hamburger → popover with language + theme) =====
  (function () {
    var menu = document.getElementById('settingsMenu');
    var toggle = document.getElementById('settingsMenuToggle');
    var popover = document.getElementById('settingsPopover');
    if (!menu || !toggle) return;

    function closeMenu() {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
    closeSettingsMenu = closeMenu;

    function openMenu() {
      if (typeof closeMusicMenu === 'function') closeMusicMenu();
      if (window.RUII9326 && typeof window.RUII9326.closeTocDrawer === 'function') window.RUII9326.closeTocDrawer();
      menu.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
    }

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      if (menu.classList.contains('open')) closeMenu(); else openMenu();
    });

    document.addEventListener('click', function (e) {
      if (!menu.classList.contains('open')) return;
      if (!toggle.contains(e.target) && (!popover || !popover.contains(e.target))) closeMenu();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        closeMenu();
        toggle.focus();
      }
    });
  })();

// ===== "Quay lại" & "Trang Chủ" =====
(function () {
  var backLink = document.getElementById('backLink');
  var gateLink = document.getElementById('gateLink');

  // Ngăn xếp điều hướng tự quản lý (sessionStorage, theo từng tab) thay
  // vì dựa vào window.history.back() / document.referrer của trình
  // duyệt. Cả hai thứ đó không đáng tin khi lùi NHIỀU bước liên tiếp:
  // giá trị referrer bị làm mới/ghi đè ở mỗi lần điều hướng, còn
  // history.back() thực tế có thể bị GitHub Pages hoặc trình duyệt chen
  // thêm entry (canonical URL, bfcache miss...) khiến chuỗi lùi bị lặp
  // qua lại giữa 2 trang thay vì lùi tiếp về trang trước đó nữa. Ngăn
  // xếp này do chính mình ghi và đọc nên luôn đúng.
  var STACK_KEY = 'ruii9326-nav-stack';
  var here = window.location.href;
  var stack = [];
  try { stack = JSON.parse(sessionStorage.getItem(STACK_KEY) || '[]'); } catch (e) { stack = []; }
  if (!stack.length || stack[stack.length - 1] !== here) {
    stack.push(here);
    try { sessionStorage.setItem(STACK_KEY, JSON.stringify(stack)); } catch (e) {}
  }

  var referrer = document.referrer || '';
  var isInternal = false;
  var ref = null;
  try {
    if (referrer) {
      ref = new URL(referrer);
      isInternal = ref.hostname === 'ruii9326.github.io';
    }
  } catch (e) {}

  // Trang sẽ thật sự quay về nếu bấm "Quay lại" ngay bây giờ.
  var prevUrl = null;
  if (stack.length > 1) {
    prevUrl = stack[stack.length - 2];
  } else if (isInternal) {
    // Không có ngăn xếp của chính mình (tab/WebView hoàn toàn mới, ví dụ
    // in-app browser của FB/Zalo), nhưng referrer nội bộ vẫn cho biết
    // đúng trang đã dẫn tới đây.
    prevUrl = referrer || (backLink && backLink.getAttribute('data-fallback')) || null;
  }

  // Trang trước đó (nếu quay lại ngay bây giờ) có phải là Trang Chủ không.
  var goingHome = false;
  if (prevUrl) {
    try {
      var prevPath = new URL(prevUrl, window.location.href).pathname;
      goingHome = prevPath === '/' || prevPath === '/index.html';
    } catch (e) {}
  }

  if (backLink) {
    var backDock = backLink.closest && backLink.closest('.mast-dock');
    // Ẩn nút "Quay lại" khi: không có nơi để quay về (truy cập trực tiếp
    // qua link), HOẶC nơi quay về chính là Trang Chủ - xử lý giống hệt
    // trường hợp truy cập trực tiếp, để nút "Trang Chủ" (gateLink, nếu
    // trang có) đảm nhiệm thay vì hiện cả hai nút cùng trỏ về một chỗ.
    if (prevUrl && !goingHome) {
      if (backDock) backDock.classList.add('has-back');
      backLink.addEventListener('click', function (e) {
        e.preventDefault();
        stack.pop();
        if (stack.length) stack.pop();
        try { sessionStorage.setItem(STACK_KEY, JSON.stringify(stack)); } catch (err) {}
        window.location.href = prevUrl;
      });
    } else {
      if (backDock) backDock.classList.remove('has-back');
      backLink.style.display = 'none';
    }
  }

  if (gateLink) {
    var backLinkHidden = backLink && backLink.style.display === 'none';
    if (goingHome && !backLinkHidden) {
      gateLink.style.display = 'none';
    }
  }
})();


  // ===== CUỘN MƯỢT BẰNG JS =====
  // Không dựa vào CSS scroll-behavior: nhiều máy Windows bật "giảm chuyển động" làm cuộn mượt
  // của CSS bị tắt, trong khi đây là chuyển động do chính người dùng bấm nên vẫn cần chạy.
  var rafId = null;
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function jump(y) {
    try { window.scrollTo({ top: y, behavior: 'instant' }); } catch (e) { window.scrollTo(0, y); }
  }
  function currentY() { return window.pageYOffset || root.scrollTop || document.body.scrollTop || 0; }
  function cancelScroll() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    root.style.scrollBehavior = '';
  }
  function scrollToY(target, done) {
    cancelScroll();
    var start = currentY();
    var max = Math.max(0, root.scrollHeight - window.innerHeight);
    target = Math.max(0, Math.min(target, max));
    var dist = target - start;
    if (Math.abs(dist) < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      jump(target);
      if (done) done();
      return;
    }
    var dur = Math.min(1100, Math.max(450, Math.abs(dist) * 0.3));
    var t0 = null;
    root.style.scrollBehavior = 'auto';
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      jump(start + dist * ease(p));
      if (p < 1) { rafId = requestAnimationFrame(step); return; }
      rafId = null;
      jump(target);
      root.style.scrollBehavior = '';
      if (done) done();
    }
    rafId = requestAnimationFrame(step);
  }
  ['wheel', 'touchmove'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (rafId !== null) cancelScroll(); }, { passive: true });
  });
  function setHash(hash) {
    try { history.replaceState(null, '', hash || (location.pathname + location.search)); } catch (e) {}
  }
  window.RUII9326.scrollToY = scrollToY;
  window.RUII9326.currentY = currentY;
  window.RUII9326.setHash = setHash;

  // mọi liên kết neo trong trang (thanh điều hướng, mục lục...) đều cuộn mượt, chừa chỗ cho điều hướng
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id || id === 'main') return;
    var el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    var offset = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    scrollToY(el.getBoundingClientRect().top + currentY() - offset, function () { setHash('#' + id); });
  });

  // ===== ĐÁNH DẤU MỤC ĐANG ĐỌC =====
  (function () {
    var nav = document.querySelector('.mast-nav');
    if (!nav) return;
    var links = Array.from(nav.querySelectorAll('a[href^="#"]'));
    var active = null;
    var ticking = false;

    function updateActive() {
      ticking = false;
      var line = window.innerHeight * 0.38;
      var current = null;
      links.forEach(function (link) {
        var section = document.getElementById(link.hash.slice(1));
        if (section && section.getBoundingClientRect().top <= line) current = link;
      });
      if (window.innerHeight + currentY() >= root.scrollHeight - 4) current = links[links.length - 1];
      if (active === current) return;
      active = current;
      links.forEach(function (link) {
        link.classList.toggle('is-active', link === active);
        if (link === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateActive); }
    }, { passive: true });
    window.addEventListener('resize', updateActive);
    window.addEventListener('load', updateActive);
    updateActive();
  })();

  // ===== TRÌNH PHÁT NHẠC NỀN & DANH SÁCH NHẠC GÓC PHẢI DƯỚI =====
  (function () {
    var dock = document.getElementById('musicDock');
    var fab = document.getElementById('musicFab');
    var popover = document.getElementById('musicPopover');
    var playBtn = document.getElementById('musicPlayBtn');
    var playIcon = document.getElementById('musicPlayIcon');
    var playText = document.getElementById('musicPlayText');
    var repeatBtn = document.getElementById('musicRepeatBtn');
    var badgeText = document.getElementById('musicBadgeText');
    var listEl = document.getElementById('musicList');
    var trackBtns = listEl ? [].slice.call(listEl.querySelectorAll('.music-track')) : [];
    var progressTrack = document.getElementById('musicProgressTrack');
    var progressFill = document.getElementById('musicProgressFill');
    var timeNow = document.getElementById('musicTimeNow');
    var timeTotal = document.getElementById('musicTimeTotal');
    var volSlider = document.getElementById('musicVolumeSlider');
    var volPct = document.getElementById('musicVolumePct');
    if (!dock || !fab || !popover || !musicGroup.tracks.length) return;

    var KEY_ENABLED = 'ruii9326-music';
    var KEY_REPEAT = 'ruii9326-music-repeat';
    var KEY_VOL = 'ruii9326-music-vol';
    var KEY_TRACK = 'ruii9326-music-track-' + musicGroupKey;
    var KEY_POS = 'ruii9326-music-pos';

    var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10-6.5-10-6.5Z"/></svg>';
    var ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';

    var audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.hidden = true;
    audio.setAttribute('playsinline', '');
    dock.appendChild(audio);

    var enabled = true;
    var repeatOne = false;
    var targetVol = 0.3;
    var currentIdx = 0;
    var awaitingGesture = false;
    var loadError = false;
    var fadeRaf = null;
    var fadeDest = 0;
    var fadeDoneCb = null;
    var opSeq = 0;
    var gestureBound = false;

    try {
      var savedEnabled = localStorage.getItem(KEY_ENABLED);
      enabled = savedEnabled !== 'off';
      repeatOne = localStorage.getItem(KEY_REPEAT) === 'one';
      var savedVol = parseFloat(localStorage.getItem(KEY_VOL));
      if (!isNaN(savedVol) && savedVol >= 0 && savedVol <= 1) targetVol = savedVol;
      var savedId = localStorage.getItem(KEY_TRACK);
      if (savedId) {
        for (var i = 0; i < musicGroup.tracks.length; i++) {
          if (musicGroup.tracks[i].id === savedId) { currentIdx = i; break; }
        }
      }
    } catch (e) {}

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    function formatTime(sec) {
      if (!isFinite(sec) || sec < 0) return '0:00';
      var s = Math.floor(sec);
      var m = Math.floor(s / 60);
      var r = s % 60;
      return m + ':' + (r < 10 ? '0' : '') + r;
    }
    function langNow() { return root.lang === 'en' ? 'en' : 'vi'; }
    function prefersStill() {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function cancelFade() {
      if (fadeRaf !== null) { cancelAnimationFrame(fadeRaf); fadeRaf = null; }
      fadeDoneCb = null;
    }
    function finishFadeNow() {
      if (fadeRaf === null) return;
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
      var cb = fadeDoneCb;
      fadeDoneCb = null;
      try { audio.volume = fadeDest; } catch (e) {}
      if (cb) cb();
    }
    function fadeTo(toVol, ms, done) {
      cancelFade();
      var dest = clamp(toVol, 0, 1);
      fadeDest = dest;
      fadeDoneCb = done || null;
      // Khi tab đang ẩn (document.hidden), requestAnimationFrame bị trình duyệt tạm dừng
      // nên phải đặt âm lượng ngay lập tức để nhạc không bị kẹt ở mức 0 lúc chuyển bài.
      if (document.hidden || prefersStill() || ms <= 0) {
        try { audio.volume = dest; } catch (e) {}
        fadeDoneCb = null;
        if (done) done();
        return;
      }
      var from = typeof audio.volume === 'number' ? audio.volume : dest;
      var t0 = null;
      function step(ts) {
        if (document.hidden) { finishFadeNow(); return; }
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / ms);
        try { audio.volume = clamp(from + (dest - from) * p, 0, 1); } catch (e) {}
        if (p < 1) { fadeRaf = requestAnimationFrame(step); return; }
        fadeRaf = null;
        var cb = fadeDoneCb;
        fadeDoneCb = null;
        if (cb) cb();
      }
      fadeRaf = requestAnimationFrame(step);
    }

    function syncLoop() {
      audio.loop = !!(repeatOne || musicGroup.tracks.length === 1);
    }

    function resolveAssetUrl(rel) {
      try { return new URL(audioBase + rel, window.location.href).href; } catch (e) { return audioBase + rel; }
    }

    function syncMediaSession(playing) {
      if (!('mediaSession' in navigator)) return;
      var track = musicGroup.tracks[currentIdx];
      try {
        if (typeof window.MediaMetadata === 'function') {
          var albumTitle = musicGroupKey === 'nine-continents'
            ? 'The World of Nine Continents'
            : (musicGroupKey === 'stories' ? 'ruii9326 - Truyện ngắn' : 'ruii9326');
          navigator.mediaSession.metadata = new window.MediaMetadata({
            title: track.title,
            artist: track.author || 'ruii9326',
            album: albumTitle,
            artwork: [
              { src: resolveAssetUrl('apple-touch-icon.png'), sizes: '180x180', type: 'image/png' },
              { src: resolveAssetUrl('og-image.png'), sizes: '1200x630', type: 'image/png' }
            ]
          });
        }
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      } catch (e) {}
      syncMediaPosition();
    }

    function syncMediaPosition() {
      if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') return;
      if (!isFinite(audio.duration) || audio.duration <= 0) return;
      try {
        navigator.mediaSession.setPositionState({
          duration: audio.duration,
          playbackRate: audio.playbackRate || 1,
          position: clamp(isFinite(audio.currentTime) ? audio.currentTime : 0, 0, audio.duration)
        });
      } catch (e) {}
    }

    function closeMusic() {
      dock.classList.remove('open');
      fab.setAttribute('aria-expanded', 'false');
    }
    function openMusic() {
      if (typeof closeSettingsMenu === 'function') closeSettingsMenu();
      if (window.RUII9326 && typeof window.RUII9326.closeTocDrawer === 'function') window.RUII9326.closeTocDrawer();
      dock.classList.add('open');
      fab.setAttribute('aria-expanded', 'true');
    }
    closeMusicMenu = closeMusic;

    function syncUI() {
      var lang = langNow();
      var errored = loadError || !!audio.error;
      var activeAttempt = enabled && !errored && !audio.paused && !audio.ended;
      var playing = activeAttempt && audio.readyState >= 2;
      var loading = activeAttempt && !playing;
      dock.classList.toggle('is-playing', playing);
      fab.classList.toggle('is-playing', playing);
      fab.classList.toggle('is-armed', enabled && awaitingGesture && !playing);

      if (playIcon) playIcon.innerHTML = activeAttempt ? ICON_PAUSE : ICON_PLAY;
      if (playText) {
        if (activeAttempt) playText.textContent = lang === 'en' ? 'Pause' : 'Tạm dừng';
        else playText.textContent = lang === 'en' ? 'Play' : 'Phát';
      }
      if (playBtn) {
        playBtn.classList.toggle('is-active', activeAttempt);
        playBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      }
      if (repeatBtn) {
        repeatBtn.classList.toggle('is-active', repeatOne);
        repeatBtn.setAttribute('aria-pressed', repeatOne ? 'true' : 'false');
      }
      if (badgeText) {
        if (errored) badgeText.textContent = lang === 'en' ? 'Error' : 'Lỗi tải';
        else if (playing) badgeText.textContent = lang === 'en' ? 'Playing' : 'Đang phát';
        else if (loading) badgeText.textContent = lang === 'en' ? 'Loading' : 'Đang tải';
        else if (enabled && awaitingGesture) badgeText.textContent = lang === 'en' ? 'Tap' : 'Chạm';
        else badgeText.textContent = lang === 'en' ? 'Paused' : 'Tạm dừng';
      }

      trackBtns.forEach(function (btn, idx) {
        var sel = idx === currentIdx;
        btn.classList.toggle('is-selected', sel);
        btn.classList.toggle('is-playing', sel && playing);
        btn.setAttribute('aria-selected', sel ? 'true' : 'false');
      });

      if (volSlider) {
        var pct = Math.round(targetVol * 100);
        volSlider.value = String(pct);
        if (volPct) volPct.textContent = pct + '%';
      }

      syncLoop();
      syncMediaSession(playing);
    }

    function updateProgress() {
      var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      var cur = isFinite(audio.currentTime) ? audio.currentTime : 0;
      var pct = dur > 0 ? clamp((cur / dur) * 100, 0, 100) : 0;
      if (progressFill) progressFill.style.width = pct + '%';
      if (progressTrack) progressTrack.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (timeNow) timeNow.textContent = formatTime(cur);
      if (timeTotal) timeTotal.textContent = dur > 0 ? formatTime(dur) : musicGroup.tracks[currentIdx].duration;
    }

    function detachGestureResume() {
      if (!gestureBound) return;
      gestureBound = false;
      document.removeEventListener('click', onFirstGesture, true);
      document.removeEventListener('keydown', onFirstGesture, true);
    }
    function onFirstGesture(e) {
      if (!enabled || !awaitingGesture) { detachGestureResume(); return; }
      if (e.target && e.target.closest && e.target.closest('#musicPopover')) return;
      detachGestureResume();
      startPlayback();
    }
    function armGestureResume() {
      awaitingGesture = true;
      if (gestureBound) return;
      gestureBound = true;
      document.addEventListener('click', onFirstGesture, true);
      document.addEventListener('keydown', onFirstGesture, true);
    }

    function startPlayback() {
      var mySeq = ++opSeq;
      cancelFade();
      if (loadError || audio.error) {
        loadError = false;
        try { audio.load(); } catch (e) {}
      }
      try { audio.volume = document.hidden ? targetVol : 0; } catch (e) {}
      var p;
      try { p = audio.play(); } catch (e) { p = null; }
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (mySeq !== opSeq || !enabled) return;
          loadError = false;
          awaitingGesture = false;
          detachGestureResume();
          fadeTo(targetVol, 350);
          syncUI();
        }, function (err) {
          if (mySeq !== opSeq || !enabled) return;
          if (err && err.name === 'NotAllowedError') {
            armGestureResume();
          } else if (!err || err.name !== 'AbortError') {
            loadError = true;
          }
          syncUI();
        });
      } else {
        awaitingGesture = false;
        fadeTo(targetVol, 350);
        syncUI();
      }
    }

    function stopPlayback() {
      var mySeq = ++opSeq;
      loadError = false;
      awaitingGesture = false;
      detachGestureResume();
      if (audio.paused) { syncUI(); return; }
      fadeTo(0, 200, function () {
        if (mySeq !== opSeq || enabled) return;
        audio.pause();
        syncUI();
      });
      syncUI();
    }

    function loadTrack(idx, autoPlay, resumeTime) {
      currentIdx = ((idx % musicGroup.tracks.length) + musicGroup.tracks.length) % musicGroup.tracks.length;
      var track = musicGroup.tracks[currentIdx];
      try { localStorage.setItem(KEY_TRACK, track.id); } catch (e) {}
      var targetSrc = audioBase + track.file;
      loadError = false;
      if (audio.getAttribute('data-track-id') !== track.id || audio.error) {
        audio.setAttribute('data-track-id', track.id);
        audio.src = targetSrc;
        if (progressFill) progressFill.style.width = '0%';
        if (timeNow) timeNow.textContent = '0:00';
        if (timeTotal) timeTotal.textContent = track.duration;
      }
      if (typeof resumeTime === 'number' && resumeTime > 0) {
        var applySeek = function () {
          try {
            var maxT = isFinite(audio.duration) && audio.duration > 1 ? audio.duration - 0.5 : resumeTime;
            audio.currentTime = clamp(resumeTime, 0, maxT);
            updateProgress();
          } catch (e) {}
        };
        if (audio.readyState >= 1) applySeek();
        else audio.addEventListener('loadedmetadata', applySeek, { once: true });
      }
      if (autoPlay) startPlayback();
      syncUI();
    }

    function setMusicEnabled(on, save) {
      enabled = !!on;
      if (save) {
        try { localStorage.setItem(KEY_ENABLED, enabled ? 'on' : 'off'); } catch (e) {}
      }
      if (enabled) startPlayback();
      else stopPlayback();
      syncUI();
    }

    // Kiểm tra khôi phục vị trí phát trong cùng khu vực (ví dụ chuyển giữa các truyện ngắn)
    var savedPosTime = 0;
    try {
      var rawPos = sessionStorage.getItem(KEY_POS);
      if (rawPos) {
        var parsed = JSON.parse(rawPos);
        if (parsed && parsed.group === musicGroupKey && parsed.id === musicGroup.tracks[currentIdx].id &&
            typeof parsed.time === 'number' && parsed.ts && (Date.now() - parsed.ts) < 1800000) {
          savedPosTime = parsed.time;
        }
      }
    } catch (e) {}

    loadTrack(currentIdx, enabled, savedPosTime);

    audio.addEventListener('loadedmetadata', function () { updateProgress(); syncMediaPosition(); });
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('play', syncUI);
    audio.addEventListener('playing', function () { loadError = false; syncUI(); });
    audio.addEventListener('canplay', function () { loadError = false; syncUI(); });
    audio.addEventListener('waiting', syncUI);
    audio.addEventListener('pause', syncUI);
    audio.addEventListener('error', function () {
      loadError = true;
      awaitingGesture = false;
      detachGestureResume();
      syncUI();
    });
    audio.addEventListener('ended', function () {
      if (!enabled) { syncUI(); return; }
      if (repeatOne || musicGroup.tracks.length === 1) {
        audio.currentTime = 0;
        startPlayback();
      } else {
        loadTrack(currentIdx + 1, true, 0);
      }
    });

    if ('mediaSession' in navigator && typeof navigator.mediaSession.setActionHandler === 'function') {
      var bindMediaAction = function (action, handler) {
        try { navigator.mediaSession.setActionHandler(action, handler); } catch (e) {}
      };
      bindMediaAction('play', function () { setMusicEnabled(true, true); });
      bindMediaAction('pause', function () { setMusicEnabled(false, true); });
      bindMediaAction('stop', function () { setMusicEnabled(false, true); });
      bindMediaAction('previoustrack', function () {
        enabled = true;
        try { localStorage.setItem(KEY_ENABLED, 'on'); } catch (e) {}
        if (musicGroup.tracks.length > 1) loadTrack(currentIdx - 1, true, 0);
        else { audio.currentTime = 0; startPlayback(); }
      });
      bindMediaAction('nexttrack', function () {
        enabled = true;
        try { localStorage.setItem(KEY_ENABLED, 'on'); } catch (e) {}
        if (musicGroup.tracks.length > 1) loadTrack(currentIdx + 1, true, 0);
        else { audio.currentTime = 0; startPlayback(); }
      });
      bindMediaAction('seekto', function (details) {
        if (!details || typeof details.seekTime !== 'number') return;
        var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        if (!dur) return;
        audio.currentTime = clamp(details.seekTime, 0, dur);
        updateProgress();
        syncMediaPosition();
      });
    }

    function savePosition() {
      try {
        var track = musicGroup.tracks[currentIdx];
        sessionStorage.setItem(KEY_POS, JSON.stringify({
          group: musicGroupKey,
          id: track.id,
          time: isFinite(audio.currentTime) ? audio.currentTime : 0,
          ts: Date.now()
        }));
      } catch (e) {}
    }
    window.addEventListener('pagehide', savePosition);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        finishFadeNow();
        savePosition();
      } else {
        syncUI();
      }
    });

    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      if (dock.classList.contains('open')) closeMusic(); else openMusic();
    });

    document.addEventListener('click', function (e) {
      if (!dock.classList.contains('open')) return;
      if (!fab.contains(e.target) && !popover.contains(e.target)) closeMusic();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && dock.classList.contains('open')) {
        closeMusic();
        fab.focus();
      }
    });

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (enabled && awaitingGesture && audio.paused) {
          startPlayback();
        } else {
          setMusicEnabled(!enabled, true);
        }
      });
    }

    if (repeatBtn) {
      repeatBtn.addEventListener('click', function () {
        repeatOne = !repeatOne;
        try { localStorage.setItem(KEY_REPEAT, repeatOne ? 'one' : 'list'); } catch (e) {}
        syncUI();
      });
    }

    trackBtns.forEach(function (btn, idx) {
      btn.addEventListener('click', function () {
        var same = idx === currentIdx;
        enabled = true;
        try { localStorage.setItem(KEY_ENABLED, 'on'); } catch (e) {}
        if (same) {
          if (audio.paused || audio.ended || awaitingGesture) startPlayback();
        } else {
          loadTrack(idx, true, 0);
        }
        syncUI();
      });
    });

    if (volSlider) {
      volSlider.addEventListener('input', function () {
        targetVol = clamp((parseFloat(volSlider.value) || 0) / 100, 0, 1);
        cancelFade();
        try { audio.volume = targetVol; } catch (e) {}
        try { localStorage.setItem(KEY_VOL, String(targetVol)); } catch (e) {}
        if (volPct) volPct.textContent = Math.round(targetVol * 100) + '%';
      });
    }

    if (progressTrack) {
      var dragging = false;
      function seekAt(clientX) {
        var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        if (!dur) return;
        var r = progressTrack.getBoundingClientRect();
        var ratio = r.width > 0 ? clamp((clientX - r.left) / r.width, 0, 1) : 0;
        audio.currentTime = ratio * dur;
        updateProgress();
        syncMediaPosition();
      }
      progressTrack.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        dragging = true;
        try { progressTrack.setPointerCapture(e.pointerId); } catch (err) {}
        seekAt(e.clientX);
      });
      progressTrack.addEventListener('pointermove', function (e) {
        if (dragging) seekAt(e.clientX);
      });
      progressTrack.addEventListener('pointerup', function () { dragging = false; });
      progressTrack.addEventListener('pointercancel', function () { dragging = false; });
      progressTrack.addEventListener('keydown', function (e) {
        var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        if (!dur) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); audio.currentTime = clamp(audio.currentTime + 5, 0, dur); updateProgress(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); audio.currentTime = clamp(audio.currentTime - 5, 0, dur); updateProgress(); }
      });
    }

    langListeners.push(syncUI);
    syncUI();
  })();

  // ===== NGĂN KÉO MỤC LỤC DÙNG CHUNG (THE WORLD OF NINE CONTINENTS & TRUYỆN NGẮN) =====
  (function () {
    var drawer = document.getElementById('tocDrawer');
    var backdrop = document.getElementById('drawerBackdrop');
    var closeBtn = document.getElementById('tocCloseBtn');
    var triggers = Array.prototype.slice.call(document.querySelectorAll('#tocToggleBtn, [data-toc-open]'));
    if (!drawer || !backdrop) return;

    var closeTimer = null;
    var lastTrigger = null;
    var isOpen = false;
    var tocLinks = Array.prototype.slice.call(drawer.querySelectorAll('.drawer-chapter-btn[href^="#"]'));

    function syncTriggerStates(expanded) {
      triggers.forEach(function (btn) {
        btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      });
    }

    function openDrawer(triggerEl) {
      if (typeof closeSettingsMenu === 'function') closeSettingsMenu();
      if (typeof closeMusicMenu === 'function') closeMusicMenu();
      lastTrigger = triggerEl || document.activeElement;
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      backdrop.hidden = false;
      drawer.setAttribute('aria-hidden', 'false');
      isOpen = true;
      syncTriggerStates(true);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          backdrop.classList.add('is-open');
          drawer.classList.add('is-open');
        });
      });
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer(restoreFocus) {
      if (!isOpen) return;
      isOpen = false;
      backdrop.classList.remove('is-open');
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      syncTriggerStates(false);
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        if (!isOpen) backdrop.hidden = true;
      }, 280);
      if (restoreFocus && lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    window.RUII9326.closeTocDrawer = function () { closeDrawer(false); };

    triggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isOpen) closeDrawer(true);
        else openDrawer(btn);
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function () { closeDrawer(true); });
    }
    backdrop.addEventListener('click', function () { closeDrawer(false); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        closeDrawer(true);
      }
    });

    drawer.addEventListener('click', function (e) {
      var anchor = e.target.closest && e.target.closest('a.drawer-chapter-btn, a.lore-tag');
      if (anchor) closeDrawer(false);
    });

    if (tocLinks.length) {
      var activeLink = null;
      var spyTick = false;

      function updateTocActive() {
        spyTick = false;
        var line = window.innerHeight * 0.36;
        var current = tocLinks[0];
        tocLinks.forEach(function (link) {
          var id = (link.getAttribute('href') || '').slice(1);
          var sec = id ? document.getElementById(id) : null;
          if (sec && sec.getBoundingClientRect().top <= line) current = link;
        });
        if (window.innerHeight + (window.pageYOffset || root.scrollTop || 0) >= root.scrollHeight - 4) {
          current = tocLinks[tocLinks.length - 1];
        }
        if (activeLink === current) return;
        activeLink = current;
        tocLinks.forEach(function (link) {
          var matched = link === activeLink;
          link.classList.toggle('is-active', matched);
          if (matched) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      }

      window.addEventListener('scroll', function () {
        if (!spyTick) { spyTick = true; requestAnimationFrame(updateTocActive); }
      }, { passive: true });
      window.addEventListener('resize', updateTocActive);
      window.addEventListener('load', updateTocActive);
      updateTocActive();
    }
  })();
})();
