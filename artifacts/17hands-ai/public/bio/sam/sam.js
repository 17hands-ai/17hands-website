// Drift the loose boba at different speeds as the page scrolls. Each pearl's --k sets its speed.
const boba = document.querySelector('.boba');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let queued = false;

const drift = () => {
  queued = false;
  boba.style.setProperty('--scroll', still.matches ? 0 : Math.max(0, scrollY));
};
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(drift);
}, { passive: true });
drift();
