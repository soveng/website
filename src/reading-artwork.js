// Reserve each photo’s space offscreen. Restore the original image layout
// before it comes into view so fractional dimensions round the same way.
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    observer.unobserve(entry.target);
    entry.target.classList.add('is-near');
  }
}, { rootMargin: `${window.innerHeight * 2}px 0px` });

document.querySelectorAll('.reading-artwork').forEach(picture => observer.observe(picture));
