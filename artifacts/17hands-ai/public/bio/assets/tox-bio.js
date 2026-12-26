// The Tox Folsom owner bio pages (/bio/kam, /bio/max). Also loaded by /bio/matt for tap tracking.

// Remove anything dated (the grand opening card and ticker) once its time has passed.
for (const el of document.querySelectorAll('[data-hide-after]')) {
  if (Date.now() > Date.parse(el.dataset.hideAfter)) el.remove();
}

// Count taps on calls to action in Umami, named by each element's data-event.
const page = location.pathname.replace(/^\/bio\//, '').replace(/\/$/, '');
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-event]');
  if (el && window.umami) window.umami.track(el.dataset.event, { page });
});
