/* 相册站交互：主题切换 / 进度条 / 浮现 / 瀑布流渲染 / 灯箱 */
(function () {
  'use strict';

  var doc = document;

  /* ---------- 主题 ---------- */
  var themeBtn = doc.getElementById('theme-btn');
  function applyThemeClass() {
    var light = !doc.documentElement.classList.contains('dark');
    doc.documentElement.classList.toggle('light-lb', light);
  }
  applyThemeClass();
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var dark = doc.documentElement.classList.toggle('dark');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
    applyThemeClass();
  });

  /* ---------- 移动端菜单 ---------- */
  var burger = doc.getElementById('burger');
  var links = doc.getElementById('nav-links');
  if (burger && links) {
    burger.addEventListener('click', function () { links.classList.toggle('open'); });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') links.classList.remove('open');
    });
  }

  /* ---------- 进度条 ---------- */
  var progress = doc.getElementById('progress');
  function onScroll() {
    if (!progress) return;
    var h = doc.documentElement.scrollHeight - innerHeight;
    progress.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + '%';
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 首屏字母 ---------- */
  [].forEach.call(doc.querySelectorAll('.ltr'), function (el) {
    setTimeout(function () { el.classList.add('show'); }, 120 + (parseInt(el.getAttribute('data-d'), 10) || 1) * 160);
  });

  /* ---------- 滚动浮现 ---------- */
  var reveals = doc.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: .08 });
    [].forEach.call(reveals, function (el) { io.observe(el); });
  } else {
    [].forEach.call(reveals, function (el) { el.classList.add('in'); });
  }

  /* ---------- 相册数据渲染 ---------- */
  var ALBUMS = window.ALBUMS || [];
  var flat = [];   /* {albumIdx, photoIdx} 供灯箱翻页 */

  ALBUMS.forEach(function (a, ai) {
    var grid = doc.getElementById('grid-' + a.id);
    var dl = doc.getElementById('dl-' + a.id);
    var dlMeta = doc.getElementById('dl-meta-' + a.id);
    if (dl && a.zip) dl.href = a.zip;
    if (dlMeta && a.zipMB) dlMeta.textContent = 'ZIP · ' + a.zipMB + ' MB';
    if (!grid || !a.items) return;
    var frag = doc.createDocumentFragment();
    a.items.forEach(function (it, pi) {
      var cell = doc.createElement('button');
      cell.className = 'ph';
      cell.type = 'button';
      cell.setAttribute('aria-label', a.title + ' 第 ' + (pi + 1) + ' 张');
      var img = doc.createElement('img');
      img.loading = 'lazy';
      img.decoding = 'async';
      img.src = it.t;
      img.alt = a.title + ' · ' + (pi + 1);
      img.addEventListener('load', function () { img.classList.add('ld'); });
      /* OSS 加载失败时切回仓库本地图 */
      img.addEventListener('error', function () {
        if (it.tl && img.getAttribute('src') !== it.tl) img.src = it.tl;
      });
      if (it.w && it.h) img.style.aspectRatio = it.w + ' / ' + it.h;
      cell.appendChild(img);
      flat.push({ a: ai, p: pi, el: cell });
      frag.appendChild(cell);
    });
    grid.appendChild(frag);
  });

  /* ---------- 灯箱 ---------- */
  var lb = doc.getElementById('lightbox');
  var lbImg = doc.getElementById('lb-img');
  var lbCap = doc.getElementById('lb-cap-txt');
  var cur = -1;

  function itemOf(i) {
    var f = flat[i];
    return ALBUMS[f.a].items[f.p];
  }
  function show(i) {
    if (!flat.length || i < 0 || i >= flat.length) return;
    cur = i;
    var f = flat[i];
    var it = itemOf(i);
    lb.classList.remove('lb-ready');
    lbImg.setAttribute('data-fb', it.vl || '');
    lbImg.src = it.v;
    lbImg.alt = ALBUMS[f.a].title + ' · ' + (f.p + 1);
    if (lbCap) lbCap.textContent = ALBUMS[f.a].title + ' · ' + (f.p + 1) + ' / ' + ALBUMS[f.a].items.length;
    /* 同一相册内翻页；首尾相接 */
    lb.classList.toggle('lb-single', ALBUMS[f.a].items.length < 2);
    var pre = new Image();
    pre.onload = function () { if (cur === i) lb.classList.add('lb-ready'); };
    pre.onerror = function () { if (cur === i) lb.classList.add('lb-ready'); };
    pre.src = it.v;
  }
  function openLb(i) {
    if (!lb) return;
    show(i);
    lb.classList.add('open');
    lb.setAttribute('aria-hidden', 'false');
    doc.body.style.overflow = 'hidden';
  }
  function closeLb() {
    if (!lb) return;
    lb.classList.remove('open', 'lb-ready');
    lb.setAttribute('aria-hidden', 'true');
    doc.body.style.overflow = '';
    setTimeout(function () { if (!lb.classList.contains('open')) lbImg.src = ''; }, 320);
  }
  /* 翻页：只在当前相册内循环 */
  function step(d) {
    if (cur < 0) return;
    var f = flat[cur];
    var len = ALBUMS[f.a].items.length;
    var np = (f.p + d + len) % len;
    /* flat 里该相册是连续段，起点 = cur - f.p */
    show(cur - f.p + np);
  }

  flat.forEach(function (f, i) {
    f.el.addEventListener('click', function () { openLb(i); });
  });

  var lbClose = lb && lb.querySelector('.lb-close');
  var lbPrev = lb && lb.querySelector('.lb-prev');
  var lbNext = lb && lb.querySelector('.lb-next');
  /* 灯箱大图加载失败时切回仓库本地图 */
  if (lbImg) lbImg.addEventListener('error', function () {
    var fb = lbImg.getAttribute('data-fb');
    if (fb && lbImg.getAttribute('src') !== fb) lbImg.src = fb;
  });
  if (lbClose) lbClose.addEventListener('click', closeLb);
  if (lbPrev) lbPrev.addEventListener('click', function (e) { e.stopPropagation(); step(-1); });
  if (lbNext) lbNext.addEventListener('click', function (e) { e.stopPropagation(); step(1); });
  if (lb) lb.querySelector('.lb-backdrop').addEventListener('click', closeLb);

  doc.addEventListener('keydown', function (e) {
    if (!lb || !lb.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });

  /* 触屏滑动 */
  var tx = 0, ty = 0;
  addEventListener('touchstart', function (e) {
    if (!lb || !lb.classList.contains('open')) return;
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  addEventListener('touchend', function (e) {
    if (!lb || !lb.classList.contains('open')) return;
    var dx = e.changedTouches[0].clientX - tx;
    var dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* 历史返回关闭灯箱（移动端返回手势友好） */
  addEventListener('popstate', function () {
    if (lb && lb.classList.contains('open')) closeLb();
  });
})();
