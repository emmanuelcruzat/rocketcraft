// Makes a large element pannable and zoomable inside a smaller box.
//   drag or one finger: move      wheel, pinch, or the buttons: zoom
//   arrow keys, + - 0: the same from the keyboard
// "view" is { x, y, k } (offset and scale). Pass the same object again to reopen
// where the user left off. "focus" is the { x, y, w, h } to start on otherwise.

window.RC_PAN_ZOOM = function (box, content, { view, focus }) {
  const w = content.offsetWidth, h = content.offsetHeight, MAX = 1.6, EDGE = 24;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fitScale = () => Math.min((box.clientWidth - 2 * EDGE) / w, (box.clientHeight - 2 * EDGE) / h, 1);

  function draw() {
    // Always keep some of the content in sight.
    view.x = clamp(view.x, 120 - w * view.k, box.clientWidth - 120);
    view.y = clamp(view.y, 80 - h * view.k, box.clientHeight - 80);
    content.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;
  }
  function zoom(f, x = box.clientWidth / 2, y = box.clientHeight / 2) {
    const k = clamp(view.k * f, Math.min(fitScale(), 0.4), MAX), r = k / view.k;
    Object.assign(view, { k, x: x - (x - view.x) * r, y: y - (y - view.y) * r });
    draw();
  }
  function fit() {
    const k = fitScale();
    Object.assign(view, { k, x: (box.clientWidth - w * k) / 2, y: (box.clientHeight - h * k) / 2 });
    draw();
  }

  if (view.k === undefined) {
    const H = box.clientHeight, k = Math.min(clamp((H - 2 * EDGE) / h, 0.8, 1), (box.clientWidth - 2 * EDGE) / focus.w);
    view.k = k;
    view.x = Math.min(EDGE, box.clientWidth / 2 - (focus.x + focus.w / 2) * k);
    view.y = h * k <= H ? (H - h * k) / 2 : H / 2 - (focus.y + focus.h / 2) * k;
  }
  draw();
  new ResizeObserver(draw).observe(box);

  // ---------- Pointer ----------
  const points = new Map();
  let moved = 0;
  const local = e => { const b = box.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const spread = () => { const [a, b] = [...points.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };

  box.addEventListener("pointerdown", e => {
    if (e.button || e.target.closest("button")) return;
    if (!points.size) moved = 0;
    points.set(e.pointerId, local(e));
  });
  box.addEventListener("pointermove", e => {
    const last = points.get(e.pointerId);
    if (!last) return;
    if (e.pointerType === "mouse" && !e.buttons) return up(e); // released outside the box
    const before = points.size === 2 && spread(), now = local(e);
    points.set(e.pointerId, now);
    moved += Math.hypot(now.x - last.x, now.y - last.y);
    if (before) {
      const after = spread();
      view.x += after.x - before.x; view.y += after.y - before.y;
      zoom(after.d / before.d, after.x, after.y);
    } else if (points.size === 1) {
      view.x += now.x - last.x; view.y += now.y - last.y;
      draw();
    }
    // Capture only once it's clearly a drag, so plain clicks still reach the links.
    if (moved > 5 && !box.hasPointerCapture(e.pointerId)) { box.setPointerCapture(e.pointerId); box.classList.add("dragging"); }
  });
  const up = e => { points.delete(e.pointerId); if (!points.size) box.classList.remove("dragging"); };
  box.addEventListener("pointerup", up);
  box.addEventListener("pointercancel", up);
  box.addEventListener("dragstart", e => e.preventDefault());
  // A drag that ends on a link shouldn't open it.
  box.addEventListener("click", e => { if (moved > 5 && e.detail) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true);
  box.addEventListener("wheel", e => {
    e.preventDefault();
    const p = local(e), px = e.deltaMode ? e.deltaY * 30 : e.deltaY;
    zoom(Math.exp(-px * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y);
  }, { passive: false });

  // ---------- Buttons and keyboard ----------
  const act = { in: () => zoom(1.25), out: () => zoom(0.8), fit };
  box.querySelectorAll("[data-zoom]").forEach(b => b.addEventListener("click", () => act[b.dataset.zoom]()));
  box.addEventListener("keydown", e => {
    const step = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (step) { view.x += step[0]; view.y += step[1]; draw(); }
    else if (e.key === "+" || e.key === "=") act.in();
    else if (e.key === "-") act.out();
    else if (e.key === "0") fit();
    else return;
    e.preventDefault();
  });
  // Tabbing to something out of sight brings it into view.
  content.addEventListener("focusin", e => {
    if (!e.target.matches(":focus-visible")) return;
    const b = box.getBoundingClientRect(), t = e.target.getBoundingClientRect();
    if (t.left < b.left || t.right > b.right) view.x += b.left + (b.width - t.width) / 2 - t.left;
    if (t.top < b.top || t.bottom > b.bottom) view.y += b.top + (b.height - t.height) / 2 - t.top;
    draw();
  });
};
