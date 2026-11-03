/* Homepage review demo. Watch-history persistence is simulated locally until server integration. */
(function () {
  'use strict';
  const DAY = 86400000;
  const SHELF_LIMIT = 10;
  const catalog = () => window.AS.s.dramas.filter(d => d.status === 'published');
  const ctx = () => window.C;
  const esc = value => ctx().esc(value);
  const icon = name => ctx().icon(name);
  const titles = { popular: 'Most Popular', trending: 'Top Trending', all: 'All Dramas', recent: 'Continue Watching' };
  const timestamp = value => typeof value === 'number' ? value : Date.parse(value) || 0;

  function homeState() {
    const A = window.AS, s = A.s;
    let changed = false;
    if (!s.homeDiscovery) {
      // Example publication dates only: keep them stable across reloads and the seven-day expiry.
      const now = Date.now();
      s.homeDiscovery = { publishedAt: {}, viewers: {} };
      const ages = { contract: 30, betrayal: 15, again: 8, training: 3, odyssey: 1 };
      Object.entries(ages).forEach(([code, days]) => s.homeDiscovery.publishedAt[code] = now - days * DAY);
      changed = true;
    }
    const key = s.account?.id || s.account?.email || 'guest';
    if (!s.homeDiscovery.viewers[key]) {
      s.homeDiscovery.viewers[key] = {
        lastWatchedAt: Math.max(0, ...Object.values(s.progress || {}).map(p => timestamp(p.updated))),
        openedAt: {}
      };
      changed = true;
    }
    if (changed) A.save();
    return { data: s.homeDiscovery, viewer: s.homeDiscovery.viewers[key] };
  }

  function badgeLabel(d, now = Date.now()) {
    const { data, viewer } = homeState();
    const published = timestamp(d.publishedAt ?? data.publishedAt[d.code]);
    const isNew = published > 0 && published <= now && now - published <= 7 * DAY &&
      published > viewer.lastWatchedAt && !viewer.openedAt[d.code];
    return isNew ? 'NEW' : d.ongoing ? 'Update' : '';
  }

  function openDrama(code) {
    if (!code) return;
    homeState().viewer.openedAt[code] = Date.now();
    window.AS.save();
  }

  function markWatched() {
    homeState().viewer.lastWatchedAt = Date.now();
    window.AS.save();
  }

  function collection(key, dramas = catalog()) {
    if (key === 'trending') {
      // Editorial demo order; no fabricated viewing metrics.
      const order = ['contract', 'odyssey', 'again', 'betrayal', 'training'];
      const rank = code => order.includes(code) ? order.indexOf(code) : order.length;
      return [...dramas].sort((a, b) => rank(a.code) - rank(b.code));
    }
    if (key === 'recent') return dramas.filter(d => window.AS.s.progress[d.code])
      .sort((a, b) => timestamp(window.AS.s.progress[b.code].updated) - timestamp(window.AS.s.progress[a.code].updated));
    return dramas;
  }

  function card(d, index, variant = '') {
    const progress = window.AS.s.progress[d.code];
    const ranked = variant === 'ranked', recent = variant === 'recent';
    const episode = Math.min(d.episodes.length, Math.max(1, Number(progress?.episode) || 1));
    const badge = badgeLabel(d);
    return '<a class="home-card ' + (ranked ? 'home-ranked' + (index >= 9 ? ' home-rank-double' : '') : '') + '" href="#watch/' + esc(d.code) + '/' + (recent ? episode : 1) + '" data-act="watch" data-code="' + esc(d.code) + '" draggable="false" aria-label="' + (recent ? 'Continue ' : 'Watch ') + esc(d.title) + '">' +
      (ranked ? '<span class="home-rank" aria-hidden="true">' + (index + 1) + '</span>' : '') +
      '<div class="home-card-body"><div class="home-card-art"><img src="' + esc(d.cover) + '" alt="' + esc(d.title) + '" loading="lazy" draggable="false">' +
      (badge ? '<span class="home-card-tag ' + (badge === 'NEW' ? 'is-new' : 'is-update') + '">' + badge + '</span>' : '') +
      '<span class="home-card-play" aria-hidden="true">' + icon('play') + '</span>' +
      (recent ? '<span class="home-episode">EP ' + episode + '</span>' : '') +
      '</div><h3>' + esc(d.title) + '</h3></div></a>';
  }

  function shelf(key, dramas, variant = '') {
    if (!dramas.length) return '';
    const title = titles[key];
    const showAll = key !== 'recent' && key !== 'trending';
    return '<section class="home-section ' + (variant === 'ranked' ? 'home-trending' : variant === 'recent' ? 'home-recent' : '') + '" aria-labelledby="title-' + key + '">' +
      '<div class="home-section-head"><h2 id="title-' + key + '">' + title + '</h2><div class="home-section-actions">' +
      (showAll ? '<a class="home-see-all" href="#browse/' + key + '">See all ' + icon('next') + '</a>' : '') +
      '<div class="home-rail-controls"><button data-home-rail="' + key + '" data-direction="-1" aria-label="Previous ' + title + '" disabled>' + icon('back') + '</button>' +
      '<button data-home-rail="' + key + '" data-direction="1" aria-label="Next ' + title + '" disabled>' + icon('next') + '</button></div></div></div>' +
      '<div class="home-rail ' + (variant === 'ranked' ? 'home-rank-rail' : '') + '" id="home-rail-' + key + '" role="list" aria-label="' + title + '" tabindex="0">' +
      dramas.slice(0, SHELF_LIMIT).map((d, i) => '<div class="home-rail-item" role="listitem">' + card(d, i, variant) + '</div>').join('') + '</div></section>';
  }

  function footer() {
    return '<footer class="home-footer" aria-label="Soulove information"><div class="home-footer-inner">' +
      '<div class="home-footer-intro"><a class="home-footer-brand" href="#discover" aria-label="Soulove home">Drama<span>Mates</span></a><p>Stay in the story.</p><a href="#about">About Soulove</a></div>' +
      '<div class="home-footer-columns"><section><h2>Contact</h2><p>Soulove</p><a href="#help">Help &amp; Support</a></section>' +
      '<section><h2>Legal</h2><a href="#privacy">Privacy Policy</a><a href="#terms">Terms of Service</a><a href="#cookies">Cookie Policy</a></section></div>' +
      '<p class="home-copyright">© ' + new Date().getFullYear() + ' Soulove. All rights reserved.</p></div></footer>';
  }

  function banner(dramas) {
    const banners = dramas.slice(0, 5), ui = ctx().ui;
    if (!banners.length) return '';
    ui.bannerIndex = (ui.bannerIndex || 0) % banners.length;
    // Preserve the existing banner DOM and the mobile 184px height in engagement.css.
    return '<section class="hero shorts-banner banner-carousel" aria-label="Featured dramas"><div class="banner-track" style="transform:translateX(-' + ui.bannerIndex * 100 + '%)">' + banners.map((d, i) =>
      '<button class="banner-slide ' + (i === ui.bannerIndex ? 'is-active' : '') + '" data-act="watch" data-code="' + d.code + '" aria-label="Featured: ' + esc(d.title) + '" aria-hidden="' + (i !== ui.bannerIndex) + '" tabindex="' + (i === ui.bannerIndex ? '0' : '-1') + '"><img src="' + esc(d.cover) + '" alt=""><div class="banner-shade"></div><div class="banner-slide-copy"><span>FEATURED SERIES</span><h2>' + esc(d.title) + '</h2><b>Watch now ' + icon('play') + '</b></div></button>'
    ).join('') + '</div><div class="banner-pagination">' + banners.map((d, i) =>
      '<button class="banner-dot ' + (i === ui.bannerIndex ? 'active' : '') + '" data-act="banner-dot" data-index="' + i + '" aria-label="Show banner ' + (i + 1) + '" aria-current="' + (i === ui.bannerIndex) + '"></button>'
    ).join('') + '</div><div class="banner-arrows"><button data-act="banner-prev" aria-label="Previous banner">' + icon('back') + '</button><button data-act="banner-next" aria-label="Next banner">' + icon('next') + '</button></div></section>';
  }

  function grid(dramas, variant = '') {
    return dramas.length ? '<div class="home-grid home-masonry">' + dramas.map((d, i) => card(d, i, variant)).join('') + '</div>' :
      '<div class="empty"><h2>More stories are on their way.</h2></div>';
  }

  function discover() {
    const ds = catalog();
    return '<div class="page shorts-page home-page">' +
      (ds.length ? banner(ds) : '<div class="empty"><h2>New stories are on their way.</h2></div>') +
      shelf('recent', collection('recent', ds), 'recent') + shelf('popular', ds) +
      shelf('trending', collection('trending', ds), 'ranked') + shelf('all', ds) + '</div>' + footer();
  }

  function browse() {
    const requested = location.hash.split('/')[1] || 'all';
    const key = Object.hasOwn(titles, requested) ? requested : 'all';
    return '<div class="page home-page home-collection">' + grid(collection(key), key === 'recent' ? 'recent' : key === 'trending' ? 'ranked' : '') + '</div>';
  }

  function info() {
    const about = ctx().ui.page === 'about';
    return '<div class="page narrow home-info"><div class="page-title"><h1>' + (about ? 'About Soulove' : 'Cookie Policy') + '</h1></div><div class="card"><p class="muted">' +
      (about ? 'Soulove brings short dramas and character conversations together. Discover a story, keep watching, and get to know the characters beyond the screen.' : 'Full cookie policy details will be available before launch.') +
      '</p></div></div>';
  }

  function wireWatchHistory() {
    const video = document.getElementById('episode-video');
    if (!video) return;
    let played = false, lastReport = 0;
    const report = () => { lastReport = Date.now(); markWatched(); };
    video.addEventListener('playing', () => { played = true; report(); });
    video.addEventListener('timeupdate', () => {
      if (played && !video.paused && video.currentTime > 0 && Date.now() - lastReport >= 2000) report();
    });
    video.addEventListener('pause', () => { if (played) report(); });
    if (!video.paused && video.currentTime > 0) { played = true; report(); }
    // Production: upload progress to the authenticated server; restore it on login/home entry.
    // This prototype deliberately keeps the review data local and does not simulate cross-device sync.
  }

  function wireDrag(rail) {
    let drag = null, suppressClickUntil = 0;
    const end = event => {
      if (!drag) return;
      if (drag.moved) suppressClickUntil = Date.now() + 350;
      if (rail.hasPointerCapture(event.pointerId)) rail.releasePointerCapture(event.pointerId);
      rail.classList.remove('is-dragging');
      drag = null;
    };
    rail.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button')) return;
      drag = { x: event.clientX, y: event.clientY, left: rail.scrollLeft, moved: false };
    });
    rail.addEventListener('pointermove', event => {
      if (!drag) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        drag.moved = true;
        rail.classList.add('is-dragging');
        rail.setPointerCapture(event.pointerId);
      }
      if (drag.moved) { event.preventDefault(); rail.scrollLeft = drag.left - dx; }
    });
    rail.addEventListener('pointerup', end);
    rail.addEventListener('pointercancel', end);
    rail.addEventListener('pointerleave', event => { if (drag && !drag.moved) end(event); });
    rail.addEventListener('dragstart', event => event.preventDefault());
    rail.addEventListener('click', event => {
      if (Date.now() < suppressClickUntil) { event.preventDefault(); event.stopPropagation(); }
    }, true);
  }

  let masonryObserver;
  function wireMasonry() {
    masonryObserver?.disconnect();
    const grid = document.querySelector('.home-masonry');
    if (!grid) return;
    const cards = [...grid.querySelectorAll('.home-card')];
    const measure = card => {
      const gap = innerWidth < 768 ? 21 : 25;
      card.style.gridRowEnd = 'span ' + Math.ceil(card.getBoundingClientRect().height + gap);
    };
    masonryObserver = new ResizeObserver(entries => entries.forEach(entry => measure(entry.target)));
    cards.forEach(card => {
      const image = card.querySelector('img'), art = card.querySelector('.home-card-art');
      const useIntrinsicRatio = () => {
        if (image.naturalWidth && image.naturalHeight) art.style.aspectRatio = image.naturalWidth + '/' + image.naturalHeight;
      };
      image.addEventListener('load', useIntrinsicRatio, { once: true });
      if (image.complete) useIntrinsicRatio();
      measure(card);
      masonryObserver.observe(card);
    });
  }

  let railObserver;
  function wire() {
    railObserver?.disconnect();
    wireWatchHistory();
    wireMasonry();
    const rails = [...document.querySelectorAll('.home-rail')];
    if (!rails.length) return;
    const update = rail => {
      const key = rail.id.replace('home-rail-', '');
      document.querySelectorAll('[data-home-rail="' + key + '"]').forEach(button => {
        button.disabled = Number(button.dataset.direction) < 0 ? rail.scrollLeft <= 2 : rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
      });
    };
    railObserver = new ResizeObserver(entries => entries.forEach(entry => update(entry.target)));
    rails.forEach(rail => {
      rail.addEventListener('scroll', () => update(rail), { passive: true });
      rail.addEventListener('keydown', event => {
        if (event.target !== rail || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        move(rail, event.key === 'ArrowLeft' ? -1 : 1);
      });
      wireDrag(rail);
      railObserver.observe(rail);
      update(rail);
    });
    document.querySelectorAll('[data-home-rail]').forEach(button => button.addEventListener('click', () => {
      move(document.getElementById('home-rail-' + button.dataset.homeRail), Number(button.dataset.direction));
    }));
  }
  function move(rail, direction) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollBy({ left: direction * rail.clientWidth * .85, behavior: reduced ? 'instant' : 'smooth' });
  }
  window.DMHome = { discover, browse, info, wire, openDrama, badgeLabel };
})();
