(() => {
  'use strict';
  const KEY = 'soulove-trending-entry-v1';
  const DAY = 24 * 60 * 60 * 1000;
  window.createTrendingEntryPolicy = ({ storage, locks, now = () => Date.now() }) => {
    let checkedThisVisit = false;
    const read = () => {
      try {
        const raw = storage.getItem(KEY);
        if (raw === null) return { hasWatched: false, lastShownAt: null };
        const value = JSON.parse(raw);
        if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
        if (typeof value.hasWatched !== 'boolean' || (value.lastShownAt !== null && (!Number.isFinite(value.lastShownAt) || value.lastShownAt < 0))) return null;
        return value;
      } catch { return null; }
    };
    const write = value => {
      try { storage.setItem(KEY, JSON.stringify(value)); return true; } catch { return false; }
    };
    async function tryOpen(open) {
      if (checkedThisVisit) return false;
      checkedThisVisit = true;
      const attempt = () => {
        const previous = read(), time = now();
        if (!previous || previous.hasWatched || (previous.lastShownAt !== null && time - previous.lastShownAt < DAY)) return false;
        // Reserve within the browser lock; restore if the dialog was not rendered.
        if (!write({ ...previous, lastShownAt: time })) return false;
        try {
          if (open() === true) return true;
          write(previous);
          return false;
        } catch (error) { write(previous); throw error; }
      };
      return locks?.request ? locks.request(KEY, attempt) : attempt();
    }
    function markWatched() {
      const previous = read() || { lastShownAt: null };
      if (previous.hasWatched) return;
      write({ ...previous, hasWatched: true, watchedAt: now() });
    }
    return { tryOpen, markWatched };
  };
})();
