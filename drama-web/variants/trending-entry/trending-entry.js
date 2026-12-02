(() => {
  'use strict';
  // The carousel and homepage consume the same ordered Most Trending collection.
  window.createTrendingEntry = ({ getDramas, ico, esc, showModal, closeModal, openDrama }) => {
    let cleanup = null;
    function open() {
      const dramas = getDramas();
      if (!dramas.length) return;
      cleanup?.();
      let active = -1, disposed = false, settling = 0, pointer = null, suppressUntil = 0;
      let lastActivity = performance.now(), continuousFrom = null, lastAdvance = 0, lastMediaTime = 0;
      let interval = 0;
      const removers = [];
      const poster = drama => drama.nsfwPoster || drama.poster;
      showModal('<h2 id="modal-title">Most Trending Dramas</h2>' +
        '<div class="trending-entry-rail" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Most Trending Dramas">' +
        dramas.map((drama, index) => '<article class="trending-entry-slide" role="group" aria-roledescription="slide" aria-label="' + (index + 1) + ' of ' + dramas.length + '">' +
          '<a class="trending-entry-cover" href="#/watch?id=' + drama.id + '&ep=1" data-trending-index="' + index + '" aria-label="Watch ' + esc(drama.title) + ', episode 1">' +
          '<img src="' + esc(poster(drama)) + '" alt="' + esc(drama.title) + '" draggable="false">' +
          '</a></article>').join('') + '</div>' +
        '<div class="trending-entry-details"><h3 class="trending-entry-title"></h3>' +
        '<a class="btn primary trending-entry-watch" href="#/watch?id=' + dramas[0].id + '&ep=1">Watch Now</a></div>',
        { className: 'trending-entry-modal', afterClose: () => cleanup?.() });
      const modal = document.querySelector('.trending-entry-modal');
      const backdrop = modal.closest('.modal-backdrop');
      backdrop.classList.add('trending-entry-backdrop');
      const rail = modal.querySelector('.trending-entry-rail');
      const slides = [...rail.children];
      const covers = slides.map(slide => slide.querySelector('a'));
      const title = modal.querySelector('.trending-entry-title');
      const watch = modal.querySelector('.trending-entry-watch');
      const video = document.createElement('video');
      video.className = 'trending-entry-video';
      video.muted = true;
      video.defaultMuted = true;
      video.autoplay = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.setAttribute('aria-hidden', 'true');
      const mutedIndicator = document.createElement('span');
      mutedIndicator.className = 'trending-entry-muted';
      mutedIndicator.setAttribute('role', 'img');
      mutedIndicator.setAttribute('aria-label', 'Muted preview');
      mutedIndicator.innerHTML = ico('mute');
      mutedIndicator.hidden = true;
      const playFallback = document.createElement('button');
      playFallback.type = 'button';
      playFallback.className = 'trending-entry-play';
      playFallback.innerHTML = ico('play') + '<span>Play preview</span>';
      playFallback.hidden = true;
      const listen = (target, event, handler, options) => {
        target.addEventListener(event, handler, options);
        removers.push(() => target.removeEventListener(event, handler, options));
      };
      const activity = () => { lastActivity = performance.now(); };
      const interrupt = () => { continuousFrom = null; lastAdvance = 0; mutedIndicator.hidden = true; };
      const pause = () => { interrupt(); video.pause(); };
      const play = () => {
        if (disposed || document.hidden || settling || pointer) return;
        playFallback.hidden = true;
        video.play().catch(() => { if (!disposed) { playFallback.hidden = false; interrupt(); } });
      };
      function activate(index) {
        if (disposed) return;
        activity();
        if (index !== active) {
          pause();
          active = index;
          const drama = dramas[index];
          slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
          covers.forEach((cover, i) => { cover.tabIndex = i === index ? 0 : -1; });
          title.textContent = drama.title;
          watch.href = '#/watch?id=' + drama.id + '&ep=1';
          backdrop.style.setProperty('--trending-cover', 'url("' + poster(drama) + '")');
          video.poster = poster(drama);
          // Use the same episode-one demo source as the existing playback page.
          video.src = drama.video || 'project-media/video-0' + (drama.id % 3 + 1) + '.mp4';
          video.classList.toggle('is-landscape', !!drama.landscapeVideo);
          covers[index].append(video, mutedIndicator);
          slides[index].append(playFallback);
          video.currentTime = 0;
          lastMediaTime = 0;
        }
        play();
      }
      function nearestIndex() {
        const center = rail.scrollLeft + rail.clientWidth / 2;
        let nearest = 0, distance = Infinity;
        slides.forEach((slide, i) => {
          const delta = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
          if (delta < distance) { distance = delta; nearest = i; }
        });
        return nearest;
      }
      function settled() {
        clearTimeout(settling);
        settling = 0;
        if (!pointer) activate(nearestIndex());
      }
      function onScroll() {
        activity();
        suppressUntil = performance.now() + 450;
        pause();
        clearTimeout(settling);
        settling = setTimeout(settled, 180);
      }
      function select(index) {
        activity();
        const next = (index + dramas.length) % dramas.length;
        if (next === active) { play(); return; }
        pause();
        const slide = slides[next];
        rail.scrollTo({ left: slide.offsetLeft - (rail.clientWidth - slide.offsetWidth) / 2, behavior: 'instant' });
        activate(next);
        clearTimeout(settling);
        settling = setTimeout(settled, 200);
      }
      function navigate(index = active) {
        if (disposed || index < 0) return;
        const drama = dramas[index];
        closeModal();
        openDrama(drama);
      }
      listen(video, 'playing', () => {
        continuousFrom = performance.now(); lastAdvance = performance.now();
        lastMediaTime = video.currentTime; playFallback.hidden = true; mutedIndicator.hidden = false;
      });
      listen(video, 'timeupdate', () => {
        if (video.currentTime !== lastMediaTime) {
          lastMediaTime = video.currentTime; lastAdvance = performance.now();
          if (!video.paused && !video.seeking && video.readyState >= 3) {
            if (continuousFrom === null) continuousFrom = performance.now();
            mutedIndicator.hidden = false;
          }
        }
      });
      ['pause', 'waiting', 'stalled', 'seeking', 'ended', 'error'].forEach(event => listen(video, event, interrupt));
      listen(video, 'error', () => { playFallback.hidden = false; });
      listen(playFallback, 'click', event => { event.stopPropagation(); activity(); video.load(); play(); });
      listen(rail, 'scroll', onScroll, { passive: true });
      // A drag can synthesize a click on a cover or on the shared backdrop.
      // Intercept it before the site's generic modal-link/backdrop dismissal handler.
      listen(backdrop, 'click', event => {
        if (event.target.closest('.modal-close')) return;
        if (performance.now() < suppressUntil || event.target === backdrop) {
          event.preventDefault();
          event.stopPropagation();
        }
      }, true);
      listen(modal, 'click', event => {
        if (event.target.closest('.modal-close')) return;
        event.stopPropagation();
        const cover = event.target.closest('[data-trending-index]');
        if (cover) {
          event.preventDefault();
          navigate(Number(cover.dataset.trendingIndex));
        } else if (event.target.closest('.trending-entry-watch')) {
          event.preventDefault(); navigate();
        }
      });
      listen(rail, 'dragstart', event => event.preventDefault());
      listen(rail, 'pointerdown', event => {
        if (event.button !== 0) return;
        activity(); pause(); suppressUntil = 0;
        pointer = { id: event.pointerId, type: event.pointerType, x: event.clientX, y: event.clientY, left: rail.scrollLeft, moved: false };
      });
      listen(window, 'pointermove', event => {
        if (!pointer || event.pointerId !== pointer.id) return;
        const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
        if (!pointer.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          pointer.moved = true;
          if (pointer.type !== 'touch') {
            rail.classList.add('is-dragging');
            rail.setPointerCapture(event.pointerId);
          }
        }
        if (pointer.moved) {
          suppressUntil = performance.now() + 450;
          if (pointer.type !== 'touch') { event.preventDefault(); rail.scrollLeft = pointer.left - dx; }
        }
      }, { passive: false });
      const release = event => {
        if (!pointer || event.pointerId !== pointer.id) return;
        const gesture = pointer;
        const dx = event.clientX - gesture.x;
        let next = nearestIndex();
        if (gesture.moved) {
          suppressUntil = performance.now() + 450;
          if (next === active && Math.abs(dx) > 40) next = Math.max(0, Math.min(dramas.length - 1, active + (dx < 0 ? 1 : -1)));
        }
        pointer = null;
        rail.classList.remove('is-dragging');
        if (rail.hasPointerCapture(event.pointerId)) rail.releasePointerCapture(event.pointerId);
        activity();
        clearTimeout(settling);
        settling = 0;
        if (gesture.moved && gesture.type !== 'touch' && event.type !== 'pointercancel') select(next);
        else settling = setTimeout(settled, 180);
      };
      listen(window, 'pointerup', release);
      listen(window, 'pointercancel', release);
      listen(modal, 'keydown', event => {
        activity();
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault(); select(active + (event.key === 'ArrowRight' ? 1 : -1));
        }
      });
      ['pointerdown', 'pointermove', 'wheel', 'touchstart', 'focusin'].forEach(event => listen(backdrop, event, activity, { passive: true }));
      listen(document, 'visibilitychange', () => { activity(); if (document.hidden) pause(); else play(); });
      listen(window, 'blur', () => { activity(); pause(); });
      listen(window, 'focus', () => { activity(); play(); });
      interval = setInterval(() => {
        const now = performance.now();
        if (!disposed && !document.hidden && !pointer && !settling && continuousFrom !== null &&
          !video.paused && !video.seeking && !video.ended && video.readyState >= 3 &&
          now - lastAdvance < 1500 && now - lastActivity > 10000 && now - continuousFrom > 10000) navigate();
      }, 200);
      cleanup = () => {
        if (disposed) return;
        disposed = true;
        clearTimeout(settling); clearInterval(interval);
        removers.forEach(remove => remove());
        video.pause(); video.removeAttribute('src'); video.load();
        cleanup = null;
      };
      activate(0);
      return true;
    }
    return { open };
  };
})();
