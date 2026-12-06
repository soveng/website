const menu = document.querySelector('#site-menu');
const trigger = document.querySelector('button.nav-more');

const nav = document.querySelector('.nav');
const applicationBanner = document.querySelector('.application-banner');
if (nav && applicationBanner) {
  const updateNavColor = () => {
    const banner = applicationBanner.getBoundingClientRect();
    const header = nav.getBoundingClientRect();
    const center = header.top + header.height / 2;
    nav.classList.toggle('over-application', banner.top <= center && banner.bottom > center);
  };
  window.addEventListener('scroll', updateNavColor, { passive: true });
  window.addEventListener('resize', updateNavColor);
  window.addEventListener('load', updateNavColor);
  updateNavColor();
}

if (menu && trigger) {
  trigger.hidden = false;
  document.querySelector('.nav-menu-fallback').hidden = true;
  trigger.addEventListener('click', () => {
    menu.showModal();
    trigger.setAttribute('aria-expanded', 'true');
  });
  menu.querySelector('.site-menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => {
    trigger.setAttribute('aria-expanded', 'false');
  });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => menu.close()));
}
