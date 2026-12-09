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
  if (hour >= opens && hour < closes) return [true, 'Открыто сейчас · до ' + time(closes)];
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

const symbols = {
  phone: '<path d="M7 3H4a1 1 0 0 0-1 1c0 9 8 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2c-3-1-6-4-7-7l2-2Z"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',
  vk: '<path d="M2 7h3c.4 4 1.8 6.2 4.1 7.5V7h3v4.3c1.9-.5 3.2-2 4.2-4.3h3c-.9 2.4-2.3 4.1-4 5.3 1.9.9 3.5 2.5 4.8 5h-3.3c-1.1-1.8-2.6-3-4.7-3.4v3.4h-.6C5.7 17.3 2.7 13.4 2 7Z"/>',
  telegram: '<path d="m3 11 18-7-3.4 16-5.3-4.5-2.7 2.6.4-4.4 7.4-6.1L8 13Z"/>',
  whatsapp: '<path d="M12 2.6a9.3 9.3 0 0 0-8.1 14L3 21l4.6-1.1A9.3 9.3 0 1 0 12 2.6Z"/><path d="M8.2 7.7c-.8.6-.7 1.8-.2 2.8 1.2 2.4 3.3 4.4 6 5.2 1.2.4 2.3 0 2.7-1l-2.5-1.5-1 1c-1.3-.6-2.6-1.7-3.2-3l.8-.9-1.2-2.6Z"/>',
};
const icon = name => `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`;
const socialLinks = [
  ['vk', 'ВКонтакте', 'https://vk.ru/barber_kudreet'],
  ['telegram', 'Telegram', 'https://t.me/89919505151'],
  ['whatsapp', 'WhatsApp', 'https://wa.me/79266844849']
];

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
  const signature = options.map(([key, label, count]) => key + ':' + label + ':' + (count ?? '')).join('|');
  if (element.dataset.options !== signature) {
    const focused = element.contains(document.activeElement);
    element.innerHTML = options.map(([key, label, count]) => `<button type="button" class="pill" data-key="${escape(key)}" aria-pressed="false">${escape(label)}${count !== undefined ? `<sup>${count}</sup>` : ''}</button>`).join('');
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
  $('location-grid').innerHTML = branches.map((b, i) => `
    <article class="loc-card" id="filial-card-${b.key}" aria-labelledby="loc-${b.key}">
      <div class="loc-media"><img src="${photo(b.interior)}" alt="Интерьер филиала «${b.name}»" width="1000" height="650" loading="lazy"></div>
      <div class="loc-top"><span class="loc-n display" aria-hidden="true">${pad(i + 1)}</span><span class="loc-tag">${icon('pin')}<span>${b.address}</span></span></div>
      <div class="loc-body">
        ${statusMarkup(b)}
        <h3 class="display" id="loc-${b.key}">${b.name}</h3>
        <button type="button" class="loc-cue" aria-expanded="false" aria-controls="loc-more-${b.key}">Подробнее <span aria-hidden="true">→</span><span class="visually-hidden"> о филиале ${b.name}</span></button>
        <div class="loc-more" id="loc-more-${b.key}"><div class="loc-more-in">
          <p class="loc-landmark">${b.guide}</p>
          <dl class="loc-facts">
            <div><dt>${icon('pin')} Адрес</dt><dd>${b.address}<br>${b.city}</dd></div>
            <div><dt>${icon('phone')} Телефон</dt><dd>${b.phones.map(n => `<a href="${phone(n)}">${n}</a>`).join('<br>')}</dd></div>
            <div><dt>${icon('calendar')} Часы</dt><dd>Каждый день, ${hours(b)}</dd></div>
          </dl>
          <p class="loc-serves">${b.stop}</p>
          <div class="loc-ctas">${link(b.booking, 'Записаться · ' + b.name, 'primary', true)}${link(b.route, 'Маршрут', 'ghost', true)}</div>
        </div></div>
      </div>
    </article>`).join('');
  document.querySelectorAll('.loc-card').forEach(card => {
    const cue = card.querySelector('.loc-cue');
    cue.addEventListener('click', () => {
      const open = !card.classList.contains('is-open');
      document.querySelectorAll('.loc-card.is-open').forEach(other => { if (other !== card) { other.classList.remove('is-open'); other.querySelector('.loc-cue').setAttribute('aria-expanded', 'false'); } });
      card.classList.toggle('is-open', open);
      cue.setAttribute('aria-expanded', String(open));
    });
  });
  $('nav-drop-list').innerHTML = branches.map(b => `<li><a class="nav-drop-link" href="#filial-card-${b.key}" data-branch="${b.key}"><span class="nav-drop-title">${b.name}</span><span class="nav-drop-sub">${b.address}, ${b.city}</span>${statusMarkup(b)}</a></li>`).join('');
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
      <a href="${phone(b.phones[0])}">${icon('phone')}<strong>${b.phones[0]}</strong></a>
      <a href="${b.route}" ${external}>${icon('pin')}<span>${b.address}<small>${b.city}</small></span></a>
      <a href="${b.booking}" ${external}>${icon('calendar')}<span>Запись в филиал</span></a>
    </article>`).join('');
  $('drawer-locations').innerHTML = branches.map(b => `
    <article class="drawer-card"><div class="drawer-card-main"><img src="${photo(b.interior)}" alt="" width="90" height="82" loading="lazy">
      <div><h4>${b.name}</h4><p>${b.address}</p>${statusMarkup(b)}</div></div>
      <div class="drawer-actions"><a href="${b.booking}" ${external}>Записаться</a><a href="${phone(b.phones[0])}">Позвонить</a><a href="${b.route}" ${external}>Маршрут</a></div>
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
let photos = [];
let lightboxIndex = 0;
const lightbox = $('lightbox');
function renderGallery(animate = false) {
  const b = branchByKey.get(galleryBranch);
  photos = b.works.flatMap((image, index) => {
    const room = b.rooms[index / 3];
    return room ? [image, room] : [image];
  });
  photos.push(...b.rooms.slice(Math.ceil(b.works.length / 3)));
  segmentGroup($('gallery-branches'), branchOptions, galleryBranch, key => {
    galleryBranch = key;
    renderGallery(true);
  });
  const shots = photos.map((image,index) => `<button class="gallery-shot" type="button" data-photo="${index}" aria-label="Открыть фото ${index + 1}. ${escape(image.alt)}">
    <img src="${photo(image.thumb || image.file)}" alt="" width="600" height="500" loading="lazy">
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
  segmentGroup($('team-branches'), [['all','Все'], ...branchOptions].map(([key, label]) => [key, label, key === 'all' ? masters.length : masters.filter(m => m.branch === key).length]), teamBranch, key => {
    teamBranch = key;
    renderTeam(true);
  });
  track.innerHTML = teamList.map((master, index) => {
    const branch = branchByKey.get(master.branch);
    const src = photo('studio-' + master.image);
    const picture = master.image
      ? `<img class="portrait" src="${escape(src)}" data-fallback="${escape(master.image === 'abdulla.jpg' ? 'assets/abdulla.jpg' : photo(master.image))}" onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;this.removeAttribute('data-fallback');this.classList.add('is-fallback')}" alt="${escape('Барбер ' + master.name)}" width="365" height="460" loading="lazy" draggable="false">`
      : '<div class="no-portrait" aria-hidden="true"></div>';
    return `<article class="master-card">${picture}
      <div class="master-info"><span class="eyebrow">Барбер · ${branch.name}</span><h3 class="display chrome">${escape(master.name)}</h3></div>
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

// Первые пять — самые содержательные отзывы (с конкретикой про стрижку, мастера, цену, атмосферу); остальные идут следом в прежнем порядке.
const featuredReviews = ['Оятилло', 'Александр Тихомиров', 'Юлия А.', 'Павел Нисковских', 'Валентина Данилевич'];
const allReviews = branches.flatMap(b => b.reviews.map(review => ({ ...review, branch: b })))
  .map((review, index) => ({ review, index, rank: featuredReviews.indexOf(review.name) }))
  .sort((a, b) => (a.rank < 0 ? 99 : a.rank) - (b.rank < 0 ? 99 : b.rank) || a.index - b.index)
  .map(item => item.review);
const reviewTrack = $('review-track');
function renderReviews() {
  reviewTrack.innerHTML = allReviews.map(review => `<li class="review-card">
    <div class="review-meta"><span class="review-stars" aria-label="5 из 5">★★★★★</span><span class="review-source">Яндекс Карты</span></div>
    <blockquote><p>${escape(review.text || review.summary)}</p></blockquote>
    ${review.source ? `<a class="review-more" href="${escape(review.source)}" ${external}>Читать на Картах <span aria-hidden="true">→</span></a>` : ''}
    <footer class="review-author"><img src="assets/yandex-maps.png" alt="" width="18" height="18" loading="lazy"><span><strong>${escape(review.name)}</strong><small>${escape(review.branch.name)} · ${escape(review.date)}</small></span></footer>
  </li>`).join('');
  updateReviews();
}
function reviewGeometry() {
  const card = reviewTrack.querySelector('.review-card');
  if (!card) return { step: 1, visible: 1 };
  const gap = parseFloat(getComputedStyle(reviewTrack).columnGap) || 0;
  const step = card.getBoundingClientRect().width + gap;
  return { step, visible: Math.max(1, Math.round((reviewTrack.clientWidth + gap) / step)) };
}
function updateReviews() {
  const { step, visible } = reviewGeometry();
  const first = Math.min(allReviews.length - visible, Math.round(reviewTrack.scrollLeft / step));
  const last = Math.min(allReviews.length, first + visible);
  const pages = Math.ceil(allReviews.length / visible);
  const page = Math.min(pages - 1, Math.round(first / visible));
  $('review-count').innerHTML = `${pad(first + 1)}${visible > 1 ? '–' + pad(last) : ''} <small>/ ${allReviews.length}</small>`;
  const bar = $('review-progress');
  if (bar.children.length !== pages) bar.innerHTML = '<i></i>'.repeat(pages);
  Array.from(bar.children).forEach((item, index) => item.classList.toggle('on', index <= page));
  $('review-prev').disabled = first <= 0;
  $('review-next').disabled = last >= allReviews.length;
}
function moveReviews(direction) {
  const { step, visible } = reviewGeometry();
  reviewTrack.scrollBy({ left: direction * step * visible, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
}
$('review-prev').addEventListener('click', () => moveReviews(-1));
$('review-next').addEventListener('click', () => moveReviews(1));
reviewTrack.addEventListener('scroll', () => requestAnimationFrame(updateReviews), { passive: true });
reviewTrack.addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  moveReviews(event.key === 'ArrowLeft' ? -1 : 1);
});
addEventListener('resize', () => requestAnimationFrame(updateReviews));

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
$('rating-note').textContent = `${totalRatings.toLocaleString('ru-RU')} оценка клиентов на Яндекс Картах · ${totalReviews.toLocaleString('ru-RU')} отзывов`;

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

for (const id of ['footer-social-links', 'drawer-social-links']) {
  $(id).innerHTML = socialLinks.map(([name, label, href]) =>
    `<a href="${href}" ${external}>${icon(name)}<span>${label}</span></a>`).join('');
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
menu.querySelector('.drawer-nav').addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const hash = anchor.getAttribute('href');
  const target = document.querySelector(hash);
  if (!target) return;
  event.preventDefault();
  if (menu.contains(target)) {
    target.scrollIntoView({ block: 'start', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
    target.focus({ preventScroll: true });
    return;
  }
  menu.addEventListener('close', () => {
    if (location.hash !== hash) history.pushState(null, '', hash);
    target.scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  }, { once: true });
  closeDialog(menu);
});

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
    details.dataset.expanding = String(opening);
    const animation = details.animate([{ height: from + 'px', overflow: 'clip' }, { height: to + 'px', overflow: 'clip' }], {
      duration: details.closest('.faq-list') ? 450 : 370, easing: easeOut, fill: 'both'
    });
    detailsAnimations.set(details, { animation, opening });
    animation.onfinish = () => {
      details.open = opening;
      delete details.dataset.expanding;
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
  }), { threshold: .35 });
  document.querySelectorAll('.sweep').forEach(node => observer.observe(node));
}

const dropButton = document.querySelector('.nav-drop-btn');
const dropList = $('nav-drop-list');
const setDrop = open => { dropButton.setAttribute('aria-expanded', String(open)); dropList.hidden = !open; };
dropButton.addEventListener('click', event => { event.stopPropagation(); setDrop(dropList.hidden); });
document.addEventListener('click', event => { if (!event.target.closest('.nav-drop')) setDrop(false); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !dropList.hidden) { setDrop(false); dropButton.focus(); } });
dropList.addEventListener('click', event => {
  const anchor = event.target.closest('[data-branch]');
  if (!anchor) return;
  setDrop(false);
});
if (matchMedia('(hover: hover)').matches) {
  const dropWrap = document.querySelector('.nav-drop');
  let dropTimer;
  dropWrap.addEventListener('pointerenter', () => { clearTimeout(dropTimer); setDrop(true); });
  dropWrap.addEventListener('pointerleave', () => { dropTimer = setTimeout(() => setDrop(false), 160); });
}
addEventListener('scroll', () => { if (!dropList.hidden) setDrop(false); }, { passive: true });
