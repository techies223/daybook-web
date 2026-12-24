// Touch navigation uses the current visible tab order; never changes saved data.
(() => {
  const workspace = document.getElementById('workspace');
  const main = document.getElementById('main');
  const nav = document.getElementById('nav');
  if (!workspace || !main || !nav) return;

  const isMobile = () => matchMedia('(max-width: 900px)').matches;
  function nextIndex(current, count, dx, dy, elapsed) {
    if (current < 0 || elapsed > 1100 || Math.abs(dx) < 70 ||
        Math.abs(dx) < Math.abs(dy) * 1.7) return -1;
    const result = current + (dx < 0 ? 1 : -1);
    return result >= 0 && result < count ? result : -1;
  }

  let start = null;
  main.addEventListener('touchstart', event => {
    start = null;
    if (!isMobile() || workspace.classList.contains('sidebar-open') || workspace.hidden || event.touches.length !== 1 ||
        document.querySelector('dialog[open]')) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest('input, textarea, select, button, summary, dialog, [contenteditable], [data-board-surface], [role="slider"], .workspace-chrome')) return;
    const point = event.touches[0];
    // Preserve OS/browser back gestures at the very edges.
    if (point.clientX < 24 || point.clientX > window.innerWidth - 24) return;
    if (window.getSelection()?.toString()) return;
    for (let el = target; el && el !== main; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 5 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return;
    }
    start = { id: point.identifier, x: point.clientX, y: point.clientY, time: performance.now() };
  }, {passive:true});

  main.addEventListener('touchmove', event => {
    if (!start) return;
    if (event.touches.length !== 1) { start = null; return; }
    const point = event.touches[0];
    const dx = Math.abs(point.clientX - start.x), dy = Math.abs(point.clientY - start.y);
    // Once the gesture is clearly vertical, leave normal scrolling alone.
    if (dy > 32 && dy > dx) start = null;
  }, {passive:true});
  main.addEventListener('touchcancel', () => { start = null; }, {passive:true});
  main.addEventListener('touchend', event => {
    const initial = start;
    start = null;
    if (!initial || workspace.hidden || document.querySelector('dialog[open]')) return;
    const point = Array.from(event.changedTouches).find(touch => touch.identifier === initial.id);
    if (!point || window.getSelection()?.toString()) return;
    const opened = Array.from(document.querySelectorAll('#workspace-tabs a[href^="#"]'));
    const tabs = opened.length > 1 ? opened : Array.from(nav.querySelectorAll('a[href^="#"]'));
    const current = tabs.findIndex(tab => tab.getAttribute('aria-current') === 'page');
    const next = nextIndex(current, tabs.length, point.clientX - initial.x,
      point.clientY - initial.y, performance.now() - initial.time);
    if (next !== -1) location.hash = tabs[next].getAttribute('href').slice(1);
  }, {passive:true});

  // Keep the active tab in view after swiping, clicking or changing workspace.
  function ensureActiveVisible() {
    if (!isMobile()) return;
    const link = nav.querySelector('a[aria-current="page"]');
    if (!link) return;
    const outer = nav.getBoundingClientRect(), inner = link.getBoundingClientRect();
    if (inner.left < outer.left + 4) nav.scrollLeft -= outer.left - inner.left + 8;
    if (inner.right > outer.right - 4) nav.scrollLeft += inner.right - outer.right + 8;
  }
  new MutationObserver(() => requestAnimationFrame(ensureActiveVisible))
    .observe(nav, {childList:true,subtree:true,attributes:true,attributeFilter:['aria-current']});
  window.addEventListener('hashchange', () => requestAnimationFrame(ensureActiveVisible));
})();
