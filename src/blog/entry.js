const section = document.querySelector('[data-blog-activity]');
if (section) {
  let disposed = false;
  const cleanups = [];
  const observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    try {
      const {mountBlogActivity} = await import('./activity');
      if (!disposed) cleanups.push(mountBlogActivity(section));
    } catch {
      if (disposed) return;
      section.querySelectorAll('[role="status"]').forEach(el => { el.textContent = 'Nostr activity is unavailable right now.'; });
    }
  },{rootMargin:'400px'});
  observer.observe(section);
  const content = document.querySelector('.article-body');
  const candidates = content?.querySelectorAll(
    'a[href^="https://njump.me/nprofile1"], a[href^="https://njump.me/npub1"]'
  );
  const profileLinks = Array.from(candidates ?? []).filter(link => {
    const label = link.textContent?.trim() ?? '';
    return label.startsWith('npub1') || label.startsWith('nprofile1');
  });
  let profileObserver;
  if (profileLinks.length) {
    profileObserver = new IntersectionObserver(entries => {
      if (disposed || !profileObserver || !entries.some(entry => entry.isIntersecting)) return;
      profileObserver.disconnect();
      profileObserver = null;
      import('./profiles').then(({mountBlogProfiles}) => {
        if (!disposed) cleanups.push(mountBlogProfiles(profileLinks, section.dataset.profileRelays.split(' ')));
      }).catch(() => {});
    }, {rootMargin:`${window.innerHeight * 3}px 0px`});
    profileLinks.forEach(link => profileObserver.observe(link));
  }
  window.addEventListener('pagehide', (event) => {
    // Keep observers, mounts and in-flight requests alive for a bfcache return.
    if (event.persisted) return;
    disposed=true;
    observer.disconnect();
    profileObserver?.disconnect();
    cleanups.forEach(stop=>stop());
  });
}
