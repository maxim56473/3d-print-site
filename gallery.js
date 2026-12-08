/* ==========================================================
   3D LAB · Галерея работ и отзывы
   ----------------------------------------------------------
   КАК ДОБАВИТЬ ФОТО:
   1) закинь файл в папку images/gallery/ (через GitHub: Add file → Upload files)
   2) подпись — по имени файла: drakon-petg.jpg → «Drakon petg»
   3) хочешь красивое название — добавь строку в массив WORKS ниже:
      { src: 'images/gallery/drakon-petg.jpg', title: 'Дракон', meta: 'PETG · 6 ч' }
   Файлы, которых нет в WORKS, подхватываются автоматически.
   ========================================================== */

const WORKS = [
  { src: 'images/gallery/enot-pushka.jpg', title: 'Енот с пушкой', meta: 'Фигурка' },
  { src: 'images/gallery/kot-nozh.jpg', title: 'Злой кот с ножом', meta: 'Фигурка' },
  { src: 'images/gallery/drakon.jpg', title: 'Дракон', meta: 'Первая печать под заказ' },
  { src: 'images/gallery/zhaba.jpg', title: 'Жаба', meta: 'Фигурка' },
  { src: 'images/gallery/kapibara.jpg', title: 'Капибара', meta: 'Фигурка' }
];

const REVIEWS = [
  { name: 'Покупатель', city: '', text: 'Енот с пушкой — забавная штука, на столе рядом с монитором смотрится отлично. Приехал целый, без сколов.', material: '' },
  { name: 'Покупатель', city: '', text: 'Злой кот с ножом — всё устраивает, спасибо!', material: '' },
  { name: 'Покупатель', city: '', text: 'Дракон — это первая печать под заказ. Отзыв не оставлен.', material: '' },
  { name: 'Покупатель', city: '', text: 'Жаба — взял попробовать, очень понравилось, дёшево.', material: '' },
  { name: 'Покупатель', city: '', text: 'Капибара как всегда на чилле. Гладенькая, милая, поставил на стол — глаз радует! Быстро пришла.', material: '' }
];

