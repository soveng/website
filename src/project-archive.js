const form = document.querySelector('.project-filters');
if (form) {
  const cards = [...document.querySelectorAll('.project-record')];
  const status = document.querySelector('.project-results');
  const more = document.querySelector('.project-more');
  const empty = document.querySelector('.project-empty');
  const grid = document.querySelector('.project-record-grid');
  const searchFirst = form.dataset.searchFirst === 'true';
  let linkedCard = null;
  const query = form.elements.q;
  const cohort = form.elements.cohort;
  const params = new URLSearchParams(location.search);
  query.value = params.get('q') || '';
  if (cohort) cohort.value = params.get('cohort') || '';
  const initialLimit = more ? 18 : cards.length;
  let limit = initialLimit;
  form.hidden = status.hidden = false;
  function hashCard() {
    if (!location.hash) return null;
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return null; }
    const target = document.getElementById(id);
    return target?.classList.contains('project-record') ? target : null;
  }
  function update(save = true) {
    const words = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const active = !searchFirst || words.length > 0 || Boolean(cohort?.value);
    grid.hidden = !active && !linkedCard;
    const matching = cards.filter(card => (active || card === linkedCard) && (!cohort?.value || card.dataset.cohort === cohort.value) && words.every(word => card.dataset.search.includes(word)));
    cards.forEach(card => { card.hidden = true; });
    matching.slice(0, limit).forEach(card => { card.hidden = false; });
    status.textContent = `${matching.length} ${matching.length === 1 ? 'project' : 'projects'}${matching.length > limit ? ` · Showing ${limit}` : ''}`;
    status.hidden = !active && !linkedCard;
    empty.hidden = !active || matching.length > 0;
    if (more) more.hidden = matching.length <= limit;
    if (save) {
      const url = new URL(location.href);
      if (!linkedCard && hashCard()) url.hash = '';
      for (const [key, value] of [['q', query.value.trim()], ['cohort', cohort?.value]]) value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
      history.replaceState(null, '', url);
    }
  }
  form.addEventListener('submit', event => event.preventDefault());
  function applyFilters() {
    linkedCard = null;
    limit = initialLimit;
    update();
  }
  form.addEventListener('input', applyFilters);
  form.addEventListener('reset', () => requestAnimationFrame(() => { applyFilters(); query.focus(); }));
  more?.addEventListener('click', () => {
    const firstHidden = cards.filter(c => c.hidden).find(c => (!cohort?.value || c.dataset.cohort === cohort.value) && query.value.trim().toLowerCase().split(/\s+/).every(w => c.dataset.search.includes(w)));
    limit += 18; update();
    if (firstHidden) { firstHidden.tabIndex = -1; firstHidden.focus({ preventScroll: true }); }
  });
  function revealHash() {
    const target = hashCard();
    if (target) {
      linkedCard = target; query.value = ''; if (cohort) cohort.value = ''; limit = cards.length; update(false);
      requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant', block: 'start' }));
    }
  }
  update(false); revealHash();
  window.addEventListener('hashchange', revealHash);
}
document.querySelectorAll('.project-mark img').forEach(img => {
  const fallback = () => { img.hidden = true; img.parentElement.classList.add('missing-mark'); };
  img.addEventListener('error', fallback);
  if (img.complete && !img.naturalWidth) fallback();
});
