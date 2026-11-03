/* Adapter for the reviewed player. The reference interaction modules remain separate from the host UI. */
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const A = window.AS;
  const plans = ['monthly', 'quarterly', 'annual', 'lifetime'];
  let syncing = false;
  function applySession(session, render) {
    if (!session || !['guest', 'free', 'plus'].includes(session.persona)) return;
    syncing = true;
    try {
      const s = A.s;
      const plan = session.persona === 'plus' && plans.includes(session.plan) ? session.plan : null;
      const email = session.persona === 'guest' ? null : session.email || s.account?.email || 'preview@soulove.test';
      const accountChanged = (s.account?.email || null) !== email;
      const planChanged = (s.account && A.active() ? A.plan()?.id : null) !== plan;
      const coins = Number(session.coins);
      const balanceChanged = Number.isFinite(coins) && coins >= 0 && s.gems !== coins;
      if (!accountChanged && !planChanged && !balanceChanged) return false;
      if (accountChanged) {
        s.account = email ? { id: email, name: email.split('@')[0], email } : null;
        s.full = []; s.unlocked = {}; s.frozen = []; s.annualCredits = 0; s.annualCreditKey = '';
      }
      if (!plan) s.membership = null;
      else if (planChanged || accountChanged) {
        const p = s.plans.find(item => item.id === plan);
        s.membership = { plan, since: Date.now(), until: plan === 'lifetime' ? null : Date.now() + p.months * 30 * 86400000, autoRenew: plan !== 'lifetime', cycle: Date.now() };
        s.annualCredits = plan === 'annual' ? 3 : 0;
        s.annualCreditKey = ''; s.monthlyKey = ''; s.monthlyUsed = 0;
      }
      if (balanceChanged) s.gems = coins;
      A.refresh(); A.save();
      if (render && window.C) window.C.render();
      return true;
    } finally { syncing = false; }
  }
  applySession({ persona: params.get('persona') || 'guest', plan: params.get('plan'), coins: Number(params.get('coins') || 0) }, false);
  const code = params.get('code');
  const drama = A.drama(code);
  if (drama) {
    const episode = Math.max(1, Math.min(drama.episodes.length, Number(params.get('episode')) || 1));
    A.s.progress[code] = { episode, time: Math.max(0, Number(params.get('time')) || 0), updated: Date.now() };
    A.save();
  }
  window.SouloveEmbed = { applySession, isSyncing: () => syncing };
})();
