/* 影集交互：主题 / 限高展开 / 行式网格 / 灯箱（缩放·平移·翻页） */
(function () {
  'use strict';

  var doc = document;
  var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 主题 ---------- */
  var themeBtn = doc.getElementById('theme-btn');
  function applyThemeClass() {
    var light = !doc.documentElement.classList.contains('dark');
    doc.documentElement.classList.toggle('light-lb', light);
    var meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', light ? '#FAFAF7' : '#131312');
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

  /* ---------- 首屏字 ---------- */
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
  var flat = [];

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

  /* ---------- 限高容器：超出才出现展开按钮 ---------- */
  var pill = null;
  try {
    doc.querySelectorAll('.clip[data-clip]').forEach(function (clip) {
      var btn = clip.parentElement.querySelector('.clip-toggle');
      var maxH = parseFloat(clip.getAttribute('data-clip')) || 300;
      clip.style.maxHeight = maxH + 'px';
      if (!btn) return;

      function refresh() {
        var over = clip.scrollHeight > maxH + 8;
        if (clip.classList.contains('open')) {
          btn.style.display = '';
          btn.textContent = btn.getAttribute('data-collapse') || '收起';
          clip.style.maxHeight = (clip.scrollHeight + 40) + 'px';
        } else {
          btn.textContent = btn.getAttribute('data-expand') || '展开';
          btn.style.display = over ? '' : 'none';
        }
        clip.classList.toggle('clipped', over && !clip.classList.contains('open'));
      }

      clip._refresh = refresh;
      btn.addEventListener('click', function () { toggleClip(clip); });
      if ('ResizeObserver' in window) {
        new ResizeObserver(refresh).observe(clip.firstElementChild || clip);
      }
      refresh();
      setTimeout(refresh, 1500);
    });

    /* 展开期间常驻的悬浮收起 */
    pill = doc.createElement('button');
    pill.type = 'button';
    pill.className = 'collapse-pill';
    pill.setAttribute('aria-label', '收起');
    pill.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>收起';
    doc.body.appendChild(pill);

    function syncPill() {
      pill.classList.toggle('show', !!doc.querySelector('.clip.open'));
    }

    function toggleClip(clip) {
      if (clip.classList.contains('open')) {
        clip.classList.remove('open');
        clip.style.maxHeight = (parseFloat(clip.getAttribute('data-clip')) || 300) + 'px';
      } else {
        /* 同时只展开一个 */
        doc.querySelectorAll('.clip.open').forEach(function (o) {
          o.classList.remove('open');
          o.style.maxHeight = (parseFloat(o.getAttribute('data-clip')) || 300) + 'px';
          if (o._refresh) o._refresh();
        });
        clip.classList.add('open');
        clip.style.maxHeight = (clip.scrollHeight + 40) + 'px';
      }
      if (clip._refresh) clip._refresh();
      syncPill();
    }

    pill.addEventListener('click', function () {
      var cur = doc.querySelector('.clip.open');
      if (cur) {
        var top = cur.getBoundingClientRect().top + scrollY - 96;
        cur.classList.remove('open');
        cur.style.maxHeight = (parseFloat(cur.getAttribute('data-clip')) || 300) + 'px';
        if (cur._refresh) cur._refresh();
        scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      syncPill();
    });
  } catch (e) { /* 忽略 */ }

  /* ---------- 灯箱（缩放 / 平移 / 翻页） ---------- */
  var lb = doc.getElementById('lightbox');
  var lbImg = doc.getElementById('lb-img');
  var lbCap = doc.getElementById('lb-cap-txt');
  var cur = -1;
  var scale = 1, tx = 0, ty = 0;      /* 当前变换 */
  var gesture = null;                  /* 进行中的手势 */
  var lastTap = 0, lastTapX = 0, lastTapY = 0;
  var justDragged = false;

  function isOpen() { return lb && lb.classList.contains('open'); }

  function apply(anim) {
    lbImg.classList.toggle('anim', !!anim);
    lbImg.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
  }
  function resetZoom(anim) {
    scale = 1; tx = 0; ty = 0;
    apply(anim);
  }
  function clampPan() {
    var mx = (scale - 1) * lbImg.offsetWidth / 2 + 24;
    var my = (scale - 1) * lbImg.offsetHeight / 2 + 24;
    tx = Math.max(-mx, Math.min(mx, tx));
    ty = Math.max(-my, Math.min(my, ty));
  }
  /* 以舞台坐标 (px,py) 为锚点缩放到 ns，保持该点在指针下不动 */
  function zoomAt(ns, px, py, anim) {
    if (lbImg.offsetWidth === 0) return;
    ns = Math.max(1, Math.min(4, ns));
    var bx = lbImg.offsetLeft + lbImg.offsetWidth / 2;
    var by = lbImg.offsetTop + lbImg.offsetHeight / 2;
    tx = px - bx - ns * (px - bx - tx) / scale;
    ty = py - by - ns * (py - by - ty) / scale;
    scale = ns;
    if (scale === 1) { tx = 0; ty = 0; }
    clampPan();
    apply(anim);
  }
  function stagePos(cx, cy) {
    var r = lb.getBoundingClientRect();
    return { x: cx - r.left, y: cy - r.top };
  }

  function itemOf(i) { var f = flat[i]; return ALBUMS[f.a].items[f.p]; }
  function show(i) {
    if (!flat.length || i < 0 || i >= flat.length) return;
    cur = i;
    var f = flat[i];
    var it = itemOf(i);
    lb.classList.remove('lb-ready');
    resetZoom(false);
    lbImg.setAttribute('data-fb', it.vl || '');
    lbImg.src = it.v;
    lbImg.alt = ALBUMS[f.a].title + ' · ' + (f.p + 1);
    if (lbCap) lbCap.textContent = ALBUMS[f.a].title + ' · ' + (f.p + 1) + ' / ' + ALBUMS[f.a].items.length;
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
    resetZoom(false);
    setTimeout(function () { if (!lb.classList.contains('open')) lbImg.src = ''; }, 320);
  }
  /* 只在当前相册内循环翻页 */
  function step(d) {
    if (cur < 0) return;
    var f = flat[cur];
    var len = ALBUMS[f.a].items.length;
    var np = (f.p + d + len) % len;
    show(cur - f.p + np);
  }

  flat.forEach(function (f, i) {
    f.el.addEventListener('click', function () { openLb(i); });
  });

  var lbClose = lb && lb.querySelector('.lb-close');
  var lbPrev = lb && lb.querySelector('.lb-prev');
  var lbNext = lb && lb.querySelector('.lb-next');
  if (lbClose) lbClose.addEventListener('click', closeLb);
  if (lbPrev) lbPrev.addEventListener('click', function (e) { e.stopPropagation(); step(-1); });
  if (lbNext) lbNext.addEventListener('click', function (e) { e.stopPropagation(); step(1); });
  if (lbImg) lbImg.addEventListener('error', function () {
    var fb = lbImg.getAttribute('data-fb');
    if (fb && lbImg.getAttribute('src') !== fb) lbImg.src = fb;
  });

  var backdrop = lb && lb.querySelector('.lb-backdrop');
  if (backdrop) backdrop.addEventListener('click', function () {
    if (justDragged) { justDragged = false; return; }
    closeLb();
  });

  doc.addEventListener('keydown', function (e) {
    if (!isOpen()) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if ((e.key === '+' || e.key === '=') && lbImg.offsetWidth) {
      var r = lb.getBoundingClientRect();
      var p = stagePos(r.left + r.width / 2, r.top + r.height / 2);
      zoomAt(scale * 1.35, p.x, p.y, true);
    } else if (e.key === '-' || e.key === '0') resetZoom(true);
  });

  function onBtn(target) { return !!(target && target.closest && target.closest('button')); }

  /* ----- 触摸：单指滑动翻页 / 单指拖拽平移 / 双指捏合缩放 / 双击放大 ----- */
  if (lb) lb.addEventListener('touchstart', function (e) {
    if (!isOpen() || onBtn(e.target)) return;
    if (e.touches.length === 1) {
      var t = e.touches[0];
      gesture = { type: 'one', x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY,
                  t0: Date.now(), scale0: scale, tx0: tx, ty0: ty, moved: false };
    } else if (e.touches.length === 2) {
      var a = e.touches[0], b = e.touches[1];
      var mid = stagePos((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      gesture = { type: 'pinch', d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
                  mid0: mid, scale0: scale, tx0: tx, ty0: ty };
    }
  }, { passive: true });

  if (lb) lb.addEventListener('touchmove', function (e) {
    if (!isOpen() || !gesture || onBtn(e.target)) return;
    if (gesture.type === 'pinch' && e.touches.length >= 2) {
      var a = e.touches[0], b = e.touches[1];
      var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
      var mid = stagePos((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      var ns = Math.max(1, Math.min(4, gesture.scale0 * d / gesture.d0));
      if (lbImg.offsetWidth) {
        var bx = lbImg.offsetLeft + lbImg.offsetWidth / 2;
        var by = lbImg.offsetTop + lbImg.offsetHeight / 2;
        /* 捏合起点指下的图片点保持在双手中点下 */
        var pxx = bx + (gesture.mid0.x - bx - gesture.tx0) / gesture.scale0;
        var pyy = by + (gesture.mid0.y - by - gesture.ty0) / gesture.scale0;
        scale = ns;
        tx = mid.x - bx - ns * (pxx - bx);
        ty = mid.y - by - ns * (pyy - by);
        clampPan();
        apply(false);
      }
    } else if (gesture.type === 'one' && e.touches.length === 1) {
      var t = e.touches[0];
      gesture.x = t.clientX; gesture.y = t.clientY;
      if (Math.abs(t.clientX - gesture.x0) > 8 || Math.abs(t.clientY - gesture.y0) > 8) gesture.moved = true;
      /* 已放大：单指拖拽平移 */
      if (gesture.scale0 > 1.01 && lbImg.offsetWidth) {
        tx = gesture.tx0 + (t.clientX - gesture.x0);
        ty = gesture.ty0 + (t.clientY - gesture.y0);
        clampPan();
        apply(false);
        e.preventDefault();
      }
    }
  }, { passive: false });

  if (lb) lb.addEventListener('touchend', function (e) {
    if (!isOpen() || !gesture || onBtn(e.target)) return;
    var g = gesture;
    if (e.touches.length === 0) gesture = null;
    if (g.type === 'pinch') {
      if (scale < 1.05) resetZoom(true);   /* 捏合回弹 */
      return;
    }
    if (g.type !== 'one') return;
    var dx = g.x - g.x0, dy = g.y - g.y0;
    if (g.scale0 <= 1.01 && g.moved) {
      /* 未放大时的横滑 → 翻页；缩放过程中残余双指事件不翻页 */
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) {
        step(dx < 0 ? 1 : -1);
        return;
      }
    }
    /* 轻点：双击放大 / 还原 */
    if (!g.moved && Date.now() - g.t0 < 350) {
      if (Date.now() - lastTap < 320 && Math.hypot(g.x - lastTapX, g.y - lastTapY) < 44) {
        var p = stagePos(g.x, g.y);
        if (scale > 1.01) resetZoom(true);
        else zoomAt(2.5, p.x, p.y, true);
        lastTap = 0;
      } else {
        lastTap = Date.now(); lastTapX = g.x; lastTapY = g.y;
      }
    }
    if (g.moved && g.scale0 > 1.01) justDragged = true;
  }, { passive: true });

  if (lb) lb.addEventListener('touchcancel', function () { gesture = null; }, { passive: true });

  /* ----- 桌面：滚轮缩放 / 拖拽平移 / 双击 ----- */
  if (lb) lb.addEventListener('wheel', function (e) {
    if (!isOpen() || onBtn(e.target)) return;
    e.preventDefault();
    var p = stagePos(e.clientX, e.clientY);
    zoomAt(scale * Math.exp(-e.deltaY * 0.0016), p.x, p.y, false);
  }, { passive: false });

  if (lb) lb.addEventListener('dblclick', function (e) {
    if (!isOpen() || onBtn(e.target)) return;
    var p = stagePos(e.clientX, e.clientY);
    if (scale > 1.01) resetZoom(true);
    else zoomAt(2.5, p.x, p.y, true);
  });

  if (lb) lb.addEventListener('mousedown', function (e) {
    if (!isOpen() || onBtn(e.target) || scale <= 1.01 || e.button !== 0) return;
    var sx = e.clientX, sy = e.clientY, tx0 = tx, ty0 = ty, moved = false;
    function mv(ev) {
      tx = tx0 + (ev.clientX - sx);
      ty = ty0 + (ev.clientY - sy);
      if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 5) moved = true;
      clampPan();
      apply(false);
    }
    function up() {
      removeEventListener('mousemove', mv);
      removeEventListener('mouseup', up);
      if (moved) justDragged = true;
    }
    addEventListener('mousemove', mv);
    addEventListener('mouseup', up);
  });

  /* 历史返回关闭灯箱（移动端返回手势友好） */
  addEventListener('popstate', function () { if (isOpen()) closeLb(); });
})();
