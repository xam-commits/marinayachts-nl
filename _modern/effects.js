/* Marina Yachts — effects layer.
   Intro curtain, hero word reveal + parallax, gold scroll progress, scroll reveals,
   3D tilt cards with glare, magnetic buttons
   and a cursor ring. Off for prefers-reduced-motion; nothing here hides content
   unless this script is running. */
(function () {
  var html = document.documentElement;
  if (!html.classList.contains('my-fx')) return; // reduced motion: head script did not opt in
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var small = innerWidth < 768;
  var EXCL = 'header, .elementor-location-header, .elementor-location-popup, .cmplz-cookiebanner, #cmplz-manage-consent';

  function raf(fn) { var q = false; return function () { if (!q) { q = true; requestAnimationFrame(function () { q = false; fn(); }); } }; }

  /* ---------- intro ---------- */
  var introDone;
  var introReady = new Promise(function (r) { introDone = r; });
  function intro() {
    if (!html.classList.contains('my-intro-on')) { introDone(); return; }
    try { sessionStorage.setItem('myIntro', '1'); } catch (e) {}
    var logo = document.querySelector('header img, .elementor-location-header img');
    var el = document.createElement('div');
    el.className = 'my-intro';
    el.innerHTML = '<div class="my-intro__inner">' + (logo ? '<img alt="" src="' + logo.currentSrc + '">' : '') +
      '<div class="my-intro__bar"><i></i></div></div>';
    document.body.appendChild(el);
    html.classList.remove('my-intro-on');
    setTimeout(function () {
      el.classList.add('my-out');
      setTimeout(introDone, 250);
      setTimeout(function () { el.remove(); }, 1000);
    }, 1350);
  }

  /* ---------- scroll progress ---------- */
  function progress() {
    var bar = document.createElement('div');
    bar.className = 'my-progress';
    document.body.appendChild(bar);
    var upd = raf(function () {
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    });
    addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', upd);
    upd();
  }

  /* ---------- hero ---------- */
  var hero = null;
  function findHero() {
    var list = document.querySelectorAll('.e-con.e-parent');
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.closest(EXCL) || e.closest('footer, [data-elementor-type=footer]')) continue;
      var r = e.getBoundingClientRect();
      if (r.height < 40) continue;
      if (r.top + scrollY > 220) return null;
      if (r.height >= innerHeight * 0.55 &&
          (e.querySelector(':scope > .elementor-background-video-container, :scope > .elementor-background-slideshow, :scope > .elementor-background-overlay') ||
           getComputedStyle(e).backgroundImage !== 'none')) return e;
    }
    return null;
  }
  function splitWords(h) {
    var idx = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'), wi = document.createElement('span');
            w.className = 'my-w'; wi.className = 'my-wi'; wi.textContent = p;
            wi.style.transitionDelay = (0.08 * idx++) + 's';
            w.appendChild(wi); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(h);
    h.classList.add('my-split');
    return idx;
  }
  function setupHero() {
    hero = findHero();
    if (!hero) return;
    hero.classList.add('my-hero');
    html.classList.add('my-has-hero');
    // the header lies over the hero: pull the hero up by exactly the header height
    var head = document.querySelector('header.elementor-location-header');
    var fit = function () {
      if (!head) return;
      hero.style.setProperty('margin-top', '');
      if (parseFloat(getComputedStyle(hero).marginTop) < 0) hero.style.setProperty('margin-top', -head.offsetHeight + 'px', 'important');
    };
    fit();
    addEventListener('resize', fit);
    addEventListener('load', fit);
    if (window.ResizeObserver && head) new ResizeObserver(fit).observe(head);
    var heads = hero.querySelectorAll('.my-display');
    var words = 0;
    heads.forEach(function (h) { words = Math.max(words, splitWords(h)); });
    var others = Array.prototype.filter.call(
      hero.querySelectorAll('.elementor-widget-text-editor, .elementor-widget-button, .elementor-widget-image, .elementor-widget-heading'),
      function (w) { return !w.querySelector('.my-split'); });
    others.forEach(function (w, i) {
      w.classList.add('my-rv');
      w.style.setProperty('--my-d', (0.35 + 0.08 * words + 0.12 * i) + 's');
    });
    introReady.then(function () {
      requestAnimationFrame(function () {
        heads.forEach(function (h) { h.classList.add('my-in'); });
        others.forEach(function (w) { w.classList.add('my-in'); });
      });
    });
    if (hero.getBoundingClientRect().height >= innerHeight * 0.8) {
      var cue = document.createElement('span');
      cue.className = 'my-scrollcue';
      hero.appendChild(cue);
    }
    var bg = hero.querySelector(':scope > .elementor-background-video-container, :scope > .elementor-background-slideshow');
    if (bg) bg.classList.add('my-hero-bg');
    var content = Array.prototype.filter.call(hero.children, function (c) {
      return !/elementor-background|my-scrollcue|elementor-shape/.test(c.className);
    });
    content.forEach(function (c) { c.classList.add('my-hero-content'); });
    var upd = raf(function () {
      var h = hero.offsetHeight || 1, p = Math.max(0, Math.min(1, scrollY / h));
      content.forEach(function (c) {
        c.style.transform = p ? 'translate3d(0,' + (p * h * 0.28).toFixed(1) + 'px,0)' : '';
        c.style.opacity = p ? Math.max(0, 1 - p * 1.4).toFixed(3) : '';
      });
      if (bg) bg.style.transform = p ? 'scale(' + (1 + p * 0.14).toFixed(4) + ')' : '';
    });
    addEventListener('scroll', upd, { passive: true });
    upd();
  }

  /* ---------- scroll reveal ---------- */
  var io = new IntersectionObserver(function (entries) {
    var vis = entries.filter(function (e) { return e.isIntersecting; })
      .sort(function (a, b) { return (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left); });
    vis.forEach(function (e, i) {
      if (!e.target.style.getPropertyValue('--my-d')) e.target.style.setProperty('--my-d', Math.min(i * 0.08, 0.48) + 's');
      show(e.target);
    });
  }, { rootMargin: '0px 0px -4% 0px', threshold: 0 });

  // Fallback next to the observer: also reveal on plain scroll events (no rAF), so content
  // can never stay hidden in throttled frames or browsers without a working observer.
  var pending = new Set(), lastChk = 0, chkTimer = 0;
  function show(el) { el.classList.add('my-in'); pending.delete(el); io.unobserve(el); }
  function checkPending() {
    lastChk = Date.now();
    var vh = innerHeight, root = document.documentElement;
    var atEnd = scrollY + vh >= root.scrollHeight - 4;
    pending.forEach(function (el) {
      var top = el.getBoundingClientRect().top;
      if (top < vh * 0.96 || (atEnd && top < vh)) show(el); // also anything already scrolled past
    });
  }
  addEventListener('scroll', function () {
    if (Date.now() - lastChk > 150) checkPending();
    clearTimeout(chkTimer); chkTimer = setTimeout(checkPending, 160);
  }, { passive: true });
  addEventListener('resize', checkPending);
  // tabs, accordions and "Load more" change the page without scrolling
  addEventListener('click', function () { setTimeout(checkPending, 80); setTimeout(checkPending, 600); }, true);

  function reveal(root) {
    var sel = '.elementor-widget, .jet-listing-grid__item';
    var list = root.matches && root.matches(sel) ? [root] : [];
    list = list.concat(Array.prototype.slice.call(root.querySelectorAll ? root.querySelectorAll(sel) : []));
    list.forEach(function (el) {
      if (el.dataset.myRv) return; el.dataset.myRv = '1';
      if (el.closest(EXCL) || (hero && hero.contains(el))) return;
      if (el.closest('.elementor-invisible, .animated')) return; // Elementor's own entrance animation
      if (el.matches('.jet-listing-grid__item')) {
        if (el.closest('.swiper, .swiper-container, .elementor-swiper, .slick-slider')) return;
      } else {
        var item = el.closest('.jet-listing-grid__item');
        if (item) return; // inside a card: the card itself animates
        if (el.querySelector('.jet-listing-grid__item') && !el.querySelector('.swiper, .swiper-container')) return; // grid: items animate
        if (el.closest('.swiper-slide') ) return;
      }
      var r = el.getBoundingClientRect();
      if (r.height === 0) return;
      if (r.top < innerHeight && r.bottom > 0 && !root.__late) return; // already on screen at load: leave it
      el.classList.add('my-rv');
      pending.add(el);
      io.observe(el);
    });
  }

  /* ---------- 3D tilt cards ---------- */
  var BOX = '.jet-engine-listing-overlay-wrap > .elementor > .e-con, :scope > .elementor > .e-con';
  function tilt(it) {
    if (!fine || it.dataset.myTilt) return; it.dataset.myTilt = '1';
    var box = it.querySelector(BOX);
    if (!box) return;
    box.classList.add('my-tilt');
    var g = document.createElement('span'); g.className = 'my-glare'; box.appendChild(g);
    var pend = null, queued = false;
    it.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      pend = e;
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        var ev = pend; pend = null;
        if (!ev) return;
        var r = box.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
        box.classList.add('my-tilting');
        box.style.transform = 'perspective(1100px) rotateX(' + ((0.5 - py) * 9).toFixed(2) + 'deg) rotateY(' +
          ((px - 0.5) * 11).toFixed(2) + 'deg) translate3d(0,-6px,0) scale(1.015)';
        box.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        box.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      });
    });
    it.addEventListener('pointerleave', function () {
      pend = null;
      box.classList.remove('my-tilting');
      box.style.transform = '';
    });
  }

  /* ---------- magnetic buttons ---------- */
  function magnet(b) {
    if (!fine || b.dataset.myMag) return; b.dataset.myMag = '1';
    if (b.closest(EXCL)) return;
    b.classList.add('my-mag');
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.style.transform = 'translate3d(' + (dx * 0.22).toFixed(1) + 'px,' + (dy * 0.32).toFixed(1) + 'px,0)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  }

  /* ---------- cursor ring ---------- */
  function cursor() {
    if (!fine) return;
    var c = document.createElement('div'); c.className = 'my-cursor'; document.body.appendChild(c);
    var x = -100, y = -100, tx = -100, ty = -100, moving = false;
    function loop() {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;
      c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.3) requestAnimationFrame(loop); else moving = false;
    }
    addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      c.classList.add('my-on');
      c.classList.toggle('my-big', !!(e.target.closest && e.target.closest('a, button, .elementor-button, .jet-listing-grid__item, [role=button], input, select, textarea')));
      if (!moving) { moving = true; requestAnimationFrame(loop); }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { c.classList.remove('my-on'); });
    addEventListener('pointerdown', function () { c.classList.add('my-down'); });
    addEventListener('pointerup', function () { c.classList.remove('my-down'); });
  }

  /* ---------- start ---------- */
  function start() {
    intro();
    progress();
    setupHero();
    reveal(document);
    document.querySelectorAll('.jet-listing-grid__item').forEach(tilt);
    document.querySelectorAll('.elementor-button').forEach(magnet);
    cursor();
    new MutationObserver(function (ms) { // "Load more" and carousels add cards later
      ms.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          n.__late = true;
          reveal(n);
          if (n.matches('.jet-listing-grid__item')) tilt(n);
          n.querySelectorAll && n.querySelectorAll('.jet-listing-grid__item').forEach(tilt);
          n.querySelectorAll && n.querySelectorAll('.elementor-button').forEach(magnet);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
    // safety net: never leave something hidden that the observer missed
    setTimeout(function () {
      checkPending();
    }, 4000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
