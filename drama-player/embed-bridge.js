/* Same-origin host bridge: account, membership, balance, progress, visibility and return path. */
(function () {
  'use strict';
  const A = window.AS, C = window.C;
  let initialized = false, active = true, resume = [];
  const post = data => window.parent.postMessage(data, location.origin);
  function publish() {
    if (!initialized || window.SouloveEmbed.isSyncing()) return;
    post({ type: 'soulove-drama-session', session: {
      email: A.s.account?.email || null,
      plan: A.s.account && A.active() ? A.plan().id : null,
      coins: A.s.gems
    } });
    if (C.ui.page === 'watch') {
      const saved = A.s.progress[C.ui.drama];
      if (saved) post({ type: 'soulove-drama-progress', code: C.ui.drama, episode: saved.episode, time: saved.time });
    }
  }
  function setActive(value) {
    if (active === value) {
      if (!value) document.querySelectorAll('video').forEach(video => video.pause());
      return;
    }
    active = value;
    if (!active) {
      resume = [...document.querySelectorAll('video')].filter(video => !video.paused);
      document.querySelectorAll('video').forEach(video => video.pause());
    } else {
      resume.filter(video => video.isConnected).forEach(video => video.play().catch(() => {}));
      resume = [];
    }
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== window.parent) return;
    if (event.data?.type === 'soulove-drama-host') {
      window.SouloveEmbed.applySession(event.data.session, initialized);
      initialized = true;
      setActive(event.data.active !== false);
      publish();
    }
    if (event.data?.type === 'soulove-drama-active') setActive(!!event.data.active);
  });
  document.addEventListener('play', event => { if (!active && event.target instanceof HTMLMediaElement) event.target.pause(); }, true);
  window.addEventListener('as-state', publish);
  window.addEventListener('pagehide', () => { C.remember(); publish(); });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-act="back-player"]');
    if (!button) return;
    event.preventDefault(); event.stopImmediatePropagation();
    C.remember(); publish(); post({ type: 'soulove-drama-back' });
  }, true);
  // Source uses Gems; the host product calls the shared balance Coins.
  function syncLabels() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      if (node.parentElement?.closest('script, style, textarea')) return;
      if (/\bGems\b/.test(node.nodeValue)) node.nodeValue = node.nodeValue.replace(/\bGems\b/g, 'Coins');
    });
    document.querySelectorAll('[aria-label]').forEach(element => {
      const label = element.getAttribute('aria-label');
      if (/\bGems\b/.test(label)) element.setAttribute('aria-label', label.replace(/\bGems\b/g, 'Coins'));
    });
  }
  let lastModal = null, modalTimer;
  function syncModal() {
    const modal = document.querySelector('#layer .sheet');
    if (modal === lastModal) return;
    lastModal = modal; clearTimeout(modalTimer);
    if (modal) modalTimer = setTimeout(() => {
      if (modal.isConnected && active) post({ type: 'soulove-drama-modal' });
    }, 350);
  }
  new MutationObserver(() => { syncLabels(); syncModal(); }).observe(document.body, { childList: true, subtree: true });
  syncLabels(); syncModal();
  post({ type: 'soulove-drama-ready' });
})();