(function () {
  const GALLERY_DIR = 'images/gallery';
  const REPO_API = 'https://api.github.com/repos/maxim56473/3d-print-site/contents/images/gallery';
  const IMG_RE = /\.(jpe?g|png|webp|gif|avif)$/i;

  function prettyName(file) {
    return file
      .replace(/\.[^.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^./, (c) => c.toUpperCase());
  }

  function normalize(list) {
    return list.filter((w) => w && w.src).map((w) => ({
      src: w.src,
      title: w.title || prettyName(w.src.split('/').pop()),
      meta: w.meta || ''
    }));
  }

  function workCard(w) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'work-card';
    card.setAttribute('aria-label', 'Открыть фото: ' + w.title);
    card.innerHTML =
      '<span class="work-photo"><img src="' + w.src + '" alt="' + w.title + ' — 3D-печать" loading="lazy"></span>' +
      '<span class="work-caption"><span class="work-title">' + w.title + '</span>' +
      (w.meta ? '<span class="work-meta">' + w.meta + '</span>' : '') +
      '</span>';
    card.addEventListener('click', () => openLightbox(w));
    return card;
  }

  function emptyWorkSlot() {
    const div = document.createElement('div');
    div.className = 'work-empty';
    div.innerHTML = '<span class="work-empty-icon">📷</span><span>Здесь будет ваша работа</span>';
    return div;
  }

  function renderGallery() {
    const grids = document.querySelectorAll('[data-gallery]');
    if (!grids.length) return;

    const apply = (list) => {
      grids.forEach((grid) => {
        const limit = parseInt(grid.getAttribute('data-limit') || '0', 10);
        const items = limit > 0 ? list.slice(0, limit) : list;
        grid.innerHTML = '';
        grid.classList.toggle('is-empty', items.length === 0);
        if (!items.length) {
          const slots = limit > 0 ? Math.min(4, limit) : 6;
          for (let i = 0; i < slots; i++) grid.appendChild(emptyWorkSlot());
          return;
        }
        items.forEach((w) => grid.appendChild(workCard(w)));
      });
      document.querySelectorAll('[data-gallery-more]').forEach((el) => {
        el.style.display = list.length > 8 ? '' : 'none';
      });
      renderNav(list);
    };

    const base = normalize(WORKS);
    apply(base);

    // автодополнение из папки images/gallery (если есть файлы, которых нет в WORKS)
    fetch(REPO_API, { headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((files) => {
        if (!Array.isArray(files)) return;
        const known = new Set(base.map((w) => w.src.split('/').pop()));
        const extra = files
          .filter((f) => f.type === 'file' && IMG_RE.test(f.name) && !known.has(f.name))
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((f) => ({ src: GALLERY_DIR + '/' + encodeURIComponent(f.name), title: prettyName(f.name), meta: '' }));
        if (extra.length) apply(base.concat(extra));
      })
      .catch(() => {});
  }

  function renderNav(list) {
    const reviewsList = (REVIEWS || []).filter((r) => r && r.text);

    document.querySelectorAll('[data-count-works]').forEach((el) => {
      el.textContent = list.length ? String(list.length) : '';
    });
    document.querySelectorAll('[data-count-reviews]').forEach((el) => {
      el.textContent = reviewsList.length ? String(reviewsList.length) : '';
    });

    const thumbs = document.querySelector('[data-nav-works]');
    if (thumbs) {
      thumbs.innerHTML = '';
      const recent = list.slice(0, 3);
      if (!recent.length) {
        for (let i = 0; i < 3; i++) {
          const ph = document.createElement('div');
          ph.className = 'nav-thumb-empty';
          ph.textContent = '📷';
          thumbs.appendChild(ph);
        }
      } else {
        recent.forEach((w) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'nav-thumb';
          b.title = w.title;
          b.innerHTML = '<img src="' + w.src + '" alt="' + w.title + '" loading="lazy">';
          b.addEventListener('click', () => openLightbox(w));
          thumbs.appendChild(b);
        });
      }
    }

    const revBox = document.querySelector('[data-nav-reviews]');
    if (revBox) {
      revBox.innerHTML = reviewsList.length
        ? reviewsList
            .slice(0, 2)
            .map(
              (r) =>
                '<div class="nav-review">' +
                r.text +
                '<b>' + [r.name, r.city].filter(Boolean).join(' · ') + '</b></div>'
            )
            .join('')
        : '<div class="nav-empty">Пока нет отзывов — появятся после первых заказов</div>';
    }
  }

  function initNav() {
    const drops = Array.from(document.querySelectorAll('.nav-drop'));
    if (!drops.length) return;

    drops.forEach((d) => {
      const btn = d.querySelector('.nav-link');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (window.innerWidth <= 900) {
          window.location.href = d.getAttribute('data-drop') === 'reviews'
            ? 'gallery.html#reviews'
            : 'gallery.html';
          return;
        }
        const wasOpen = d.classList.contains('open');
        drops.forEach((x) => {
          x.classList.remove('open');
          x.querySelector('.nav-link').setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          d.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.nav-drop')) drops.forEach((x) => x.classList.remove('open'));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') drops.forEach((x) => x.classList.remove('open'));
    });
  }

  function reviewCard(r) {
    const el = document.createElement('div');
    el.className = 'review-card';
    const who = [r.name, r.city].filter(Boolean).join(' · ');
    el.innerHTML =
      '<div class="review-text">' + (r.text || '') + '</div>' +
      '<div class="review-who">' + who + (r.material ? ' <span class="review-mat">· ' + r.material + '</span>' : '') + '</div>';
    return el;
  }

  function renderReviews() {
    const box = document.querySelector('[data-reviews]');
    if (!box) return;
    const list = (REVIEWS || []).filter((r) => r && r.text);
    box.innerHTML = '';
    box.classList.toggle('is-empty', list.length === 0);
    if (!list.length) {
      box.innerHTML =
        '<div class="reviews-empty">' +
        '<div class="reviews-empty-title">Отзывов пока нет — они появятся после первых заказов</div>' +
        '<div class="reviews-empty-sub">Уже печатали у меня? Напишите пару слов на <a href="mailto:89137914972@mail.ru">89137914972@mail.ru</a> — добавлю с вашего согласия.</div>' +
        '</div>';
      return;
    }
    list.forEach((r) => box.appendChild(reviewCard(r)));
  }

  // ---------- лайтбокс ----------
  let lb = null;
  function buildLightbox() {
    lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML =
      '<div class="lightbox-inner">' +
      '<img alt="">' +
      '<div class="lightbox-caption"><span class="lb-title"></span><span class="lb-meta"></span></div>' +
      '</div>' +
      '<button type="button" class="lightbox-close" aria-label="Закрыть">✕</button>';
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.classList.contains('lightbox-close')) closeLightbox();
    });
    document.body.appendChild(lb);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLightbox();
    });
  }

  function openLightbox(w) {
    if (!lb) buildLightbox();
    lb.querySelector('img').src = w.src;
    lb.querySelector('img').alt = w.title + ' — 3D-печать';
    lb.querySelector('.lb-title').textContent = w.title;
    lb.querySelector('.lb-meta').textContent = w.meta || '';
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lb) return;
    lb.classList.remove('open');
    document.body.style.overflow = '';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initNav();
      renderGallery();
      renderReviews();
    });
  } else {
    initNav();
    renderGallery();
    renderReviews();
  }
})();
