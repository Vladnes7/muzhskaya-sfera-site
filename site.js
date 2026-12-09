'use strict';

const { branches, masters } = siteData;
const branchByKey = new Map(branches.map(branch => [branch.key, branch]));
const $ = id => document.getElementById(id);
const escape = text => String(text).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const phone = value => 'tel:' + value.replace(/[^+\d]/g, '');
const pad = value => String(value).padStart(2, '0');
const time = value => pad(value) + ':00';
const hours = branch => branch.hours.map(time).join('–');
const photo = file => 'assets/photos/' + file;
const entrance = branch => branch.key === 'b' ? 'assets/' + branch.entrance : photo(branch.entrance);
const external = 'target="_blank" rel="noopener"';
const branchOptions = branches.map(branch => [branch.key, branch.name]);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const moscowClock = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
});

function statusFor(branch, now = new Date()) {
  const hour = Number(moscowClock.formatToParts(now).find(part => part.type === 'hour').value);
  const [opens, closes] = branch.hours;
  if (hour >= opens && hour < closes) return [true, 'Открыто до ' + time(closes)];
  const day = hour < opens ? 'сегодня' : 'завтра';
  return [false, 'Закрыто · откроется ' + day + ' в ' + time(opens)];
}

function statusMarkup(branch) {
  const [open, text] = statusFor(branch);
  return `<span class="status" data-hours="${branch.key}" data-open="${open}">${text}</span>`;
}

function refreshStatuses() {
  document.querySelectorAll('[data-hours]').forEach(element => {
    const [open, text] = statusFor(branchByKey.get(element.dataset.hours));
    element.dataset.open = String(open);
    element.textContent = text;
  });
}

function link(url, label, style = 'ghost', newTab = false) {
  return `<a href="${escape(url)}" ${newTab ? external : ''} class="button button-${style}">${escape(label)}</a>`;
}

const easeOut = 'cubic-bezier(.22,.74,.24,1)';
const panelAnimations = new WeakMap();

function replacePanel(element, markup, animate) {
  const previous = panelAnimations.get(element);
  const oldHeight = element.getBoundingClientRect().height;
  previous?.cancel();
  for (const child of element.children) child.getAnimations().forEach(animation => animation.cancel());
  element.innerHTML = markup;
  if (!animate || reduceMotion.matches || typeof element.animate !== 'function') return;
  const newHeight = element.getBoundingClientRect().height;
  if (oldHeight && Math.abs(newHeight - oldHeight) > 3) {
    const height = element.animate([
      { height: oldHeight + 'px', overflow: 'clip' },
      { height: newHeight + 'px', overflow: 'clip' }
    ], { duration: 360, easing: easeOut });
    panelAnimations.set(element, height);
  }
  Array.from(element.children).forEach((child, index) => {
    child.animate([{ opacity: .25, transform: 'translateY(9px)' }, { opacity: 1, transform: 'translateY(0)' }], {
      duration: 370, delay: Math.min(index, 6) * 32, easing: easeOut, fill: 'backwards'
    });
  });
}

function segmentGroup(element, options, selected, onSelect) {
  element.setAttribute('role', 'group');
  const signature = options.map(([key, label]) => key + ':' + label).join('|');
  if (element.dataset.options !== signature) {
    const focused = element.contains(document.activeElement);
    element.innerHTML = options.map(([key, label]) => `<button type="button" class="pill" data-key="${escape(key)}" aria-pressed="false">${escape(label)}</button>`).join('');
    element.dataset.options = signature;
    if (focused) element.querySelector('button').focus({ preventScroll: true });
  }
  const buttons = Array.from(element.querySelectorAll('button[data-key]'));
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.key === selected)));
  element.onclick = event => {
    const button = event.target.closest('button[data-key]');
    if (button && button.dataset.key !== selected) onSelect(button.dataset.key);
  };
  element.onkeydown = event => {
    const index = buttons.indexOf(event.target);
    if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let next = { Home: 0, End: buttons.length - 1 }[event.key];
    if (next === undefined) next = (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
    buttons[next].click();
  };
}

