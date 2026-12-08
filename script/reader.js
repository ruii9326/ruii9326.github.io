(function () {
  'use strict';

  var cfg = window.STORY_CONFIG || {
    storyId: 'lyra',
    mdUrl: './lyra.md',
    offlineUrl: './lyra-offline.js',
    homeUrl: '../../index.html',
    defaultTitle: 'Hành Trình Của Lyra: Dấu Chân Nơi Thời Gian Dừng Lại'
  };

  var STORAGE_KEY_PROGRESS = 'twonc-reader-progress-' + cfg.storyId;
  var STORAGE_KEY_THEME = 'twonc-reader-theme';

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
    theme: 'light',
    preludeExpandedByUser: null,
    loadError: false
  };

  window.RUII9326 = window.RUII9326 || {};

  function langNow() {
    return root.lang === 'en' ? 'en' : 'vi';
  }

  function unitInfo(lang) {
    var isPart = cfg.unitLabelVi === 'Phần' || cfg.hashPrefix === 'phan';
    if (lang === 'en') {
      return {
        label: cfg.unitLabelEn || (isPart ? 'Part' : 'Chapter'),
        plural: cfg.unitPluralEn || (isPart ? 'parts' : 'chapters'),
        prev: cfg.prevLabelEn || (isPart ? 'Previous part' : 'Previous chapter'),
        next: cfg.nextLabelEn || (isPart ? 'Next part' : 'Next chapter')
      };
    }
    return {
      label: cfg.unitLabelVi || (isPart ? 'Phần' : 'Chương'),
      plural: cfg.unitPluralVi || (isPart ? 'phần' : 'chương'),
      prev: cfg.prevLabelVi || (isPart ? 'Phần trước' : 'Chương trước'),
      next: cfg.nextLabelVi || (isPart ? 'Phần sau' : 'Chương sau')
    };
  }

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
    safe = safe.replace(/\*\*\*([^*]+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    safe = safe.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
    safe = safe.replace(/(^|[^\*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
    return safe;
  }

  function parseMarkdownStory(mdText) {
    var normalized = mdText.replace(/\r\n?/g, '\n');
    var lines = normalized.split('\n');
    var bookTitle = cfg.defaultTitle;
    var chapters = [];
    var currentChapter = null;
    var unitVi = cfg.unitLabelVi || 'Chương';

    function startChapter(label, title) {
      currentChapter = {
        index: chapters.length,
        label: label || (unitVi + ' ' + (chapters.length + 1)),
        title: title || '',
        blocks: []
      };
      chapters.push(currentChapter);
      return currentChapter;
    }

    lines.forEach(function (rawLine) {
      var trimmed = rawLine.trim();

      if (!chapters.length && !currentChapter && /^#\s+/.test(trimmed) && !/^##/.test(trimmed)) {
        bookTitle = trimmed.replace(/^#\s+/, '').trim();
        return;
      }

      if (/^##\s+/.test(trimmed)) {
        var headingText = trimmed.replace(/^##\s+/, '').trim();
        var match = headingText.match(/^(Chương\s+\d+|Phần\s+[IVXLC\d]+)\s*:\s*(.+)$/i);
        startChapter(
          match ? match[1] : (unitVi + ' ' + (chapters.length + 1)),
          match ? match[2].trim() : headingText
        );
        return;
      }

      if (trimmed === '') {
        return;
      }

      if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
        if (cfg.splitOnRule) {
          if (currentChapter && currentChapter.blocks.length) {
            currentChapter = null;
          }
          return;
        }
        if (currentChapter) {
          currentChapter.blocks.push({ type: 'hr' });
        }
        return;
      }

      if (!currentChapter) {
        if (!cfg.splitOnRule) return;
        startChapter(unitVi + ' ' + (chapters.length + 1), '');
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

  function renderBlocksToHtml(blocks, isLastChapter, lang) {
    var dropcapApplied = false;
    var hasEndMark = false;
    var colophon = lang === 'en' ? (cfg.colophonEn || cfg.colophonVi || '') : (cfg.colophonVi || '');
    var endText = lang === 'en' ? '- The End -' : '- Hết -';

    var html = blocks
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
          hasEndMark = true;
          var endBlock = '<p class="story-the-end">' + endText + '</p>';
          if (isLastChapter && colophon) {
            endBlock += '\n<p class="story-colophon">' + colophon + '</p>';
          }
          return endBlock;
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

    if (isLastChapter && !hasEndMark && (cfg.appendEndMark || colophon)) {
      html += '\n<p class="story-the-end">' + endText + '</p>';
      if (colophon) {
        html += '\n<p class="story-colophon">' + colophon + '</p>';
      }
    }
    return html;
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

  function initDisplayPrefs() {
    var savedTheme = root.getAttribute('data-reader-theme') || 'light';
    applyTheme(savedTheme, false);
    if (window.ruii9326Appearance) {
      window.ruii9326Appearance.bindFontControls(function () {
        refreshProgressMetrics();
        updateProgressBar();
      });
    }
  }

  /* ================= THANH TIẾN ĐỘ ĐỌC ================= */
  var chapterStart = 0;
  var chapterScrollable = 1;
  var lastProgressScale = -1;

  function refreshProgressMetrics() {
    if (chapterShell.hidden) {
      chapterStart = 0;
      chapterScrollable = 1;
      return;
    }
    var rect = chapterShell.getBoundingClientRect();
    var docTop = window.pageYOffset || root.scrollTop || 0;
    chapterStart = rect.top + docTop - 70;
    chapterScrollable = Math.max(1, chapterShell.offsetHeight - window.innerHeight * 0.72);
  }

  function computeScrollProgress() {
    if (chapterShell.hidden) return 0;
    var docTop = window.pageYOffset || root.scrollTop || 0;
    var ratio = (docTop - chapterStart) / chapterScrollable;
    return Math.max(0, Math.min(1, ratio));
  }

  function updateProgressBar() {
    var ratio = computeScrollProgress();
    var rounded = Math.round(ratio * 10000) / 10000;
    if (rounded === lastProgressScale) return;
    lastProgressScale = rounded;
    if (progressBar) progressBar.style.transform = 'scaleX(' + rounded + ')';
  }

  /* ================= KHUNG BỐI CẢNH MỞ ĐẦU ================= */
  function setPreludeExpanded(expanded) {
    if (!preludeCard || !preludeToggleBtn || !preludeToggleText) return;
    var lang = langNow();
    preludeCard.classList.toggle('is-collapsed', !expanded);
    preludeToggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    if (lang === 'en') {
      preludeToggleText.textContent = expanded
        ? (cfg.preludeCollapseEn || 'Hide introduction')
        : (cfg.preludeExpandEn || 'Show introduction');
    } else {
      preludeToggleText.textContent = expanded
        ? (cfg.preludeCollapseVi || 'Thu gọn phần mở đầu')
        : (cfg.preludeExpandVi || 'Xem phần mở đầu');
    }
    refreshProgressMetrics();
    updateProgressBar();
  }

  /* ================= HỘP TÙY CHỈNH HIỂN THỊ ================= */
  function closeDisplayPopover() {
    if (!displayPopover || !displayToggleBtn || displayPopover.hidden) return;
    displayPopover.hidden = true;
    displayToggleBtn.setAttribute('aria-expanded', 'false');
  }
  window.RUII9326.closeDisplayPopover = closeDisplayPopover;

  function toggleDisplayPopover() {
    if (!displayPopover || !displayToggleBtn) return;
    var nextOpen = displayPopover.hidden;
    if (nextOpen) {
      if (typeof window.RUII9326.closeMusicMenu === 'function') window.RUII9326.closeMusicMenu();
      closeDrawer();
    }
    displayPopover.hidden = !nextOpen;
    displayToggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  }

  /* ================= NGĂN KÉO MỤC LỤC ================= */
  function isDrawerOpen() {
    return tocDrawer && tocDrawer.getAttribute('aria-hidden') === 'false';
  }

  function openDrawer() {
    if (!tocDrawer || !drawerBackdrop) return;
    closeDisplayPopover();
    if (typeof window.RUII9326.closeMusicMenu === 'function') window.RUII9326.closeMusicMenu();
    drawerBackdrop.hidden = false;
    tocDrawer.setAttribute('aria-hidden', 'false');
    if (tocToggleBtn) tocToggleBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';

    var activeItem = drawerChapterList && drawerChapterList.querySelector('.drawer-chapter-btn.is-active');
    if (activeItem) activeItem.scrollIntoView({ block: 'nearest' });
    if (tocCloseBtn) tocCloseBtn.focus();
  }

  function closeDrawer() {
    if (!isDrawerOpen()) return;
    drawerBackdrop.hidden = true;
    tocDrawer.setAttribute('aria-hidden', 'true');
    if (tocToggleBtn) tocToggleBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (tocToggleBtn) tocToggleBtn.focus();
  }
  window.RUII9326.closeTocDrawer = closeDrawer;

  function drawerItemTitle(ch, idx, lang) {
    if (lang === 'en') {
      if (cfg.tocTitlesEn && cfg.tocTitlesEn[idx]) return cfg.tocTitlesEn[idx];
      if (ch.title) return ch.title;
      return unitInfo('en').label + ' ' + toRoman(idx + 1);
    }
    if (cfg.tocTitlesVi && cfg.tocTitlesVi[idx]) return cfg.tocTitlesVi[idx];
    if (ch.title) return ch.title;
    return unitInfo('vi').label + ' ' + toRoman(idx + 1);
  }

  function updateDrawerLabels(lang) {
    if (!drawerChapterList) return;
    var u = unitInfo(lang);
    var btns = drawerChapterList.querySelectorAll('.drawer-chapter-btn[data-chapter-idx]');
    btns.forEach(function (btn) {
      var idx = parseInt(btn.getAttribute('data-chapter-idx'), 10);
      var ch = state.chapters[idx];
      if (!ch) return;
      var nameEl = btn.querySelector('.drawer-chapter-btn__name');
      if (nameEl) nameEl.textContent = drawerItemTitle(ch, idx, lang);
    });
    if (drawerCountLabel) {
      drawerCountLabel.textContent = lang === 'en'
        ? (state.chapters.length + ' ' + u.plural)
        : ('Danh sách (' + state.chapters.length + ' ' + u.plural + ')');
    }
  }

  function buildDrawerList() {
    if (!drawerChapterList) return;
    drawerChapterList.innerHTML = '';
    var frag = document.createDocumentFragment();
    var lang = langNow();

    state.chapters.forEach(function (ch, idx) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drawer-chapter-btn';
      btn.setAttribute('data-chapter-idx', String(idx));

      var numSpan = document.createElement('span');
      numSpan.className = 'drawer-chapter-btn__num';
      numSpan.textContent = toRoman(idx + 1) + '.';

      var nameSpan = document.createElement('span');
      nameSpan.className = 'drawer-chapter-btn__name';
      nameSpan.textContent = drawerItemTitle(ch, idx, lang);

      btn.appendChild(numSpan);
      btn.appendChild(nameSpan);

      li.appendChild(btn);
      frag.appendChild(li);
    });

    drawerChapterList.appendChild(frag);
    updateDrawerLabels(lang);
  }

  if (drawerChapterList) {
    drawerChapterList.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('.drawer-chapter-btn[data-chapter-idx]');
      if (!btn) return;
      var idx = parseInt(btn.getAttribute('data-chapter-idx'), 10);
      if (isNaN(idx)) return;
      goToChapter(idx, { scrollToTop: true });
      closeDrawer();
    });
  }

  document.addEventListener('click', function (e) {
    var tag = e.target.closest && e.target.closest('.toc-drawer a.lore-tag[href^="#"], .story-prelude a.lore-tag[href^="#"]');
    if (!tag) return;
    var m = (tag.getAttribute('href') || '').match(/^#(?:chuong|phan|part)-(\d+)$/i);
    if (!m || !state.chapters.length) return;
    var targetIdx = parseInt(m[1], 10) - 1;
    if (targetIdx >= 0 && targetIdx < state.chapters.length) {
      e.preventDefault();
      goToChapter(targetIdx, { scrollToTop: true });
      closeDrawer();
    }
  });

  function syncDrawerActive() {
    if (!drawerChapterList) return;
    var items = drawerChapterList.querySelectorAll('.drawer-chapter-btn');
    items.forEach(function (btn, idx) {
      var active = idx === state.currentIdx;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  /* ================= HIỂN THỊ CHƯƠNG / PHẦN ================= */
  function updateNavButtonsText(lang) {
    var u = unitInfo(lang);
    prevButtons.forEach(function (btn) {
      var label = btn.querySelector('span');
      if (label) label.textContent = u.prev;
    });
    nextButtons.forEach(function (btn) {
      var label = btn.querySelector('span');
      if (label) label.textContent = u.next;
    });
  }

  function renderCurrentChapterHeaderAndBody(lang) {
    var safeIdx = state.currentIdx;
    var ch = state.chapters[safeIdx];
    if (!ch) return;
    var total = state.chapters.length;
    var readMins = estimateMinutes(ch.blocks);
    var u = unitInfo(lang);
    var roman = toRoman(safeIdx + 1);

    if (ch.title) {
      chapterKicker.textContent = lang === 'en'
        ? (u.label + ' ' + roman + ' · ' + (safeIdx + 1) + ' / ' + total + ' · ~' + readMins + ' min read')
        : (u.label + ' ' + roman + ' · ' + (safeIdx + 1) + ' / ' + total + ' · ~' + readMins + ' phút đọc');
      chapterHeading.textContent = ch.title;
    } else {
      chapterKicker.textContent = lang === 'en'
        ? ((safeIdx + 1) + ' / ' + total + ' · ~' + readMins + ' min read')
        : ((safeIdx + 1) + ' / ' + total + ' · ~' + readMins + ' phút đọc');
      chapterHeading.textContent = u.label + ' ' + roman;
    }

    chapterContent.innerHTML = renderBlocksToHtml(ch.blocks, safeIdx === total - 1, lang);
    updateNavButtonsText(lang);

    var bookLabel = lang === 'en' ? (cfg.defaultTitleEn || cfg.defaultTitle) : cfg.defaultTitle;
    var partHeading = ch.title ? (u.label + ' ' + roman + ': ' + ch.title) : (u.label + ' ' + roman);
    document.title = partHeading + ' - ' + bookLabel;
  }

  function goToChapter(idx, opts) {
    opts = opts || {};
    if (!state.chapters.length) return;
    var safeIdx = Math.max(0, Math.min(state.chapters.length - 1, idx));
    state.currentIdx = safeIdx;

    var total = state.chapters.length;
    var lang = langNow();

    renderCurrentChapterHeaderAndBody(lang);
    if (topbarBadge) topbarBadge.textContent = (safeIdx + 1) + '/' + total;

    prevButtons.forEach(function (btn) {
      btn.disabled = safeIdx === 0;
    });
    nextButtons.forEach(function (btn) {
      btn.disabled = safeIdx >= total - 1;
    });

    if (state.preludeExpandedByUser === null) {
      setPreludeExpanded(safeIdx === 0);
    }

    syncDrawerActive();

    var hashPrefix = cfg.hashPrefix || 'chuong';
    try {
      history.replaceState(null, '', '#' + hashPrefix + '-' + (safeIdx + 1));
    } catch (e) {}

    chapterShell.hidden = false;
    readerStatus.hidden = true;
    refreshProgressMetrics();

    if (typeof opts.restoreRatio === 'number' && opts.restoreRatio > 0.02) {
      requestAnimationFrame(function () {
        refreshProgressMetrics();
        var targetTop = Math.max(0, chapterStart + chapterScrollable * opts.restoreRatio);
        try { window.scrollTo({ top: targetTop, behavior: 'instant' }); } catch (e) { window.scrollTo(0, targetTop); }
        updateProgressBar();
      });
    } else if (opts.scrollToTop) {
      var topY = safeIdx === 0 && preludeCard && !preludeCard.classList.contains('is-collapsed')
        ? 0
        : Math.max(0, chapterShell.offsetTop - 68);
      window.scrollTo({ top: topY });
      updateProgressBar();
      saveProgress(0);
    } else {
      updateProgressBar();
    }

    if (!opts.skipSave) {
      saveProgress(typeof opts.restoreRatio === 'number' ? opts.restoreRatio : 0);
    }
  }

  function resolveInitialPosition(totalChapters) {
    var hashMatch = (window.location.hash || '').match(/^#(?:chuong|phan|part)-(\d+)$/i);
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
    state.loadError = true;
    readerStatus.hidden = false;
    chapterShell.hidden = true;
    statusTitle.textContent = langNow() === 'en' ? 'Unable to load story' : 'Không thể tải nội dung truyện';
    statusDesc.textContent = message;
    retryBtn.hidden = false;
  }

  function formatBookTitle(raw) {
    if (raw === raw.toUpperCase() && raw !== raw.toLowerCase()) {
      return cfg.defaultTitle;
    }
    return raw;
  }

  function applyLoadedMarkdown(text) {
    state.loadError = false;
    var parsed = parseMarkdownStory(text);
    if (!parsed.chapters.length) {
      throw new Error('Không tìm thấy nội dung trong tệp Markdown.');
    }

    state.bookTitle = parsed.bookTitle;
    state.chapters = parsed.chapters;

    if (storyBookTitle && parsed.bookTitle && !storyBookTitle.hasAttribute('data-i18n')) {
      storyBookTitle.textContent = formatBookTitle(parsed.bookTitle);
    }
    if (drawerTitleEl && parsed.bookTitle && !drawerTitleEl.hasAttribute('data-i18n')) {
      drawerTitleEl.textContent = formatBookTitle(parsed.bookTitle).split(':')[0];
    }

    buildDrawerList();

    var initPos = resolveInitialPosition(parsed.chapters.length);
    goToChapter(initPos.idx, {
      restoreRatio: initPos.restoreRatio,
      skipSave: false
    });
  }

  function readOfflineString() {
    if (typeof window.__STORY_MD__ === 'string' && window.__STORY_MD__.length) return window.__STORY_MD__;
    if (typeof window.__LYRA_MD__ === 'string' && window.__LYRA_MD__.length) return window.__LYRA_MD__;
    return '';
  }

  function loadOfflineFallback() {
    return new Promise(function (resolve, reject) {
      var cached = readOfflineString();
      if (cached) {
        resolve(cached);
        return;
      }
      var s = document.createElement('script');
      s.src = cfg.offlineUrl || './lyra-offline.js?v=20261205-13';
      s.async = true;
      s.onload = function () {
        var loaded = readOfflineString();
        if (loaded) resolve(loaded);
        else reject(new Error('Bản dự phòng cục bộ không hợp lệ.'));
      };
      s.onerror = function () {
        reject(new Error('Không thể tải tệp dự phòng cục bộ.'));
      };
      document.head.appendChild(s);
    });
  }

  function loadStory() {
    state.loadError = false;
    readerStatus.hidden = false;
    chapterShell.hidden = true;
    var lang = langNow();
    var u = unitInfo(lang);
    statusTitle.textContent = lang === 'en' ? 'Opening manuscript…' : 'Đang lật mở bản thảo…';
    statusDesc.innerHTML = lang === 'en'
      ? ('Loading text from <code>' + escapeHtml(cfg.mdUrl) + '</code>.')
      : ('Đang gom góp nội dung từ <code>' + escapeHtml(cfg.mdUrl) + '</code> (' + u.plural + ').');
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
              showLoadError(langNow() === 'en'
                ? 'The browser blocked loading the local Markdown file over file://. Open the page via GitHub Pages or a local HTTP server.'
                : 'Trình duyệt chặn tải file cục bộ qua giao thức file://. Hãy mở trang qua GitHub Pages hoặc một máy chủ HTTP cục bộ.');
            });
        }
        var msg = langNow() === 'en'
          ? ('Error reading Markdown file (' + (err && err.message ? err.message : 'unknown') + ').')
          : ('Đã xảy ra lỗi khi đọc tệp Markdown (' + (err && err.message ? err.message : 'không xác định') + ').');
        showLoadError(msg);
      });
  }

  /* ================= ĐỒNG BỘ CHUYỂN NGỮ ================= */
  window.RUII9326_PAGE = window.RUII9326_PAGE || {};
  var prevOnLangChange = window.RUII9326_PAGE.onLanguageChange;
  window.RUII9326_PAGE.onLanguageChange = function (lang) {
    if (typeof prevOnLangChange === 'function') prevOnLangChange(lang);
    if (!state.chapters.length) return;
    updateDrawerLabels(lang);
    renderCurrentChapterHeaderAndBody(lang);
    var expanded = preludeCard ? !preludeCard.classList.contains('is-collapsed') : true;
    setPreludeExpanded(expanded);
  };

  /* ================= GẮN SỰ KIỆN ================= */
  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(btn.getAttribute('data-theme-opt'), true);
    });
  });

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
  var resizeTick = false;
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
        saveTimer = null;
        if (state.chapters.length) saveProgress();
      }, 220);
    },
    { passive: true }
  );

  window.addEventListener('resize', function () {
    if (resizeTick) return;
    resizeTick = true;
    requestAnimationFrame(function () {
      resizeTick = false;
      refreshProgressMetrics();
      updateProgressBar();
    });
  }, { passive: true });

  function flushProgress() {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
      if (state.chapters.length) saveProgress();
    }
  }
  window.addEventListener('pagehide', flushProgress);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushProgress();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      refreshProgressMetrics();
      updateProgressBar();
    });
  }
  window.addEventListener('hashchange', function () {
    var m = (window.location.hash || '').match(/^#(?:chuong|phan|part)-(\d+)$/i);
    if (!m || !state.chapters.length) return;
    var targetIdx = parseInt(m[1], 10) - 1;
    if (targetIdx >= 0 && targetIdx < state.chapters.length && targetIdx !== state.currentIdx) {
      goToChapter(targetIdx, { scrollToTop: true });
    }
  });

  initDisplayPrefs();
  loadStory();
})();
