/* Nút quay lại thông minh.
 * Hiện đúng tên trang mà người đọc vừa đến từ đó (trang chủ, Chín Đại Lục, Lyra, truyện ngắn...).
 * Script nhớ "chuỗi trang đã đi qua" trong tab (sessionStorage). Quay lại một trang đã có trong chuỗi
 * thì cắt bỏ các trang phía sau, nên không bao giờ bị lặp A <-> B.
 * Nếu không biết trang trước (mở thẳng link, trình duyệt ẩn referrer) thì quay về trang cha mặc định
 * khai báo trong thuộc tính data-default của nút #mastBack.
 * Trang chủ cũng nạp script này (không có nút) để chuỗi luôn được đặt lại về trang chủ.
 */
(function () {
  var btn = document.getElementById('mastBack');
  if (!document.currentScript) return;

  var root = document.documentElement;
  var base;
  try { base = new URL('../', document.currentScript.src); } catch (e) { return; }

  var PAGES = {
    home: {
      path: '',
      vi: 'Trang chủ', en: 'Home',
      fullVi: 'Trang chủ ruii9326', fullEn: 'ruii9326 home'
    },
    world: {
      path: 'theworldofninecontinents/',
      vi: 'Chín Đại Lục', en: 'Nine Continents',
      fullVi: 'Hồ sơ Chín Đại Lục', fullEn: 'Nine Continents lore'
    },
    lyra: {
      path: 'theworldofninecontinents/stories/lyra/',
      vi: 'Lyra', en: 'Lyra',
      fullVi: 'Hành Trình Của Lyra', fullEn: 'The Journey of Lyra'
    },
    silicon: {
      path: 'truyen-ngan/ky-nguyen-silicon/',
      vi: 'Kỷ Nguyên Silicon', en: 'The Silicon Age',
      fullVi: 'Kỷ Nguyên Silicon', fullEn: 'The Silicon Age'
    },
    islands: {
      path: 'truyen-ngan/nhung-hon-dao-bang-muc-in/',
      vi: 'Hòn đảo mực in', en: 'Islands of Ink',
      fullVi: 'Những hòn đảo bằng mực in', fullEn: 'Islands Made of Ink'
    },
    death: {
      path: 'truyen-ngan/tat-ca-chung-ta-deu-dang-tien-ve-phia-cai-chet-tat-yeu/',
      vi: 'Cái chết tất yếu', en: 'Inevitable Death',
      fullVi: 'Tất cả chúng ta đều đang tiến về phía cái chết tất yếu',
      fullEn: 'We Are All Moving Toward Inevitable Death'
    },
    lighthouse: {
      path: 'truyen-ngan/ngon-hai-dang-cuoi-cung/',
      vi: 'Ngọn hải đăng', en: 'The Lighthouse',
      fullVi: 'Ngọn hải đăng cuối cùng', fullEn: 'The Last Lighthouse'
    }
  };

  function keyFor(loc) {
    var rel = loc.pathname;
    if (rel.indexOf(base.pathname) !== 0) return null;
    rel = rel.slice(base.pathname.length).replace(/index\.html$/, '');
    if (rel && rel.charAt(rel.length - 1) !== '/') rel += '/';
    for (var k in PAGES) {
      if (PAGES[k].path === rel) return k;
    }
    return null;
  }

  var TRAIL = 'ruii9326-trail';
  function readTrail() {
    try {
      var t = JSON.parse(sessionStorage.getItem(TRAIL) || '[]');
      return Array.isArray(t) ? t.filter(function (k) { return PAGES[k]; }) : [];
    } catch (e) { return []; }
  }
  function saveTrail(t) { try { sessionStorage.setItem(TRAIL, JSON.stringify(t)); } catch (e) {} }

  var current = keyFor(location);
  if (!current) return;

  var ref = null;
  try {
    if (document.referrer) {
      var r = new URL(document.referrer);
      if (r.origin === location.origin) ref = keyFor(r);
    }
  } catch (e) {}

  var trail = readTrail();
  var at = trail.indexOf(current);

  if (at >= 0) {
    // Đã từng ghé trang này trong chuỗi: quay về đúng vị trí đó, bỏ các trang phía sau.
    trail = trail.slice(0, at + 1);
  } else if (ref && ref !== current) {
    if (trail.length && trail[trail.length - 1] === ref) trail.push(current);
    else trail = [ref, current];
  } else {
    trail = [current];
  }
  saveTrail(trail);

  if (!btn) return;

  var from = trail.length > 1 ? trail[trail.length - 2] : btn.getAttribute('data-default');
  if (!PAGES[from] || from === current) from = 'home';

  function render() {
    var lang = root.lang === 'en' ? 'en' : 'vi';
    var p = PAGES[from];
    var full = lang === 'en' ? p.fullEn : p.fullVi;
    var aria = (lang === 'en' ? 'Back to ' : 'Quay lại ') + full;

    btn.href = new URL(p.path, base).href;
    btn.setAttribute('aria-label', aria);
    btn.setAttribute('data-aria-vi', 'Quay lại ' + p.fullVi);
    btn.setAttribute('data-aria-en', 'Back to ' + p.fullEn);
    btn.title = full;

    var label = btn.querySelector('[data-back-label]');
    if (label) {
      label.setAttribute('data-vi', p.vi);
      label.setAttribute('data-en', p.en);
      label.textContent = lang === 'en' ? p.en : p.vi;
    }
  }

  render();

  if (window.MutationObserver) {
    new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }
})();