function renderLocations() {
  $('location-grid').innerHTML = branches.map(b => `
    <article class="location-card">
      <div class="location-visual">
        <div class="location-photo">
          <img src="${photo(b.interior)}" alt="Интерьер филиала «${b.name}»" width="1000" height="650" loading="lazy">
          <span>${b.city}</span>
        </div>
        <div class="location-body">
          ${statusMarkup(b)}
          <div><h3 class="display">${b.name}</h3><p>${b.address}</p></div>
        </div>
      </div>
      <details class="location-details">
        <summary>Подробнее о филиале</summary>
        <div class="location-expanded">
          <p>${b.guide} <span class="muted">${b.stop}.</span></p>
          <p><a href="${phone(b.phones[0])}">${b.phones[0]}</a> · ${hours(b)}</p>
          <div class="actions">${link(b.booking, 'Записаться', 'primary', true)}${link(b.route,'Маршрут','ghost',true)}</div>
          <a class="address-link" href="#filial-${b.key}">Фото входа и контакты</a>
        </div>
      </details>
    </article>`).join('');
  $('contact-grid').innerHTML = branches.map(b => `
    <article class="contact-card" id="filial-${b.key}" tabindex="-1">
      <img class="entrance" src="${entrance(b)}" alt="Вход в барбершоп «Мужская Сфера», ${b.name}" loading="lazy" width="900" height="700">
      <div class="contact-body">
        ${statusMarkup(b)}
        <h3 class="display">${b.name}</h3><p class="contact-address">${b.city}, ${b.address}</p>
        <p>${b.guide}<br><span class="muted">${b.stop}</span></p>
        <dl><div><dt>График</dt><dd>Ежедневно, ${hours(b)}</dd></div><div><dt>Телефон</dt><dd>${b.phones.map(number => `<a href="${phone(number)}">${number}</a>`).join('')}</dd></div></dl>
        <ul class="feature-list">${b.features.map(feature => `<li>${feature}</li>`).join('')}</ul>
        <div class="actions">${link(b.route,'Маршрут','ghost',true)}${link(b.booking,'Записаться','primary',true)}</div>
      </div>
    </article>`).join('');
  $('help-grid').innerHTML = branches.map(b => `
    <article class="help-card"><div><h4>${b.name}</h4><a href="${phone(b.phones[0])}">${b.phones[0]}</a></div>
      <div class="help-actions">${link(phone(b.phones[0]),'Позвонить')}${link(b.booking,'Запись','primary',true)}</div>
    </article>`).join('');
  $('footer-branches').innerHTML = branches.map(b => `
    <article class="footer-card"><div class="footer-card-head"><h3>${b.name}</h3>${statusMarkup(b)}</div>
      <a href="${phone(b.phones[0])}">${b.phones[0]}</a>
      <a href="${b.route}" ${external}>${b.address}</a>
      <a href="${b.booking}" ${external}>Запись в филиал</a>
    </article>`).join('');
  $('drawer-locations').innerHTML = branches.map(b => `
    <article class="drawer-card"><div class="drawer-card-main"><img src="${photo(b.interior)}" alt="" width="90" height="82" loading="lazy">
      <div><h4>${b.name}</h4><p>${b.address}</p>${statusMarkup(b)}</div></div>
      <div class="drawer-actions"><a href="${b.booking}" ${external}>Запись</a><a href="${phone(b.phones[0])}">Звонок</a><a href="${b.route}" ${external}>Маршрут</a></div>
    </article>`).join('');
}

let priceBranch = 'b';
let priceCategory = '';
function renderPrices(animate = false) {
  const b = branchByKey.get(priceBranch);
  const categories = [...new Set(b.services.map(service => service.category))];
  if (!categories.includes(priceCategory)) priceCategory = categories[0];
  segmentGroup($('price-branches'), branchOptions, priceBranch, key => {
    priceBranch = key;
    renderPrices(true);
  });
  segmentGroup($('price-categories'), categories.map(item => [item, item]), priceCategory, key => {
    priceCategory = key;
    renderPrices(true);
  });
  const rows = b.services.filter(service => service.category === priceCategory)
    .map(service => `<article class="price-row"><img src="assets/services/${escape(service.image)}" alt="" width="144" height="116" loading="lazy">
      <div class="price-name"><h3>${escape(service.name)}</h3>${service.description ? `<p>${escape(service.description)}</p>` : ''}<span>${escape(service.duration)}</span></div>
      <strong class="silver ${service.price.length > 10 ? 'small-price' : ''}">${escape(service.price)}</strong>
    </article>`).join('');
  replacePanel($('price-content'), rows, animate);
  $('price-book').innerHTML = link(b.booking, 'Записаться онлайн · ' + b.name, 'primary', true);
}

