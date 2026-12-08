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
  // пример: { src: 'images/gallery/drakon-petg.jpg', title: 'Дракон', meta: 'PETG · 6 ч' }
];

const REVIEWS = [
  // пример: { name: 'Виталий', city: 'Кольцово', text: 'Напечатали хрюшку...', material: 'PLA' }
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
      renderGallery();
      renderReviews();
    });
  } else {
    renderGallery();
    renderReviews();
  }
})();
