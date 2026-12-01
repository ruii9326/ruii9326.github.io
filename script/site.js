/* ============================================================
   ruii9326 — shared site script · Liquid Glass
   Dùng bởi: index.html (Trang Chủ) và theworldofninecontinents/

   Mỗi trang đặt window.RUII9326_PAGE = { titleVi, titleEn, descVi, descEn }
   trong <script> inline TRƯỚC khi nạp file này.

   Không có phần nào ở đây đi theo vị trí con trỏ: không vệt sáng, không điểm sáng trong thẻ.
   ============================================================ */

(function () {
  var page = window.RUII9326_PAGE || {};
  var root = document.documentElement;
  root.classList.add('js');

  var langListeners = [];
  var glassEngine = null; // bộ khúc xạ (đặt ở cuối file); công tắc Liquid / Cổ điển gọi refresh() của nó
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

  // Dựng nút Danh sách nhạc ở góc phải dưới trước khi bộ dịch ngôn ngữ và bộ khúc xạ kính chạy
  (function mountMusicDock() {
    if (document.getElementById('musicDock') || !document.body) return;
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
      '</button>';
    document.body.appendChild(dock);
  })();

  // công tắc ngôn ngữ / giao diện: thanh trượt co giãn như giọt kính khi chạy
  function stretch(sw) {
    if (!sw) return;
    sw.classList.remove('sliding');
    void sw.offsetWidth;
    sw.classList.add('sliding');
    setTimeout(function () { sw.classList.remove('sliding'); }, 700);
  }

  // ===== LANGUAGE SWITCHER =====
  (function () {
    var switcher = document.getElementById('languageSwitcher');
    if (!switcher) return;
    var buttons = switcher.querySelectorAll('.lang-btn');
    var translatable = document.querySelectorAll('[data-i18n]');
    var ariaEls = document.querySelectorAll('[data-aria-vi]');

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

    // Used when the user actively switches language: brief fade so the
    // swap doesn't feel abrupt.
    window.setLanguage = function (lang, save) {
      document.body.classList.add('language-changing');
      setTimeout(function () {
        applyLanguage(lang, save);
        document.body.classList.remove('language-changing');
      }, 90);
    };

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var lang = button.getAttribute('data-lang');
        if (document.documentElement.lang !== lang) { stretch(switcher); window.setLanguage(lang, true); }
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

    window.setTheme = function (theme, save) {
      document.documentElement.setAttribute('data-theme', theme);

      buttons.forEach(function (button) {
        var active = button.getAttribute('data-theme-choice') === theme;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      switcher.classList.toggle('dark', theme === 'dark');

      if (save) {
        try { localStorage.setItem('ruii9326-theme', theme); } catch (e) {}
      }
    };

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var theme = button.getAttribute('data-theme-choice');
        if (document.documentElement.getAttribute('data-theme') !== theme) {
          stretch(switcher);
          window.setTheme(theme, true);
        }
      });
    });

    // Sync the pill to whatever theme the early-init inline script already
    // applied (it runs before this file loads, to avoid a light-mode flash).
    var current = document.documentElement.getAttribute('data-theme') || 'light';
    window.setTheme(current, false);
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
    // qua link), HOẶC nơi quay về chính là Trang Chủ — xử lý giống hệt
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
    if (Math.abs(dist) < 2) { if (done) done(); return; }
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

  // mọi liên kết neo trong trang (thanh điều hướng, mục lục...) đều cuộn mượt, chừa chỗ cho thanh kính
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    var offset = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    scrollToY(el.getBoundingClientRect().top + currentY() - offset, function () { setHash('#' + id); });
  });

  // ===== KÍNH LỎNG: NHẤN LÀ ÉP, THẢ LÀ NẢY =====
  // Chỉ phần tử trong cùng được ép (không dùng :active vì :active lan lên cả các phần tử cha).
  // Hiệu ứng nằm trọn trong CSS (.is-pressed); JS chỉ bật/tắt lớp này khi nhấn / thả / hủy.
  var LIQUID = [
    '.now-card', 'a.split-row__link', '.split-row--solo', '.haunt',
    '.menu-toggle', '.back-link-icon', '.to-top', '.toc-link', '.emblem', '.mast-line a',
    '.stories-head', '.story-item', '.music-fab', '.music-track', '.music-ctrl-btn'
  ].join(',');

  var pressedEl = null;
  function release() {
    if (pressedEl) { pressedEl.classList.remove('is-pressed'); pressedEl = null; }
  }
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var el = e.target.closest && e.target.closest(LIQUID);
    release();
    if (!el || el.classList.contains('story-part') || el.classList.contains('stories-panel') || (el.classList.contains('now-card') && el.closest('.card-grid'))) return;
    pressedEl = el;
    el.classList.add('is-pressed');
  }, { passive: true });
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);
  document.addEventListener('contextmenu', release);

  // thẻ tác phẩm là liên kết thật: chờ một nhịp ngắn để thấy kính nảy lại rồi mới chuyển trang
  document.querySelectorAll('a.split-row__link').forEach(function (card) {
    card.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var href = card.getAttribute('href');
      if (!href) return;
      e.preventDefault();
      card.classList.add('is-launch');
      setTimeout(function () { window.location.href = href; }, 260);
    });
  });
  // quay lại bằng nút Back của trình duyệt (bfcache): bỏ trạng thái đang chuyển trang
  window.addEventListener('pageshow', function () {
    document.querySelectorAll('.is-launch').forEach(function (el) { el.classList.remove('is-launch'); });
    release();
  });

  // ===== THANH ĐIỀU HƯỚNG: "THẤU KÍNH" TRƯỢT GIỮA CÁC MỤC + THEO DÕI MỤC ĐANG ĐỌC =====
  (function () {
    var nav = document.querySelector('.mast-nav');
    if (!nav) return;
    var links = [].slice.call(nav.querySelectorAll('a[href^="#"]'));
    if (!links.length) return;

    var lens = document.createElement('span');
    lens.className = 'mast-lens';
    lens.setAttribute('aria-hidden', 'true');
    nav.insertBefore(lens, nav.firstChild);

    var active = null, hovered = null;

    function place(el) {
      if (!el) { lens.classList.remove('on'); return; }
      var n = nav.getBoundingClientRect(), r = el.getBoundingClientRect();
      var first = !lens.classList.contains('on');
      if (first) lens.classList.add('snap');           // lần đầu hiện: đặt thẳng vào chỗ, không trượt từ góc
      lens.style.setProperty('--lx', (r.left - n.left) + 'px');
      lens.style.setProperty('--lw', r.width + 'px');
      if (first) { void lens.offsetWidth; lens.classList.remove('snap'); lens.classList.add('on'); }
    }
    function rest() { place(hovered || active); }

    links.forEach(function (l) {
      l.addEventListener('pointerenter', function () { hovered = l; place(l); });
      l.addEventListener('focus', function () { hovered = l; place(l); });
      l.addEventListener('blur', function () { hovered = null; rest(); });
    });
    nav.addEventListener('pointerleave', function () { hovered = null; rest(); });
    nav.addEventListener('pointerdown', function () { lens.classList.add('pressed'); }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      window.addEventListener(ev, function () { lens.classList.remove('pressed'); }, true);
    });

    var ticking = false;
    function updateActive() {
      ticking = false;
      var line = window.innerHeight * 0.38, cur = null;
      links.forEach(function (l) {
        var t = document.getElementById(l.getAttribute('href').slice(1));
        if (t && t.getBoundingClientRect().top <= line) cur = l;
      });
      if (window.innerHeight + currentY() >= root.scrollHeight - 4) cur = links[links.length - 1];
      if (cur !== active) {
        active = cur;
        links.forEach(function (l) {
          l.classList.toggle('is-active', l === cur);
          if (l === cur) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current');
        });
        if (!hovered) place(active);
      }
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateActive); }
    }, { passive: true });
    window.addEventListener('resize', function () { rest(); updateActive(); });
    langListeners.push(function () { requestAnimationFrame(function () { requestAnimationFrame(rest); }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { rest(); });
    window.addEventListener('load', function () { rest(); updateActive(); });
    updateActive();
  })();

  // ===== KHÚC XẠ Ở MÉP KÍNH (chỉ Chrome / Edge / Opera / Brave / Samsung / ColorOS) =====
  // Bộ lọc SVG feDisplacementMap bẻ cong phần nền nhìn xuyên qua mép kính như một thấu kính lồi.
  // Bản đồ độ dịch được vẽ bằng canvas (độ phân giải thấp, mịn như nhau) theo kích thước từng phần tử;
  // các phần tử cùng kích thước dùng chung một bộ lọc. Chỉ phần tử gần màn hình mới bật khúc xạ.
  // Safari / Firefox không hỗ trợ url() trong backdrop-filter nên giữ nguyên bản kính CSS.
  // Chế độ "Cổ điển" (html[data-glass-mode="classic"]) tắt hẳn khúc xạ và trả về kính CSS.
  (function () {
    if (!root.classList.contains('lg-can')) return;

    var SEL = '.mast-pill, .back-link-icon, .settings-popover, .now-card, .split-row, .emblem, .to-top, .toc-card, .about__text, .about__quote, .glass-focus, .music-fab, .music-popover';
    var BIG = '.mast-pill, .emblem, .settings-popover, .to-top, .back-link-icon, .music-fab, .music-popover';   // nhóm này dùng --glass-blur, còn lại --glass-blur-sm
    var DISP = '.mast-pill, .settings-popover, .music-popover';
    var FOCUS = '.glass-focus';                           // khối nội dung quan trọng: khúc xạ sâu hơn, mép vát dày hơn, tán sắc nhẹ
    var DISP_AMOUNT = 0.1;                                // tán sắc cho nút/thanh nổi nhỏ
    var FOCUS_DISP = 0.06;                                // tán sắc tinh tế cho khối nội dung quan trọng
    var REFRACT = 40;                                     // độ khúc xạ tiêu chuẩn (px)
    var FOCUS_REFRACT = 56;                               // độ khúc xạ nổi bật cho khối quan trọng (px)
    var MAX_AREA = 3000000;                               // hỗ trợ cả các khối chương truyện dài
    var MAP_PX = 300000;                                  // ngân sách điểm ảnh tối đa của bản đồ dịch
    var AA_BLUR = 0.5;                                    // khử răng cưa cho nền sau khi bẻ cong (px CSS)
    var MAP_BLUR = 0.5;                                   // làm mịn bản đồ (px CSS): xóa bậc thang 8-bit
    function dprNow() { return Math.min(window.devicePixelRatio || 1, 3); }

    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
    var defs = document.createElementNS(NS, 'defs');
    svg.appendChild(defs);
    document.body.appendChild(svg);

    var cache = {}, count = 0, uid = 0;
    var active = new Set();                               // phần tử đang gần màn hình
    function isOn() { return root.getAttribute('data-glass-mode') !== 'classic'; }

    function makeMap(w, h, r, bezel) {
      var k = Math.min(dprNow(), Math.sqrt(MAP_PX / (w * h)));   // theo devicePixelRatio, không còn bị ép ~28k điểm ảnh
      var cw = Math.max(2, Math.round(w * k)), ch = Math.max(2, Math.round(h * k));
      var c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      var ctx = c.getContext('2d');
      var img = ctx.createImageData(cw, ch), d = img.data;
      var hx = w / 2, hy = h / 2, rr = Math.min(r, hx, hy);
      for (var y = 0; y < ch; y++) {
        for (var x = 0; x < cw; x++) {
          var px = (x + 0.5) / k - hx, py = (y + 0.5) / k - hy;
          var qx = Math.abs(px) - (hx - rr), qy = Math.abs(py) - (hy - rr);
          var ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.sqrt(ox * ox + oy * oy);
          var depth = -(len + Math.min(Math.max(qx, qy), 0) - rr);      // khoảng cách vào trong từ mép
          var nx = 0, ny = 0, m = 0;                                    // pháp tuyến hướng ra ngoài
          if (len > 0) { nx = ox / len * Math.sign(px); ny = oy / len * Math.sign(py); }
          else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
          if (depth < bezel) m = Math.pow(1 - Math.max(depth, 0) / bezel, 1.5);
          var i = (y * cw + x) * 4;
          d[i] = 128 - nx * m * 127; d[i + 1] = 128 - ny * m * 127; d[i + 2] = 128; d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return c.toDataURL();
    }

    function dm(s, id) {
      return '<feDisplacementMap in="SourceGraphic" in2="mapS" scale="' + s + '" xChannelSelector="R" yChannelSelector="G" result="' + id + '"/>';
    }
    function only(inp, vals, id) {
      return '<feColorMatrix in="' + inp + '" type="matrix" values="' + vals + '" result="' + id + '"/>';
    }

    // phần tử cùng kích thước / thông số dùng chung một bộ lọc
    function filterFor(w, h, r, bezel, S, disp) {
      var key = [w, h, Math.round(r), Math.round(bezel), Math.round(S), Math.round(disp * 1000), dprNow()].join('|');
      if (cache[key]) return cache[key].id;
      if (count > 60) prune();
      var id = 'lg-' + (++uid), f = document.createElementNS(NS, 'filter');
      f.setAttribute('id', id);
      f.setAttribute('filterUnits', 'userSpaceOnUse');
      f.setAttribute('color-interpolation-filters', 'sRGB');
      f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', w); f.setAttribute('height', h);
      f.innerHTML =
        '<feImage href="' + makeMap(w, h, r, bezel) + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none" result="map"/>' +
        (MAP_BLUR > 0 ? '<feGaussianBlur in="map" stdDeviation="' + MAP_BLUR + '" result="mapS"/>'
                      : '<feOffset in="map" dx="0" dy="0" result="mapS"/>') +
        (disp > 0
          ? dm(S * (1 + disp), 'r0') + dm(S, 'g0') + dm(S * (1 - disp), 'b0') +
            only('r0', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 'r') +
            only('g0', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 'g') +
            only('b0', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 'b') +
            '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>'
          : dm(S, 'out')) +
        (AA_BLUR > 0 ? '<feGaussianBlur stdDeviation="' + AA_BLUR + '" edgeMode="duplicate"/>' : '');   // khử răng cưa sau khi dịch
      defs.appendChild(f);
      cache[key] = { id: id, node: f }; count++;
      return id;
    }
    function prune() {                                   // bỏ bộ lọc không còn phần tử nào dùng
      var used = {};
      active.forEach(function (el) { if (el.__lgId) used[el.__lgId.split('|')[0]] = 1; });
      Object.keys(cache).forEach(function (k) {
        if (!used[cache[k].id]) { cache[k].node.remove(); delete cache[k]; count--; }
      });
    }

    function apply(el) {
      if (!isOn()) return;
      var w = el.offsetWidth, h = el.offsetHeight;       // không bị ảnh hưởng bởi animation scale
      if (w < 8 || h < 8 || w * h > MAX_AREA) return;
      var isFocus = el.matches(FOCUS);
      var rs = getComputedStyle(el).borderTopLeftRadius;
      var r = /%/.test(rs) ? parseFloat(rs) / 100 * Math.min(w, h) : (parseFloat(rs) || h / 2);
      var bezel = Math.max(3, Math.min(Math.min(w, h) * (isFocus ? 0.22 : 0.18), isFocus ? 24 : 18));
      var baseS = isFocus ? FOCUS_REFRACT : REFRACT;
      var S = Math.min(parseFloat(el.getAttribute('data-refraction')) || baseS, Math.min(w, h) * 0.9);
      var dispAttr = el.getAttribute('data-dispersion');
      var disp = dispAttr !== null ? parseFloat(dispAttr) : (el.matches(DISP) ? DISP_AMOUNT : (isFocus ? FOCUS_DISP : 0));
      if (isNaN(disp)) disp = 0;
      var id = filterFor(w, h, r, bezel, S, disp);
      var tag = id + (isFocus ? '|f' : '');
      if (el.__lgId === tag) return;
      el.__lgId = tag;
      var v = 'url(#' + id + ') blur(' + (el.matches(BIG) ? 'var(--glass-blur)' : 'var(--glass-blur-sm)') + ') saturate(var(--glass-sat))' + (isFocus ? ' brightness(var(--focus-bright, 1.03))' : '');
      el.style.setProperty('backdrop-filter', v);
      el.style.setProperty('-webkit-backdrop-filter', v);
    }
    function release(el) {                               // trả về kính CSS gốc
      el.__lgId = null;
      el.style.removeProperty('backdrop-filter');
      el.style.removeProperty('-webkit-backdrop-filter');
    }

    var timer = null, timers = new WeakMap();
    function later() { clearTimeout(timer); timer = setTimeout(function () { active.forEach(apply); }, 120); }
    var ro = window.ResizeObserver ? new ResizeObserver(function (es) {
      es.forEach(function (e) {
        var el = e.target;
        if (!el.__lgId) { apply(el); return; }          // lần đầu: áp dụng ngay
        clearTimeout(timers.get(el));                   // đổi kích thước: gom lại, tránh tính liên tục
        timers.set(el, setTimeout(function () { apply(el); }, 120));
      });
    }) : null;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var el = e.target;
        if (e.isIntersecting) { if (!active.has(el)) { active.add(el); if (!el.__lgId) try { apply(el); } catch (err) {} if (ro) ro.observe(el); } }
        else if (active.has(el)) { active.delete(el); if (ro) ro.unobserve(el); release(el); }
      });
    }, { rootMargin: '400px' });

    function near(el) { var r = el.getBoundingClientRect(); return r.bottom > -400 && r.top < window.innerHeight + 400; }
    document.querySelectorAll(SEL).forEach(function (el) {
      if (near(el)) { active.add(el); if (ro) ro.observe(el); try { apply(el); } catch (e) {} }  // phần tử đang thấy: bật ngay, không nháy
      io.observe(el);
    });
    window.addEventListener('resize', later);
    langListeners.push(later);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
    window.addEventListener('load', later);

    glassEngine = {
      refresh: function () {
        var on = isOn();
        root.classList.toggle('refract', on);
        active.forEach(function (el) { if (on) apply(el); else release(el); });
      }
    };
    if (isOn()) root.classList.add('refract');
  })();

  // ===== GLASS SWITCHER (Liquid / Cổ điển) =====
  // Cùng cơ chế với công tắc Sáng/Tối: lớp .classic dời thanh trượt, .sliding chạy hiệu ứng co giãn.
  // Chuyển chế độ: trạng thái mới loang ra như giọt nước từ chính nút vừa bấm (View Transitions, nếu có).
  (function () {
    var switcher = document.getElementById('glassSwitcher');
    if (!switcher) return;
    if (!root.classList.contains('lg-can')) {
      root.setAttribute('data-glass-mode', 'classic');
      return;
    }
    var buttons = switcher.querySelectorAll('.glass-btn');

    function setGlass(mode, save) {
      root.setAttribute('data-glass-mode', mode);
      buttons.forEach(function (button) {
        var active = button.getAttribute('data-glass-choice') === mode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      switcher.classList.toggle('classic', mode === 'classic');
      if (glassEngine) glassEngine.refresh();
      if (save) { try { localStorage.setItem('ruii9326-glass', mode); } catch (e) {} }
    }

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var mode = button.getAttribute('data-glass-choice');
        if (root.getAttribute('data-glass-mode') === mode) return;
        stretch(switcher);
        var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!document.startViewTransition || still) { setGlass(mode, true); return; }
        var r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        var rad = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        root.classList.add('lg-vt');
        var vt = document.startViewTransition(function () { setGlass(mode, true); });
        vt.ready.then(function () {
          root.animate(
            { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] },
            { duration: 750, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' }
          );
        }).catch(function () {});
        vt.finished.then(function () { root.classList.remove('lg-vt'); }, function () { root.classList.remove('lg-vt'); });
      });
    });

    setGlass(root.getAttribute('data-glass-mode') === 'liquid' ? 'liquid' : 'classic', false);
  })();

  // ===== NÚT VỀ MỤC LỤC (#toTop -> #toc) =====
  (function () {
    var toTop = document.getElementById('toTop');
    var tocEl = document.getElementById('toc');
    if (!toTop || !tocEl) return;
    var dock = toTop.closest && toTop.closest('.mast-dock');
    var ticking = false;
    function update() {
      ticking = false;
      var show = tocEl.getBoundingClientRect().bottom < 0;
      toTop.classList.toggle('show', show);
      if (dock) dock.classList.toggle('has-top', show);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
    toTop.addEventListener('click', function () {
      var offset = parseFloat(getComputedStyle(tocEl).scrollMarginTop) || 0;
      var y = tocEl.getBoundingClientRect().top + currentY() - offset;
      scrollToY(y, function () { setHash('#toc'); });
    });
  })();

  // ===== ĐÓNG / MỞ MỤC TRUYỆN NGẮN TRÊN TRANG CHỦ =====
  (function () {
    var btn = document.getElementById('storyToggle');
    var drawer = document.getElementById('storyDrawer');
    if (!btn || !drawer) return;

    function sync(open) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      if ('inert' in drawer) drawer.inert = !open;
    }

    sync(false);
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      sync(open);
      if (open && glassEngine) {
        setTimeout(function () { glassEngine.refresh(); }, 480);
      }
    });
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
      dock.classList.add('open');
      fab.setAttribute('aria-expanded', 'true');
      if (glassEngine) requestAnimationFrame(function () { glassEngine.refresh(); });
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
})();
