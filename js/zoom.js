// Pan and zoom for the SQL board: scroll or pinch to zoom, drag to pan, double-click to fit. Off on phones, where the page scrolls.
export function makeZoom(view, board) {
  const wide = matchMedia('(min-width:861px)'), fingers = new Map();
  let x = 0, y = 0, k = 1, touched = false;   // touched: the reader moved the board, so a window resize must not reset it
  const paint = () => { board.style.transform = wide.matches ? `translate(${x}px,${y}px) scale(${k})` : ''; };
  const LAYOUTS = ['stack', 'split', 'row'];   // three ways to arrange the panels (board.css); fit() keeps the one that shows largest
  function fit() {
    const w = view.clientWidth, h = view.clientHeight, size = () => Math.min(1.5, (w - 20) / board.offsetWidth, (h - 16) / board.offsetHeight);
    const best = (board.querySelector('.beside') ? ['row'] : LAYOUTS).map((l) => { board.dataset.layout = l; return [size(), l]; }).reduce((a, b) => (b[0] > a[0] * 1.03 ? b : a));
    board.dataset.layout = best[1]; k = best[0];
    const bw = board.offsetWidth, bh = board.offsetHeight;
    x = (w - bw * k) / 2; y = Math.max(8, (h - bh * k) / 2); touched = false; paint();
  }
  function zoom(f, cx = view.clientWidth / 2, cy = view.clientHeight / 2) {
    const n = Math.min(4, Math.max(0.3, k * f)); x = cx - (cx - x) * n / k; y = cy - (cy - y) * n / k; k = n; touched = true; paint();
  }
  const at = (e) => { const r = view.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  view.addEventListener('wheel', (e) => { if (!wide.matches) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.002)), ...at(e)); }, { passive: false });
  view.addEventListener('pointerdown', (e) => { if (!wide.matches || e.button || e.target.closest('a')) return; view.setPointerCapture(e.pointerId); fingers.set(e.pointerId, at(e)); });
  view.addEventListener('pointermove', (e) => {
    const old = fingers.get(e.pointerId); if (!old) return;
    const now = at(e), other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) { const d = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]); zoom(d(now) / (d(old) || 1), ...other); }
    else { x += now[0] - old[0]; y += now[1] - old[1]; touched = true; paint(); }
    fingers.set(e.pointerId, now);
  });
  ['pointerup', 'pointercancel'].forEach((t) => view.addEventListener(t, (e) => fingers.delete(e.pointerId)));
  view.addEventListener('dblclick', fit);
  new ResizeObserver(() => { if (touched) paint(); else fit(); }).observe(view);
  return { fit, zoom };
}