let galleryBranch = 'b';
let galleryCategory = 'works';
let photos = [];
let lightboxIndex = 0;
const lightbox = $('lightbox');
function renderGallery(animate = false) {
  const b = branchByKey.get(galleryBranch);
  photos = b[galleryCategory];
  segmentGroup($('gallery-branches'), branchOptions, galleryBranch, key => {
    galleryBranch = key;
    renderGallery(true);
  });
  segmentGroup($('gallery-categories'), [['works','Стрижки'],['rooms','Интерьер']], galleryCategory, key => {
    galleryCategory = key;
    renderGallery(true);
  });
  $('gallery-grid').dataset.mode = galleryCategory;
  const shots = photos.map((image,index) => `<button class="gallery-shot" type="button" data-photo="${index}" aria-label="Открыть фото ${index + 1}. ${escape(image.alt)}">
    <img src="${photo(image.thumb || image.file)}" alt="${escape(image.alt)}" width="600" height="500" loading="lazy">
    <span class="shot-expand" aria-hidden="true">+</span>
  </button>`).join('');
  replacePanel($('gallery-grid'), shots, animate);
  $('gallery-link').innerHTML = link(b.maps + 'gallery/', 'Все фото на Яндекс Картах', 'ghost', true);
}

function showPhoto(index) {
  lightboxIndex = (index + photos.length) % photos.length;
  const image = photos[lightboxIndex];
  const target = $('lightbox-img');
  const src = photo(image.file);
  if (!lightbox.open || reduceMotion.matches) {
    target.src = src;
    target.alt = image.alt;
  } else {
    const index = lightboxIndex;
    const next = new Image();
    next.src = src;
    next.decode().catch(() => undefined).then(() => {
      if (!lightbox.open || index !== lightboxIndex) return;
      target.getAnimations().forEach(animation => animation.cancel());
      target.src = src;
      target.alt = image.alt;
      target.animate([{ opacity: .3, transform: 'scale(.988)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 260, easing: easeOut });
    });
  }
  $('lightbox-caption').textContent = image.alt;
  $('lightbox-position').textContent = `${lightboxIndex + 1} / ${photos.length}`;
  $('lightbox-prev').disabled = $('lightbox-next').disabled = photos.length < 2;
}

let teamBranch = 'all';
let teamIndex = 0;
let teamList = masters;
const track = $('team-track');
const stage = track.parentElement;
const wrapIndex = (index, length) => (index + length) % length;

function renderTeam(animate = false) {
  teamList = teamBranch === 'all' ? masters : masters.filter(master => master.branch === teamBranch);
  segmentGroup($('team-branches'), [['all','Все мастера'], ...branchOptions], teamBranch, key => {
    teamBranch = key;
    renderTeam(true);
  });
  track.innerHTML = teamList.map((master, index) => {
    const branch = branchByKey.get(master.branch);
    const src = (master.branch === 'b' ? 'assets/' : photo('')) + master.image;
    const picture = master.image
      ? `<img class="portrait" src="${escape(src)}" alt="${escape('Барбер ' + master.name)}" width="365" height="460" loading="lazy" draggable="false">`
      : '<div class="no-portrait" aria-hidden="true"></div>';
    return `<article class="master-card">${picture}
      <div class="master-info"><span class="eyebrow">Барбер · ${branch.name}</span><h3 class="display silver">${escape(master.name)}</h3></div>
      <button class="master-select" type="button" data-master="${index}" tabindex="-1" aria-label="${escape('Показать мастера: ' + master.name)}"></button>
    </article>`;
  }).join('');
  teamIndex = 0;
  updateTeam(true);
  if (animate && !reduceMotion.matches) {
    track.animate([{ opacity: .25, transform: 'translateY(7px)' }, { opacity: 1, transform: 'translateY(0)' }], {
      duration: 330, easing: easeOut
    });
  }
}

function updateTeam(initial = false) {
  const count = teamList.length;
  Array.from(track.children).forEach((card, index) => {
    let distance = index - teamIndex;
    if (count > 2 && Math.abs(distance) > count / 2) distance -= Math.sign(distance) * count;
    const previous = Number(card.dataset.distance);
    card.toggleAttribute('data-jump', initial || Math.abs(previous - distance) > 2);
    card.dataset.distance = String(distance);
    card.style.setProperty('--distance', distance);
    card.style.setProperty('--size-step', Math.min(3, Math.abs(distance)));
    card.classList.toggle('current', distance === 0);
    card.toggleAttribute('data-hidden', Math.abs(distance) > 1);
    card.setAttribute('aria-hidden', String(Math.abs(distance) > 1));
  });
  $('team-prev').hidden = $('team-next').hidden = count < 2;
  const master = teamList[teamIndex];
  const branch = branchByKey.get(master.branch);
  const label = master.direct ? 'Записаться к мастеру' : 'Выбрать мастера в записи';
  const position = `<span class="team-position">${teamIndex + 1} / ${count}</span>`;
  const rating = master.rating ? `<span class="team-rating">${escape(master.rating)}</span>` : '';
  const selection = $('team-selection');
  selection.innerHTML = `${position}<p class="team-description">${rating}${escape(master.description)}</p>${link(master.link || branch.booking, label, 'primary', true)}`;
  if (!initial && !reduceMotion.matches) {
    selection.getAnimations().forEach(animation => animation.cancel());
    selection.animate([{ opacity: .35, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 260, easing: easeOut });
  }
}

function moveTeam(index) {
  const next = wrapIndex(index, teamList.length);
  if (teamIndex === next) return;
  teamIndex = next;
  updateTeam();
}

let drag = null;
let suppressCardClick = false;
track.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || teamList.length < 2) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, started: false, time: performance.now() };
});
track.addEventListener('pointermove', event => {
  if (!drag || event.pointerId !== drag.id) return;
  const dx = event.clientX - drag.x;
  if (!drag.started) {
    const dy = event.clientY - drag.y;
    if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
    if (Math.abs(dx) < 8) return;
    drag.started = true;
    track.setPointerCapture(event.pointerId);
    stage.setAttribute('data-dragging','');
  }
  drag.dx = dx;
  track.style.setProperty('--drag', Math.max(-track.clientWidth / 3, Math.min(track.clientWidth / 3, dx)) + 'px');
});
function finishDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const current = drag;
  drag = null;
  if (!current.started) return;
  suppressCardClick = true;
  setTimeout(() => { suppressCardClick = false; }, 0);
  stage.removeAttribute('data-dragging');
  track.style.removeProperty('--drag');
  if (event.type === 'pointercancel') return;
  const speed = Math.abs(current.dx) / Math.max(1, performance.now() - current.time);
  if (Math.abs(current.dx) > 55 || (Math.abs(current.dx) > 24 && speed > .4)) moveTeam(teamIndex - Math.sign(current.dx));
}
track.addEventListener('pointerup', finishDrag);
track.addEventListener('pointercancel', finishDrag);
track.addEventListener('click', event => {
  const button = event.target.closest('[data-master]');
  if (button && !suppressCardClick) moveTeam(Number(button.dataset.master));
});
track.addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  moveTeam(teamIndex + (event.key === 'ArrowLeft' ? -1 : 1));
});
$('team-prev').addEventListener('click', () => moveTeam(teamIndex - 1));
$('team-next').addEventListener('click', () => moveTeam(teamIndex + 1));

