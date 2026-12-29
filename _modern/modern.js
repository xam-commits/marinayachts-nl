/* Marina Yachts — modern design layer: tag elements the CSS restyles. */
(function () {
  function rgb(s) { var m = (s || '').match(/\d+(\.\d+)?/g); return m ? m.map(Number) : null; }
  function lum(c) { return c ? (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 : 1; }
  function isGold(c) { return c && c[0] > 170 && c[1] > 130 && c[1] < 190 && c[2] < 120; }
  function bgOf(el) {
    for (var e = el; e && e !== document.documentElement; e = e.parentElement) {
      var cs = getComputedStyle(e), c = rgb(cs.backgroundColor);
      if (e.querySelector(':scope > .elementor-background-video-container, :scope > .elementor-background-slideshow, :scope > .elementor-background-overlay')) return 'image';
      if (cs.backgroundImage !== 'none' && !c) return 'image';
      // Elementor paints the colour overlay of a section on ::before
      var ov = getComputedStyle(e, '::before'), oc = rgb(ov.backgroundColor);
      if (ov.content !== 'none' && ov.position === 'absolute' && oc && (oc.length < 4 ? 1 : oc[3]) * parseFloat(ov.opacity) > 0.5) return lum(oc) < 0.45 ? 'dark' : 'light';
      if (c && (c.length < 4 || c[3] > 0.5)) return lum(c) < 0.45 ? 'dark' : 'light';
      if (cs.backgroundImage !== 'none') return 'image';
    }
    return 'light';
  }
  function heading(h) {
    if (h.dataset.my) return; h.dataset.my = '1';
    if (h.closest('.jet-listing-grid__item, header, .elementor-location-header')) return;
    var cs = getComputedStyle(h), fs = parseFloat(cs.fontSize);
    if (fs < (innerWidth < 768 ? 20 : 26)) return;
    h.classList.add('my-display');
    if (fs > 30) h.style.fontSize = Math.round(fs * 0.82) + 'px';
    var col = rgb(cs.color), words = h.textContent.trim().split(/\s+/);
    var bg = bgOf(h);
    if (bg === 'light' && (isGold(col) || lum(col) > 0.7)) h.classList.add('my-on-light');
    else if (bg !== 'light' && isGold(col)) h.classList.add('my-on-dark');
    if (words.length > 1 && !/\d/.test(words[words.length - 1]) && h.childNodes.length === 1 && h.firstChild.nodeType === 3) {
      var t = h.textContent.trim(), cut = t.lastIndexOf(' ');
      h.textContent = t.slice(0, cut + 1);
      var s = document.createElement('span'); s.className = 'my-accent'; s.textContent = t.slice(cut + 1);
      h.appendChild(s);
    }
  }
  function button(b) {
    if (b.dataset.my) return; b.dataset.my = '1';
    var c = rgb(getComputedStyle(b).backgroundColor);
    if (c && (c.length < 4 || c[3] > 0.5) && lum(c) > 0.8) b.classList.add('my-btn-gold');
  }
  function card(it) {
    if (it.dataset.my) return; it.dataset.my = '1';
    var box = it.querySelector('.jet-engine-listing-overlay-wrap > .elementor > .e-con, :scope > .elementor > .e-con');
    if (box && getComputedStyle(box).backgroundImage !== 'none') box.classList.add('my-has-img');
    var f = it.querySelector('.jet-listing-dynamic-field__content');
    if (f && parseFloat(getComputedStyle(f).fontSize) >= 18 && bgOf(f) === 'light') f.classList.add('my-card-title');
  }
  function run(root) {
    (root.querySelectorAll ? root : document).querySelectorAll('.jet-listing-grid__item').forEach(card);
    (root.querySelectorAll ? root : document).querySelectorAll('.elementor-heading-title, .jet-listing-dynamic-field__content, .elementor-widget-text-editor h1, .elementor-widget-text-editor h2').forEach(heading);
    (root.querySelectorAll ? root : document).querySelectorAll('.elementor-button').forEach(button);
  }
  // safety net: Elementor's entrance animation sometimes never fires (sticky sections);
  // anything on screen for over a second must be visible
  function reveal() {
    if (!window.IntersectionObserver) { document.querySelectorAll('.elementor-invisible').forEach(function (e) { e.classList.remove('elementor-invisible'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        setTimeout(function () { en.target.classList.remove('elementor-invisible'); }, 1200);
      });
    });
    document.querySelectorAll('.elementor-invisible').forEach(function (e) { io.observe(e); });
  }
  function start() {
    run(document);
    reveal();
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) run(n); }); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  // sizes are set in px per breakpoint, so measure again when the width changes
  var lastW = innerWidth, rt = 0;
  addEventListener('resize', function () {
    if (innerWidth === lastW) return; lastW = innerWidth;
    clearTimeout(rt);
    rt = setTimeout(function () {
      document.querySelectorAll('.my-display').forEach(function (h) {
        h.style.fontSize = '';
        var fs = parseFloat(getComputedStyle(h).fontSize);
        if (fs > 30) h.style.fontSize = Math.round(fs * 0.82) + 'px';
      });
    }, 120);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
