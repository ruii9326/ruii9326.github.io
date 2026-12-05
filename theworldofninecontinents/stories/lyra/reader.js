(function () {
  'use strict';

  var cfg = window.STORY_CONFIG || {
    storyId: 'lyra',
    mdUrl: './lyra.md',
    homeUrl: '../../index.html',
    defaultTitle: 'Hành Trình Của Lyra: Dấu Chân Nơi Thời Gian Dừng Lại'
  };

  var STORAGE_KEY_PROGRESS = 'twonc-reader-progress-' + cfg.storyId;
  var STORAGE_KEY_THEME = 'twonc-reader-theme';
  var STORAGE_KEY_FONT = 'twonc-reader-font-size';
  var MIN_FONT = 15;
  var MAX_FONT = 24;

  var root = document.documentElement;
  var progressBar = document.getElementById('readingProgressBar');
  var topbarBadge = document.getElementById('topbarChapterBadge');
  var tocToggleBtn = document.getElementById('tocToggleBtn');
  var tocCloseBtn = document.getElementById('tocCloseBtn');
  var tocDrawer = document.getElementById('tocDrawer');
  var drawerBackdrop = document.getElementById('drawerBackdrop');
  var drawerChapterList = document.getElementById('drawerChapterList');
  var drawerCountLabel = document.getElementById('drawerCountLabel');
  var drawerTitleEl = document.getElementById('drawerTitle');

  var displayMenuWrap = document.getElementById('displayMenuWrap');
  var displayToggleBtn = document.getElementById('displayToggleBtn');
  var displayPopover = document.getElementById('displayPopover');
  var fontDecBtn = document.getElementById('fontDecBtn');
  var fontIncBtn = document.getElementById('fontIncBtn');
  var fontSizeVal = document.getElementById('fontSizeVal');
  var themeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-theme-opt]'));

  var preludeCard = document.getElementById('preludeCard');
  var preludeToggleBtn = document.getElementById('preludeToggleBtn');
  var preludeToggleText = document.getElementById('preludeToggleText');
  var storyBookTitle = document.getElementById('storyBookTitle');

  var readerStatus = document.getElementById('readerStatus');
  var statusTitle = document.getElementById('statusTitle');
  var statusDesc = document.getElementById('statusDesc');
  var retryBtn = document.getElementById('retryBtn');

  var chapterShell = document.getElementById('chapterShell');
  var chapterKicker = document.getElementById('chapterKicker');
  var chapterHeading = document.getElementById('chapterHeading');
  var chapterContent = document.getElementById('chapterContent');
  var prevButtons = Array.prototype.slice.call(document.querySelectorAll('[data-action="prev"]'));
  var nextButtons = Array.prototype.slice.call(document.querySelectorAll('[data-action="next"]'));

  var state = {
    bookTitle: cfg.defaultTitle,
    chapters: [],
    currentIdx: 0,
    fontSize: 18,
    theme: 'light',
    preludeExpandedByUser: null
  };

  /* ================= BỘ PHÂN TÍCH MARKDOWN NHẸ ================= */
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInline(rawText) {
    var safe = escapeHtml(rawText);
    // Bold + Italic ***text***
    safe = safe.replace(/\*\*\*([^*]+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    // Bold **text**
    safe = safe.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
    // Italic *text*
    safe = safe.replace(/(^|[^\*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
    return safe;
  }

  function parseMarkdownStory(mdText) {
    var normalized = mdText.replace(/\r\n?/g, '\n');
    var lines = normalized.split('\n');
    var bookTitle = cfg.defaultTitle;
    var chapters = [];
    var currentChapter = null;

    lines.forEach(function (rawLine) {
      var trimmed = rawLine.trim();

      if (!currentChapter && /^#\s+/.test(trimmed) && !/^##/.test(trimmed)) {
        bookTitle = trimmed.replace(/^#\s+/, '').trim();
        return;
      }

      if (/^##\s+/.test(trimmed)) {
        var headingText = trimmed.replace(/^##\s+/, '').trim();
        var match = headingText.match(/^(Chương\s+\d+)\s*:\s*(.+)$/i);
        currentChapter = {
          index: chapters.length,
          rawHeading: headingText,
          label: match ? match[1] : 'Chương ' + (chapters.length + 1),
          title: match ? match[2].trim() : headingText,
          blocks: []
        };
        chapters.push(currentChapter);
        return;
      }

      if (!currentChapter) return;

      if (trimmed === '') {
        return;
      }

      if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
        currentChapter.blocks.push({ type: 'hr' });
        return;
      }

      if (/^>\s?/.test(trimmed)) {
        var quoteText = trimmed.replace(/^>\s?/, '');
        var prevBlock = currentChapter.blocks[currentChapter.blocks.length - 1];
        if (prevBlock && prevBlock.type === 'quote') {
          prevBlock.lines.push(quoteText);
        } else {
          currentChapter.blocks.push({ type: 'quote', lines: [quoteText] });
        }
        return;
      }

      if (/^###\s+/.test(trimmed)) {
        currentChapter.blocks.push({
          type: 'subheading',
          text: trimmed.replace(/^###\s+/, '').trim()
        });
        return;
      }

      currentChapter.blocks.push({ type: 'paragraph', text: trimmed });
    });

    return {
      bookTitle: bookTitle,
      chapters: chapters
    };
  }

  function toRoman(num) {
    var romans = [
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
    ];
    var res = '';
    for (var i = 0; i < romans.length; i++) {
      while (num >= romans[i][0]) {
        res += romans[i][1];
        num -= romans[i][0];
      }
    }
    return res;
  }

  function estimateMinutes(blocks) {
    var words = 0;
    blocks.forEach(function (b) {
      if (b.text) words += b.text.trim().split(/\s+/).length;
      else if (b.lines) words += b.lines.join(' ').trim().split(/\s+/).length;
    });
    return Math.max(1, Math.round(words / 220));
  }

  function renderBlocksToHtml(blocks) {
    var dropcapApplied = false;
    return blocks
      .map(function (block) {
        if (block.type === 'hr') {
          return '<hr>';
        }
        if (block.type === 'subheading') {
          return '<h3>' + formatInline(block.text) + '</h3>';
        }
        if (block.type === 'quote') {
          var inner = block.lines.map(formatInline).join('<br>');
          return '<blockquote><p>' + inner + '</p></blockquote>';
        }
        if (/^\*HẾT\*$/i.test(block.text)) {
          return '<p class="story-the-end">- Hết -</p>';
        }
        var cls = '';
        if (!dropcapApplied) {
          dropcapApplied = true;
          if (/^[A-Za-zÀ-ỹĐđ]/.test(block.text)) {
            cls = ' class="has-dropcap"';
          }
        }
        return '<p' + cls + '>' + formatInline(block.text) + '</p>';
      })
      .join('\n');
  }

  /* ================= LƯU TRỮ LOCALSTORAGE ================= */
  function readProgress() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY_PROGRESS);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function saveProgress(scrollRatio) {
    try {
      var ratio = typeof scrollRatio === 'number' ? scrollRatio : computeScrollProgress();
      localStorage.setItem(
        STORAGE_KEY_PROGRESS,
        JSON.stringify({
          chapter: state.currentIdx + 1,
          scrollRatio: Math.max(0, Math.min(1, ratio)),
          updatedAt: Date.now()
        })
      );
    } catch (e) {}
  }

  /* ================= CHẾ ĐỘ NỀN & CỠ CHỮ ================= */
  function applyTheme(theme, save) {
    if (theme !== 'light' && theme !== 'sepia' && theme !== 'dark') theme = 'light';
    state.theme = theme;
    root.setAttribute('data-reader-theme', theme);
    themeButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-theme-opt') === theme;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (save) {
      try { localStorage.setItem(STORAGE_KEY_THEME, theme); } catch (e) {}
    }
  }

  function applyFontSize(size, save) {
    var clamped = Math.max(MIN_FONT, Math.min(MAX_FONT, size));
    state.fontSize = clamped;
    root.style.setProperty('--reader-font-size', clamped + 'px');
    if (fontSizeVal) fontSizeVal.textContent = clamped + 'px';
    if (fontDecBtn) fontDecBtn.disabled = clamped <= MIN_FONT;
    if (fontIncBtn) fontIncBtn.disabled = clamped >= MAX_FONT;
    if (save) {
      try { localStorage.setItem(STORAGE_KEY_FONT, String(clamped)); } catch (e) {}
    }
    updateProgressBar();
  }

  function initDisplayPrefs() {
    var savedTheme = root.getAttribute('data-reader-theme') || 'light';
    applyTheme(savedTheme, false);

    var rawSize = parseInt(getComputedStyle(root).getPropertyValue('--reader-font-size'), 10);
    if (isNaN(rawSize)) rawSize = 18;
    applyFontSize(rawSize, false);
  }

  /* ================= THANH TIẾN ĐỘ ĐỌC ================= */
  function computeScrollProgress() {
    if (chapterShell.hidden) return 0;
    var rect = chapterShell.getBoundingClientRect();
    var docTop = window.pageYOffset || root.scrollTop || 0;
    var start = rect.top + docTop - 70;
    var total = Math.max(1, chapterShell.offsetHeight - window.innerHeight * 0.72);
    var ratio = (docTop - start) / total;
    return Math.max(0, Math.min(1, ratio));
  }

  function updateProgressBar() {
    var pct = Math.round(computeScrollProgress() * 1000) / 10;
    if (progressBar) progressBar.style.width = pct + '%';
  }

  /* ================= KHUNG BỐI CẢNH MỞ ĐẦU ================= */
  function setPreludeExpanded(expanded) {
    if (!preludeCard || !preludeToggleBtn || !preludeToggleText) return;
    preludeCard.classList.toggle('is-collapsed', !expanded);
    preludeToggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    preludeToggleText.textContent = expanded ? 'Thu gọn phần mở đầu' : 'Xem bối cảnh Lore';
  }

  /* ================= HỘP TÙY CHỈNH HIỂN THỊ ================= */
  function closeDisplayPopover() {
    if (!displayPopover || !displayToggleBtn || displayPopover.hidden) return;
    displayPopover.hidden = true;
    displayToggleBtn.setAttribute('aria-expanded', 'false');
  }

  function toggleDisplayPopover() {
    if (!displayPopover || !displayToggleBtn) return;
    var nextOpen = displayPopover.hidden;
    displayPopover.hidden = !nextOpen;
    displayToggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  }

  /* ================= NGĂN KÉO MỤC LỤC ================= */
  function isDrawerOpen() {
    return tocDrawer.classList.contains('is-open');
  }

  function openDrawer() {
    drawerBackdrop.hidden = false;
    requestAnimationFrame(function () {
      drawerBackdrop.classList.add('is-open');
      tocDrawer.classList.add('is-open');
    });
    tocDrawer.setAttribute('aria-hidden', 'false');
    tocToggleBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';

    var activeItem = drawerChapterList.querySelector('.drawer-chapter-btn.is-active');
    if (activeItem && typeof activeItem.scrollIntoView === 'function') {
      setTimeout(function () {
        activeItem.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 160);
    }
    if (tocCloseBtn) tocCloseBtn.focus();
  }

  function closeDrawer() {
    if (!isDrawerOpen()) return;
    drawerBackdrop.classList.remove('is-open');
    tocDrawer.classList.remove('is-open');
    tocDrawer.setAttribute('aria-hidden', 'true');
    tocToggleBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    setTimeout(function () {
      if (!isDrawerOpen()) drawerBackdrop.hidden = true;
    }, 250);
    tocToggleBtn.focus();
  }

  function buildDrawerList() {
    drawerChapterList.innerHTML = '';
    var frag = document.createDocumentFragment();

    state.chapters.forEach(function (ch, idx) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drawer-chapter-btn';
      btn.setAttribute('data-chapter-idx', String(idx));

      var numSpan = document.createElement('span');
      numSpan.className = 'drawer-chapter-btn__num';
      numSpan.textContent = String(idx + 1) + '.';

      var nameSpan = document.createElement('span');
      nameSpan.className = 'drawer-chapter-btn__name';
      nameSpan.textContent = ch.title;

      btn.appendChild(numSpan);
      btn.appendChild(nameSpan);
      btn.addEventListener('click', function () {
        goToChapter(idx, { scrollToTop: true });
        closeDrawer();
      });

      li.appendChild(btn);
      frag.appendChild(li);
    });

    drawerChapterList.appendChild(frag);
    if (drawerCountLabel) {
      drawerCountLabel.textContent = 'Danh sách chương (' + state.chapters.length + ' chương)';
    }
  }

  function syncDrawerActive() {
    var items = drawerChapterList.querySelectorAll('.drawer-chapter-btn');
    items.forEach(function (btn, idx) {
      var active = idx === state.currentIdx;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  /* ================= HIỂN THỊ CHƯƠNG ================= */
  function goToChapter(idx, opts) {
    opts = opts || {};
    if (!state.chapters.length) return;
    var safeIdx = Math.max(0, Math.min(state.chapters.length - 1, idx));
    state.currentIdx = safeIdx;

    var ch = state.chapters[safeIdx];
    var total = state.chapters.length;
    var readMins = estimateMinutes(ch.blocks);

    chapterKicker.textContent = 'Chương ' + toRoman(safeIdx + 1) + ' · ' + (safeIdx + 1) + ' / ' + total + ' · ~' + readMins + ' phút đọc';
    chapterHeading.textContent = ch.title;
    chapterContent.innerHTML = renderBlocksToHtml(ch.blocks);
    topbarBadge.textContent = (safeIdx + 1) + '/' + total;

    chapterShell.classList.remove('is-turning');
    void chapterShell.offsetWidth;
    chapterShell.classList.add('is-turning');

    prevButtons.forEach(function (btn) {
      btn.disabled = safeIdx === 0;
    });
    nextButtons.forEach(function (btn) {
      btn.disabled = safeIdx >= total - 1;
    });

    if (state.preludeExpandedByUser === null) {
      setPreludeExpanded(safeIdx === 0);
    }

    document.title = ch.label + ': ' + ch.title + ' - ' + cfg.defaultTitle;
    syncDrawerActive();

    try {
      history.replaceState(null, '', '#chuong-' + (safeIdx + 1));
    } catch (e) {}

    chapterShell.hidden = false;
    readerStatus.hidden = true;

    if (typeof opts.restoreRatio === 'number' && opts.restoreRatio > 0.02) {
      requestAnimationFrame(function () {
        var rect = chapterShell.getBoundingClientRect();
        var docTop = window.pageYOffset || root.scrollTop || 0;
        var start = rect.top + docTop - 70;
        var scrollable = Math.max(0, chapterShell.offsetHeight - window.innerHeight * 0.72);
        var targetTop = Math.max(0, start + scrollable * opts.restoreRatio);
        try { window.scrollTo({ top: targetTop, behavior: 'instant' }); } catch (e) { window.scrollTo(0, targetTop); }
        updateProgressBar();
      });
    } else if (opts.scrollToTop) {
      var topY = safeIdx === 0 && !preludeCard.classList.contains('is-collapsed')
        ? 0
        : Math.max(0, chapterShell.offsetTop - 68);
      window.scrollTo({ top: topY, behavior: 'smooth' });
      saveProgress(0);
    } else {
      updateProgressBar();
    }

    if (!opts.skipSave) {
      saveProgress(typeof opts.restoreRatio === 'number' ? opts.restoreRatio : 0);
    }
  }

  function resolveInitialPosition(totalChapters) {
    var hashMatch = (window.location.hash || '').match(/^#chuong-(\d+)$/i);
    if (hashMatch) {
      var fromHash = parseInt(hashMatch[1], 10) - 1;
      if (!isNaN(fromHash) && fromHash >= 0 && fromHash < totalChapters) {
        return { idx: fromHash, restoreRatio: 0 };
      }
    }

    var saved = readProgress();
    if (saved && typeof saved.chapter === 'number') {
      var fromStorage = saved.chapter - 1;
      if (fromStorage >= 0 && fromStorage < totalChapters) {
        return {
          idx: fromStorage,
          restoreRatio: typeof saved.scrollRatio === 'number' ? saved.scrollRatio : 0
        };
      }
    }

    return { idx: 0, restoreRatio: 0 };
  }

  /* ================= TẢI MARKDOWN ================= */
  function showLoadError(message) {
    readerStatus.hidden = false;
    chapterShell.hidden = true;
    statusTitle.textContent = 'Không thể tải nội dung truyện';
    statusDesc.textContent = message;
    retryBtn.hidden = false;
  }

  function applyLoadedMarkdown(text) {
    var parsed = parseMarkdownStory(text);
    if (!parsed.chapters.length) {
      throw new Error('Không tìm thấy tiêu đề chương (## Chương ...) trong tệp Markdown.');
    }

    state.bookTitle = parsed.bookTitle;
    state.chapters = parsed.chapters;

    if (storyBookTitle && parsed.bookTitle) {
      storyBookTitle.textContent = formatBookTitle(parsed.bookTitle);
    }
    if (drawerTitleEl && parsed.bookTitle) {
      drawerTitleEl.textContent = formatBookTitle(parsed.bookTitle).split(':')[0];
    }

    buildDrawerList();

    var initPos = resolveInitialPosition(parsed.chapters.length);
    goToChapter(initPos.idx, {
      restoreRatio: initPos.restoreRatio,
      skipSave: false
    });
  }

  function loadOfflineFallback() {
    return new Promise(function (resolve, reject) {
      if (typeof window.__LYRA_MD__ === 'string' && window.__LYRA_MD__.length) {
        resolve(window.__LYRA_MD__);
        return;
      }
      var s = document.createElement('script');
      s.src = './lyra-offline.js';
      s.async = true;
      s.onload = function () {
        if (typeof window.__LYRA_MD__ === 'string' && window.__LYRA_MD__.length) {
          resolve(window.__LYRA_MD__);
        } else {
          reject(new Error('Bản dự phòng cục bộ không hợp lệ.'));
        }
      };
      s.onerror = function () {
        reject(new Error('Không thể tải tệp dự phòng cục bộ.'));
      };
      document.head.appendChild(s);
    });
  }

  function loadStory() {
    readerStatus.hidden = false;
    chapterShell.hidden = true;
    statusTitle.textContent = 'Đang mở bản thảo…';
    statusDesc.innerHTML = 'Đang tải nội dung 18 chương từ <code>' + escapeHtml(cfg.mdUrl) + '</code>.';
    retryBtn.hidden = true;

    fetch(cfg.mdUrl)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(applyLoadedMarkdown)
      .catch(function (err) {
        if (window.location.protocol === 'file:') {
          return loadOfflineFallback()
            .then(applyLoadedMarkdown)
            .catch(function () {
              showLoadError('Trình duyệt chặn tải file cục bộ qua giao thức file://. Hãy mở trang qua GitHub Pages hoặc một máy chủ HTTP cục bộ.');
            });
        }
        var msg = 'Đã xảy ra lỗi khi đọc tệp Markdown (' + (err && err.message ? err.message : 'không xác định') + ').';
        showLoadError(msg);
      });
  }

  function formatBookTitle(raw) {
    // Nếu tiêu đề markdown viết IN HOA toàn bộ thì giữ nguyên tiêu đề hiển thị trang nhã từ HTML
    if (raw === raw.toUpperCase() && raw !== raw.toLowerCase()) {
      return cfg.defaultTitle;
    }
    return raw;
  }

  /* ================= GẮN SỰ KIỆN ================= */
  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(btn.getAttribute('data-theme-opt'), true);
    });
  });

  if (fontDecBtn) {
    fontDecBtn.addEventListener('click', function () {
      applyFontSize(state.fontSize - 1, true);
    });
  }

  if (fontIncBtn) {
    fontIncBtn.addEventListener('click', function () {
      applyFontSize(state.fontSize + 1, true);
    });
  }

  if (tocToggleBtn) {
    tocToggleBtn.addEventListener('click', function () {
      closeDisplayPopover();
      if (isDrawerOpen()) closeDrawer();
      else openDrawer();
    });
  }

  if (displayToggleBtn) {
    displayToggleBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleDisplayPopover();
    });
  }

  document.addEventListener('click', function (e) {
    if (displayMenuWrap && !displayMenuWrap.contains(e.target)) {
      closeDisplayPopover();
    }
  });

  if (tocCloseBtn) tocCloseBtn.addEventListener('click', closeDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (isDrawerOpen()) closeDrawer();
      else closeDisplayPopover();
    }
  });

  if (preludeToggleBtn) {
    preludeToggleBtn.addEventListener('click', function () {
      var nextExpanded = preludeCard.classList.contains('is-collapsed');
      state.preludeExpandedByUser = nextExpanded;
      setPreludeExpanded(nextExpanded);
    });
  }

  prevButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (state.currentIdx > 0) {
        goToChapter(state.currentIdx - 1, { scrollToTop: true });
      }
    });
  });

  nextButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (state.currentIdx < state.chapters.length - 1) {
        goToChapter(state.currentIdx + 1, { scrollToTop: true });
      }
    });
  });

  if (retryBtn) {
    retryBtn.addEventListener('click', loadStory);
  }

  var scrollTick = false;
  var saveTimer = null;
  window.addEventListener(
    'scroll',
    function () {
      if (!scrollTick) {
        scrollTick = true;
        requestAnimationFrame(function () {
          scrollTick = false;
          updateProgressBar();
        });
      }
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        if (state.chapters.length) saveProgress();
      }, 220);
    },
    { passive: true }
  );

  window.addEventListener('resize', updateProgressBar);
  window.addEventListener('hashchange', function () {
    var m = (window.location.hash || '').match(/^#chuong-(\d+)$/i);
    if (!m || !state.chapters.length) return;
    var targetIdx = parseInt(m[1], 10) - 1;
    if (targetIdx >= 0 && targetIdx < state.chapters.length && targetIdx !== state.currentIdx) {
      goToChapter(targetIdx, { scrollToTop: true });
    }
  });

  initDisplayPrefs();
  loadStory();
})();
