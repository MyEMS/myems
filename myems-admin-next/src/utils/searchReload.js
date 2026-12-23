/**
 * Re-run the active search when a keyword is still in the box; otherwise
 * reload the full list. Search helpers that debounce should expose an
 * immediate variant for this path.
 */
export function reloadKeepingSearch(keyword, loadAll, searchNow) {
  const value = String(keyword || '').trim();
  if (value) {
    searchNow(value);
    return;
  }
  loadAll();
}

/**
 * Ignore stale list/search responses when a later request has already started.
 */
export function createLatestGate() {
  let seq = 0;
  return {
    next() {
      seq += 1;
      return seq;
    },
    isCurrent(id) {
      return id === seq;
    }
  };
}