let reviewBranch = 'b';
function renderReviews(animate = false) {
  const b = branchByKey.get(reviewBranch);
  segmentGroup($('review-branches'), branchOptions, reviewBranch, key => {
    reviewBranch = key;
    renderReviews(true);
  });
  const cards = b.reviews.map(review => `<article class="review">
    <div class="review-stars" aria-label="5 из 5">★★★★★</div>
    <p>${escape(review.summary)}</p>
    <div><strong>${escape(review.name)}</strong><a href="${escape(review.source)}" ${external}>${escape(review.date)} · Оригинал на Яндекс Картах</a></div>
  </article>`).join('');
  replacePanel($('review-grid'), cards, animate);
  $('review-link').innerHTML = link(b.maps + 'reviews/', 'Отзывы на Яндекс Картах · ' + b.name, 'ghost', true);
}

const totalReviews = branches.reduce((sum, b) => sum + b.reviewCount, 0);
const rated = branches.filter(b => b.rating !== null);
const totalRatings = rated.reduce((sum, b) => sum + b.ratingCount, 0);
const average = rated.reduce((sum, b) => sum + b.rating * b.ratingCount, 0) / totalRatings;
document.querySelectorAll('[data-total-reviews]').forEach(element => {
  element.textContent = totalReviews.toLocaleString('ru-RU');
});
const ratingText = average.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
$('public-rating').textContent = ratingText;
$('hero-score').textContent = ratingText;
$('rating-note').textContent = `${totalRatings.toLocaleString('ru-RU')} оценка по трём филиалам с рейтингом`;

