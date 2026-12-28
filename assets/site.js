(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. 阅读进度条 ---------- */
  var bar = $('#progressBar');
  function progress() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? h.scrollTop / max : 0;
    if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
  }

  /* ---------- 2. 目录高亮（滚动监听） ---------- */
  var links = $$('.navlinks a, .drawer a');
  var secs = $$('.sec');
  function setActive(id) {
    links.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('href') === '#' + id);
    });
  }
  if ('IntersectionObserver' in window && secs.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) setActive(e.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    secs.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 3. 移动端目录抽屉 ---------- */
  var drawer = $('#drawer');
  var menuBtn = $('#menuBtn');
  function toggleDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { toggleDrawer(!drawer.classList.contains('is-open')); });
  if (drawer) {
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer || e.target.closest('a') || e.target.closest('.dclose')) toggleDrawer(false);
    });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggleDrawer(false); });

  /* ---------- 4. 章节内类目切换（05 / 06） ---------- */
  ['ch05', 'ch06'].forEach(function (id) {
    var sec = document.getElementById(id);
    if (!sec) return;
    var groups = $$(':scope > .grp', sec);
    if (groups.length < 2) return;

    var tabbar = document.createElement('div');
    tabbar.className = 'tabbar';
    tabbar.setAttribute('role', 'tablist');
    tabbar.setAttribute('aria-label', '二级类目切换');

    groups.forEach(function (g, i) {
      g.classList.add('tabpanel');
      g.id = id + '-panel-' + i;
      g.setAttribute('role', 'tabpanel');

      var name = $('.gn', g).textContent.trim();
      var meta = $('.gc', g).textContent.trim();

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tab' + (i === 0 ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-controls', g.id);
      btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      btn.innerHTML = '<span class="tn"></span><span class="tm"></span>';
      $('.tn', btn).textContent = name;
      $('.tm', btn).textContent = meta;
      btn.addEventListener('click', function () { activate(i); });
      tabbar.appendChild(btn);
    });

    groups[0].parentNode.insertBefore(tabbar, groups[0]);
    sec.classList.add('tabs-ready');

    function activate(idx) {
      groups.forEach(function (g, j) {
        g.classList.toggle('is-active', j === idx);
        tabbar.children[j].classList.toggle('is-active', j === idx);
        tabbar.children[j].setAttribute('aria-selected', j === idx ? 'true' : 'false');
      });
    }
    activate(0);
  });

  /* ---------- 5. 商品图放大 ---------- */
  var lb = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCap = $('#lbCap');
  var current = -1;

  function visibleCards() {
    return $$('.pc img').filter(function (im) { return im.offsetParent !== null; });
  }
  function captionOf(im) {
    var pc = im.closest('.pc');
    var grp = im.closest('.grp');
    var gn = grp && $('.gh .gn', grp) ? $('.gh .gn', grp).textContent.trim() : '';
    var mt = $$('.mt span', pc).map(function (s) { return s.textContent.trim(); }).join(' · ');
    return { main: gn + (mt ? ' · ' + mt : ''), sub: '点击空白处或按 Esc 关闭 · ← → 切换上一张' };
  }
  function show(idx) {
    var list = visibleCards();
    if (!list.length) return;
    current = (idx + list.length) % list.length;
    var im = list[current];
    var cap = captionOf(im);
    lbImg.src = im.currentSrc || im.src;
    lbImg.alt = im.alt || cap.main;
    lbCap.innerHTML = '<span></span><small></small>';
    $('span', lbCap).textContent = cap.main;
    $('small', lbCap).textContent = cap.sub;
  }
  function openLb(idx) {
    if (!lb) return;
    show(idx);
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeLb() {
    if (!lb) return;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  document.addEventListener('click', function (e) {
    var im = e.target.closest && e.target.closest('.pc img');
    if (im) {
      var list = visibleCards();
      openLb(list.indexOf(im));
    }
  });
  if (lb) {
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.closest('.x')) closeLb();
      if (e.target.closest('.pv')) show(current - 1);
      if (e.target.closest('.nx')) show(current + 1);
    });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
  }

  /* ---------- 6. 入场动效 ---------- */
  var revealTargets = $$('.cb, .card, .chcard, .tabpanel, .grp');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    revealTargets.forEach(function (el, i) {
      el.classList.add('rv');
      var parent = el.parentNode;
      var sibs = $$('.rv', parent);
      var k = sibs.indexOf(el);
      if (k >= 0 && k < 8) el.style.transitionDelay = (k * 55) + 'ms';
    });
    var rv = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          rv.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });
    revealTargets.forEach(function (el) { rv.observe(el); });
  }

  /* 章节进入时激活编号描边 & 柱状图生长 */
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) e.target.classList.add('in');
      });
    }, { rootMargin: '0px 0px -20% 0px', threshold: 0.01 });
    secs.forEach(function (s) { secObs.observe(s); });
  } else {
    secs.forEach(function (s) { s.classList.add('in'); });
  }

  /* ---------- 7. 返回顶部 & 滚动更新 ---------- */
  var totop = $('#totop');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      progress();
      if (totop) totop.classList.toggle('is-show', window.scrollY > 620);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  if (totop) totop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  onScroll();
})();
