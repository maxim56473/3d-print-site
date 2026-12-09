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
  { src: 'images/gallery/enot-pushka.jpg', title: 'Енот с пушкой', meta: 'PLA · фигурка',
    review: 'Забавная штука, на столе рядом с монитором смотрится отлично. Приехал целый, без сколов.', author: 'Покупатель' },
  { src: 'images/gallery/kot-nozh.jpg', title: 'Злой кот с ножом', meta: 'PLA · фигурка',
    review: 'Всё устраивает, спасибо!', author: 'Покупатель' },
  { src: 'images/gallery/drakon.jpg', title: 'Дракон', meta: 'PLA · фигурка на заказ' },
  { src: 'images/gallery/zhaba.jpg', title: 'Жаба', meta: 'PLA · фигурка',
    review: 'Взял попробовать — очень понравилось, дёшево.', author: 'Покупатель' },
  { src: 'images/gallery/kapibara.jpg', title: 'Капибара', meta: 'PLA · фигурка',
    review: 'Как всегда на чилле. Гладенькая, милая, поставил на стол — глаз радует! Быстро пришла.', author: 'Покупатель' }
];

const REVIEWS = WORKS.filter((w) => w.review).map((w) => ({
  name: w.author || 'Покупатель',
  city: '',
  text: w.title + ' — ' + w.review,
  material: ''
}));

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
      meta: w.meta || '',
      review: w.review || '',
      author: w.author || ''
    }));
  }

  function workCard(w, list) {
    const card = document.createElement('div');
    card.className = 'work-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', 'Открыть фото: ' + w.title);
    card.innerHTML =
      '<span class="work-photo"><img src="' + w.src + '" alt="' + w.title + ' — 3D-печать" loading="lazy"></span>' +
      '<div class="work-caption"><span class="work-title">' + w.title + '</span>' +
      (w.meta ? '<span class="work-meta">' + w.meta + '</span>' : '') +
      (w.review
        ? '<span class="work-review"><span class="work-review-text">' + w.review + '</span>' +
          (w.author ? '<span class="work-review-author">' + w.author + '</span>' : '') +
          '</span>'
        : '') +
      '<button type="button" class="work-order">Заказать такую же</button>' +
      '</div>';

    card.addEventListener('click', (e) => {
      if (e.target.closest('.work-order')) return;
      openLightbox(w, list);
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(w, list);
      }
    });

    const orderBtn = card.querySelector('.work-order');
    orderBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof window.goToOrder === 'function') {
        window.goToOrder('Хочу такую же модель: «' + w.title + '»');
      } else {
        window.location.href = 'index.html#order';
      }
    });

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
        items.forEach((w) => grid.appendChild(workCard(w, items)));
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
    const total = list.length + reviewsList.length;

    document.querySelectorAll('[data-count-works]').forEach((el) => {
      el.textContent = total ? String(total) : '';
    });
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
  let lbList = [];
  let lbIndex = 0;

  function buildLightbox() {
    lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML =
      '<button type="button" class="lightbox-nav lightbox-prev" aria-label="Предыдущая работа">‹</button>' +
      '<div class="lightbox-inner">' +
      '<img alt="">' +
      '<div class="lightbox-caption"><span class="lb-title"></span><span class="lb-meta"></span></div>' +
      '</div>' +
      '<button type="button" class="lightbox-nav lightbox-next" aria-label="Следующая работа">›</button>' +
      '<button type="button" class="lightbox-close" aria-label="Закрыть">✕</button>' +
      '<div class="lightbox-counter" aria-live="polite"></div>';

    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.classList.contains('lightbox-close')) closeLightbox();
      if (e.target.classList.contains('lightbox-prev')) stepLightbox(-1);
      if (e.target.classList.contains('lightbox-next')) stepLightbox(1);
    });

    // свайп
    let sx = 0, sy = 0, moved = false;
    lb.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      moved = false;
    }, { passive: true });
    lb.addEventListener('touchmove', () => { moved = true; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (!moved || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepLightbox(dx < 0 ? 1 : -1);
    }, { passive: true });

    document.body.appendChild(lb);
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });
  }

  function paintLightbox() {
    const w = lbList[lbIndex];
    if (!w) return;
    const img = lb.querySelector('img');
    img.src = w.src;
    img.alt = w.title + ' — 3D-печать';
    lb.querySelector('.lb-title').textContent = w.title;
    lb.querySelector('.lb-meta').textContent = w.meta || '';

    const multi = lbList.length > 1;
    lb.querySelector('.lightbox-prev').style.display = multi ? '' : 'none';
    lb.querySelector('.lightbox-next').style.display = multi ? '' : 'none';
    lb.querySelector('.lightbox-counter').textContent = multi ? (lbIndex + 1) + ' / ' + lbList.length : '';
  }

  function stepLightbox(dir) {
    if (lbList.length < 2) return;
    lbIndex = (lbIndex + dir + lbList.length) % lbList.length;
    paintLightbox();
  }

  function openLightbox(w, list) {
    if (!lb) buildLightbox();
    const source = Array.isArray(list) && list.length ? list : lbList;
    const idx = source.findIndex((x) => x.src === w.src);
    lbList = source.length ? source : [w];
    lbIndex = idx >= 0 ? idx : 0;
    paintLightbox();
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