function openChooser(action) {
  $('chooser-title').textContent = { book:'Где записаться?', call:'Куда позвонить?', reviews:'Отзывы по филиалам' }[action];
  $('chooser-list').innerHTML = branches.map(b => {
    const actionLink = {
      book: link(b.booking, 'Записаться','primary',true),
      call: link(phone(b.phones[0]), b.phones[0], 'primary'),
      reviews: link(b.maps + 'reviews/', b.reviewCount + ' отзывов', 'primary', true),
    }[action];
    return `<article class="choice"><div><h3>${b.name}</h3><p>${b.address}</p>${statusMarkup(b)}</div>${actionLink}</article>`;
  }).join('');
  $('chooser').showModal();
}

renderLocations();
renderPrices();
renderGallery();
renderTeam();
renderReviews();
setInterval(refreshStatuses, 15000);
const header = document.querySelector('.topbar');
const refreshHeader = () => header.classList.toggle('is-solid', scrollY > 24);
refreshHeader();
addEventListener('scroll', refreshHeader, { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshStatuses(); });

const menu = $('menu');
const menuTrigger = document.querySelector('.menu-trigger');
menuTrigger.addEventListener('click', () => {
  menu.showModal();
  menuTrigger.setAttribute('aria-expanded', 'true');
});
menu.addEventListener('close', () => menuTrigger.setAttribute('aria-expanded', 'false'));

function closeDialog(dialog) {
  if (!dialog.open || dialog.hasAttribute('data-closing')) return;
  if (reduceMotion.matches) {
    dialog.close();
    return;
  }
  dialog.setAttribute('data-closing', '');
  const animation = dialog.getAnimations().find(animation => animation.animationName?.includes('exit'));
  const close = () => {
    dialog.close();
    dialog.removeAttribute('data-closing');
  };
  if (animation) animation.finished.then(close, close);
  else close();
}

document.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => openChooser(button.dataset.choice)));
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener('submit', event => {
    if (event.target.method !== 'dialog') return;
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog(dialog);
  });
});

const detailsAnimations = new WeakMap();
document.querySelectorAll('details > summary').forEach(summary => {
  const details = summary.parentElement;
  summary.addEventListener('click', event => {
    if (reduceMotion.matches || typeof details.animate !== 'function') return;
    event.preventDefault();
    const previous = detailsAnimations.get(details);
    const opening = !(previous?.opening ?? details.open);
    const from = details.getBoundingClientRect().height;
    previous?.animation.cancel();
    details.open = opening;
    const to = details.getBoundingClientRect().height;
    details.open = true;
    const animation = details.animate([{ height: from + 'px', overflow: 'clip' }, { height: to + 'px', overflow: 'clip' }], {
      duration: 370, easing: easeOut, fill: 'both'
    });
    detailsAnimations.set(details, { animation, opening });
    animation.onfinish = () => {
      details.open = opening;
      detailsAnimations.delete(details);
      animation.cancel();
    };
  });
});

$('gallery-grid').addEventListener('click', event => {
  const button = event.target.closest('[data-photo]');
  if (!button) return;
  showPhoto(Number(button.dataset.photo));
  lightbox.showModal();
});
$('lightbox-prev').addEventListener('click', () => showPhoto(lightboxIndex - 1));
$('lightbox-next').addEventListener('click', () => showPhoto(lightboxIndex + 1));
lightbox.addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  showPhoto(lightboxIndex + (event.key === 'ArrowLeft' ? -1 : 1));
});
let swipeStart = null;
lightbox.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' && event.target === $('lightbox-img')) swipeStart = event.clientX;
});
lightbox.addEventListener('pointerup', event => {
  if (swipeStart === null) return;
  const delta = event.clientX - swipeStart;
  if (Math.abs(delta) > 40) showPhoto(lightboxIndex + (delta < 0 ? 1 : -1));
  swipeStart = null;
});
lightbox.addEventListener('pointercancel', () => { swipeStart = null; });

if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(records => records.forEach(record => {
    if (!record.isIntersecting) return;
    record.target.classList.add('in-view');
    observer.unobserve(record.target);
  }), { threshold: .35 });
  document.querySelectorAll('.sweep').forEach(node => observer.observe(node));
}
