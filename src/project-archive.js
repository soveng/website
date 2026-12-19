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
  function update(save = true, focusMore = false) {
    const words = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const active = !searchFirst || words.length > 0 || Boolean(cohort?.value);
    grid.hidden = !active && !linkedCard;
    const selectedCohort = cohort?.value;
    let count = 0;
    let firstHidden = null;
    for (const card of cards) {
      const matches = (!selectedCohort || card.dataset.cohort === selectedCohort) && words.every(word => card.dataset.search.includes(word));
      if (focusMore && !firstHidden && card.hidden && matches) firstHidden = card;
      const included = (active || card === linkedCard) && matches;
      if (included) count++;
      const hidden = !included || count > limit;
      if (card.hidden !== hidden) card.hidden = hidden;
    }
    status.textContent = `${count} ${count === 1 ? 'project' : 'projects'}${count > limit ? ` · Showing ${limit}` : ''}`;
    status.hidden = !active && !linkedCard;
    empty.hidden = !active || count > 0;
    if (more) more.hidden = count <= limit;
    if (save) {
      const url = new URL(location.href);
      if (!linkedCard && hashCard()) url.hash = '';
      for (const [key, value] of [['q', query.value.trim()], ['cohort', cohort?.value]]) value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
      history.replaceState(null, '', url);
    }
    return firstHidden;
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
    limit += 18;
    const firstHidden = update(true, true);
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
  const fallback = () => { img.hidden = true; img.closest('.project-mark').classList.add('missing-mark'); };
  img.addEventListener('error', fallback);
  if (img.complete && !img.naturalWidth) fallback();
});
