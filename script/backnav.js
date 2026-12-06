/* Nút quay lại thông minh.
 * Hiện đúng tên trang mà người đọc vừa đến từ đó (trang chủ, Chín Đại Lục, Lyra, truyện ngắn...).
 * Nếu không biết trang trước (mở thẳng link, trình duyệt ẩn referrer) thì quay về trang cha mặc định
 * khai báo trong thuộc tính data-default của nút #mastBack.
 */
(function () {
  var btn = document.getElementById('mastBack');
  if (!btn || !document.currentScript) return;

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

  function read(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function drop(k) { try { sessionStorage.removeItem(k); } catch (e) {} }

  var current = keyFor(location);
  var STORE = 'ruii9326-from:' + (current || location.pathname);
  var FLAG = 'ruii9326-nav-back';

  // Vừa bấm nút quay lại ở trang trước: không ghi đè nguồn gốc đã lưu, tránh vòng lặp A <-> B.
  var flagTime = parseInt(read(FLAG) || '0', 10);
  var viaBack = flagTime > 0 && Date.now() - flagTime < 8000;
  drop(FLAG);

  var navType = '';
  try {
    var entry = performance.getEntriesByType('navigation')[0];
    navType = entry ? entry.type : '';
  } catch (e) {}

  var from = read(STORE);

  if (!viaBack && navType !== 'reload' && navType !== 'back_forward') {
    var ref = null;
    try {
      if (document.referrer) {
        var r = new URL(document.referrer);
        if (r.origin === location.origin) ref = keyFor(r);
      }
    } catch (e) {}

    if (ref && ref !== current) {
      from = ref;
      write(STORE, ref);
    } else if (navType === 'navigate') {
      // Mở trực tiếp từ link ngoài, bookmark hoặc gõ địa chỉ: quên nguồn cũ.
      from = null;
      drop(STORE);
    }
  }

  if (!from || !PAGES[from] || from === current) {
    from = btn.getAttribute('data-default');
    if (!PAGES[from] || from === current) from = 'home';
  }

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

  btn.addEventListener('click', function () { write(FLAG, String(Date.now())); });
})();
