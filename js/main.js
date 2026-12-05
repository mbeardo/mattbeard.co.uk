/* Draw the dividing lines in. Each visible border inside .frame (apart from buttons and the
   sticky top bar) is hidden and replaced by a line in an overlay, which sweeps left to right
   or drops top to bottom when it scrolls into view. Lines on the same row chain into one sweep
   because each starts when an imaginary pen moving across the page would reach it. */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('lines-wait')) return;

  const frame = document.querySelector('.frame');
  const SPEED_X = 2.2;   // px per ms across
  const SPEED_Y = 1.4;   // px per ms down
  const sides = ['top', 'right', 'bottom', 'left'];
  const drawn = new Set();      // "hostIndex:side" keys already drawn, kept across rebuilds
  let layer, io, touched = [], firstPass = true;

  function teardown() {
    if (io) io.disconnect();
    if (layer) layer.remove();
    touched.forEach(([el, side]) => el.style.removeProperty(`border-${side}-color`));
    touched = [];
  }

  function build() {
    teardown();
    root.classList.remove('lines-wait');   // read the real borders (no paint happens before we hide them again)

    const hosts = [frame, ...frame.querySelectorAll('*')].filter(el =>
      !el.closest('.btn') && !el.closest('.top') && !/^(SCRIPT|BR|IMG)$/.test(el.tagName));
    const fr = frame.getBoundingClientRect();
    const ox = fr.left + frame.clientLeft, oy = fr.top + frame.clientTop;
    const found = [];

    hosts.forEach((el, i) => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none') return;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      for (const side of sides) {
        const w = parseFloat(cs.getPropertyValue(`border-${side}-width`)) || 0;
        const colour = cs.getPropertyValue(`border-${side}-color`);
        if (!w || cs.getPropertyValue(`border-${side}-style`) === 'none' || colour === 'rgba(0, 0, 0, 0)') continue;
        const h = side === 'top' || side === 'bottom';
        found.push({ el, side, key: i + ':' + side, colour, vertical: !h,
          x: (side === 'right' ? r.right - w : r.left) - ox,
          y: (side === 'bottom' ? r.bottom - w : r.top) - oy,
          w: h ? r.width : w, h: h ? w : r.height });
      }
    });

    layer = document.createElement('div');
    layer.className = 'lines';
    layer.setAttribute('aria-hidden', 'true');

    for (const f of found) {
      f.el.style.setProperty(`border-${f.side}-color`, 'transparent');
      touched.push([f.el, f.side]);
      const ln = document.createElement('span');
      ln.className = 'ln' + (f.vertical ? ' v' : '');
      Object.assign(ln.style, { left: f.x + 'px', top: f.y + 'px', width: f.w + 'px', height: f.h + 'px', background: f.colour });
      const dur = f.vertical ? Math.min(Math.max(f.h / SPEED_Y, 250), f.h > innerHeight ? 1800 : 1200)
                             : Math.min(Math.max(f.w / SPEED_X, 120), 1100);
      ln.style.setProperty('--dur', dur + 'ms');
      ln.dataset.key = f.key;
      ln.dataset.x = f.x;
      ln.dataset.y = f.y;
      if (drawn.has(f.key)) ln.classList.add('on', 'now');
      layer.appendChild(ln);
    }
    frame.appendChild(layer);

    io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const ln = e.target;
        let delay = ln.dataset.x / SPEED_X;
        if (firstPass) delay += 120 + ln.dataset.y * 0.25;   // on load, let lower lines follow on
        ln.style.setProperty('--delay', Math.round(delay) + 'ms');
        ln.classList.add('on');
        drawn.add(ln.dataset.key);
        io.unobserve(ln);
      }
    }, { rootMargin: '0px' });
    layer.querySelectorAll('.ln:not(.on)').forEach(ln => io.observe(ln));
    setTimeout(() => { firstPass = false; }, 400);
  }

  // Wait for the web fonts so line positions match the final layout, but not forever.
  let started = false;
  const start = () => { if (!started) { started = true; requestAnimationFrame(build); } };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
  setTimeout(start, 1500);

  // Re-measure when the layout changes size; lines already drawn come back without animating.
  let t;
  new ResizeObserver(() => {
    if (!started) return;
    clearTimeout(t);
    t = setTimeout(() => { firstPass = false; build(); }, 120);
  }).observe(frame);
})();

// Touch screens: fade the project shots from black and white to colour as they scroll up into view.
(function () {
  var touch = matchMedia('(hover: none), (pointer: coarse)');
  var shots = [].slice.call(document.querySelectorAll('.shot img'));
  var ticking = false;
  function update() {
    ticking = false;
    if (!touch.matches) { shots.forEach(function (img) { img.style.removeProperty('--colour'); }); return; }
    var vh = window.innerHeight;
    shots.forEach(function (img) {
      var top = img.getBoundingClientRect().top;
      // 0 when the top edge reaches the bottom of the screen, 1 once its middle is about 90% of the way up
      var p = Math.min(1, Math.max(0, (vh - top) / (vh * 0.9 + img.offsetHeight * 0.5)));
      img.style.setProperty('--colour', p.toFixed(3));
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
})();
