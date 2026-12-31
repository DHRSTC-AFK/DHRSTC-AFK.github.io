/* DHR personal site — small, dependency-free UI helpers. */
(function () {
  'use strict';

  var root = document.documentElement;
  var prefersDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function effectiveTheme() {
    return root.dataset.theme || (prefersDark && prefersDark.matches ? 'dark' : 'light');
  }

  function syncThemeLabel() {
    var dark = effectiveTheme() === 'dark';
    root.dataset.effective = dark ? 'dark' : 'light';
    var btn = document.querySelector('.theme-toggle');
    if (btn) {
      btn.setAttribute('aria-label', dark ? '切换到浅色' : '切换到深色');
      btn.setAttribute('title', dark ? '切换到浅色' : '切换到深色');
    }
  }

  function initTheme() {
    syncThemeLabel();
    var btn = document.querySelector('.theme-toggle');
    if (btn) {
      btn.addEventListener('click', function () {
        var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
        root.dataset.theme = next;
        try { localStorage.setItem('dhr-theme', next); } catch (e) {}
        syncThemeLabel();
      });
    }
    if (prefersDark) {
      var onChange = function () {
        if (!root.dataset.theme) syncThemeLabel();
      };
      if (prefersDark.addEventListener) prefersDark.addEventListener('change', onChange);
      else if (prefersDark.addListener) prefersDark.addListener(onChange);
    }
  }

  function initNav() {
    var btn = document.querySelector('.menu-toggle');
    if (!btn) return;
    function setOpen(open) {
      document.body.classList.toggle('nav-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!document.body.classList.contains('nav-open'));
    });
    document.addEventListener('click', function (e) {
      if (!document.body.classList.contains('nav-open')) return;
      if (e.target.closest('.site-nav') || e.target.closest('.menu-toggle')) return;
      setOpen(false);
    });
    document.querySelectorAll('.site-nav a').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  function initProgress() {
    var bar = document.getElementById('progress');
    if (!bar) return;
    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.width = (ratio * 100) + '%';
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  /* A tiny harmonically trapped cloud. It is a drawing, not a simulation. */
  function initTrap() {
    var canvas = document.getElementById('trap-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var particles = [];
    var warm = [];
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0, height = 0;
    var running = false;
    var frame = 0;
    var start = performance.now();

    function seeded(i) {
      var x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    }

    for (var i = 0; i < 96; i++) {
      var r = Math.pow(seeded(i + 1), 0.62) * 0.92;
      var a = seeded(i + 200) * Math.PI * 2;
      particles.push({
        r: r,
        a: a,
        speed: (seeded(i + 400) - 0.5) * 0.18,
        wobble: seeded(i + 600) * Math.PI * 2,
        drift: 0.35 + seeded(i + 800) * 0.8,
        size: 0.7 + seeded(i + 1000) * 1.8,
        alpha: 0.22 + seeded(i + 1200) * 0.58,
        tone: seeded(i + 1400) > 0.93
      });
    }
    for (var w = 0; w < 7; w++) {
      warm.push({ r: 0.18 + seeded(w + 3000) * 0.68, a: seeded(w + 3200) * Math.PI * 2, s: 0.05 + seeded(w + 3400) * 0.1 });
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame(performance.now());
    }

    function drawFrame(now) {
      var t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);
      var cx = width / 2;
      var cy = height / 2;
      var rx = width * 0.4;
      var ry = height * 0.38;

      // trap walls
      ctx.save();
      ctx.strokeStyle = 'rgba(142,216,209,0.13)';
      ctx.lineWidth = 1;
      for (var ring = 1; ring <= 3; ring++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * (ring / 3) * 1.04, ry * (ring / 3) * 1.04, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // small, slightly warm centre
      var glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(rx, ry) * 0.85);
      glow.addColorStop(0, 'rgba(216,138,92,0.18)');
      glow.addColorStop(0.45, 'rgba(103,190,182,0.08)');
      glow.addColorStop(1, 'rgba(103,190,182,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var squeeze = 0.92 + 0.07 * Math.sin(t * 0.5 + p.drift);
        var angle = p.a + t * p.speed;
        var rr = p.r * squeeze;
        var x = cx + Math.cos(angle) * rx * rr;
        var y = cy + Math.sin(angle) * ry * rr;
        var dx = x - cx, dy = y - cy;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var limit = Math.min(rx, ry) * 0.98;
        if (dist > limit) {
          x = cx + dx * limit / dist;
          y = cy + dy * limit / dist;
        }
        x += Math.sin(t * 0.7 + p.wobble) * 1.6;
        y += Math.cos(t * 0.6 + p.wobble * 1.3) * 1.6;
        var alpha = p.alpha * (0.72 + 0.28 * Math.sin(t * 1.1 + p.wobble));
        if (p.tone) {
          ctx.fillStyle = 'rgba(216,138,92,' + Math.min(1, alpha + 0.15) + ')';
        } else {
          ctx.fillStyle = 'rgba(142,216,209,' + alpha + ')';
        }
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      // a few larger, dimmer clouds
      for (var j = 0; j < particles.length; j += 11) {
        var q = particles[j];
        var a2 = q.a + t * q.speed * 0.6;
        var x2 = cx + Math.cos(a2) * rx * q.r * 0.94;
        var y2 = cy + Math.sin(a2) * ry * q.r * 0.94;
        ctx.fillStyle = 'rgba(142,216,209,0.035)';
        ctx.beginPath();
        ctx.arc(x2, y2, 9 + q.size * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // warm reference points
      for (var k = 0; k < warm.length; k++) {
        var wm = warm[k];
        var wa = wm.a + t * wm.s;
        var wx = cx + Math.cos(wa) * rx * wm.r;
        var wy = cy + Math.sin(wa) * ry * wm.r;
        ctx.fillStyle = 'rgba(216,138,92,' + (0.22 + 0.08 * Math.sin(t + k)) + ')';
        ctx.beginPath();
        ctx.arc(wx, wy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function loop(now) {
      if (!running) return;
      drawFrame(now);
      frame = requestAnimationFrame(loop);
    }

    function startLoop() {
      if (running || reduced) return;
      running = true;
      start = performance.now();
      frame = requestAnimationFrame(loop);
    }

    function stopLoop() {
      running = false;
      cancelAnimationFrame(frame);
    }

    resize();
    if (reduced) {
      drawFrame(start);
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) startLoop();
          else stopLoop();
        });
      }, { threshold: 0.05 });
      io.observe(canvas);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stopLoop();
        else if (canvas.getBoundingClientRect().bottom > 0) startLoop();
      });
      if ('ResizeObserver' in window) {
        var ro = new ResizeObserver(function () { resize(); });
        ro.observe(canvas);
      } else {
        window.addEventListener('resize', resize);
      }
    }
  }

  function initSearch() {
    var data = window.DHR_SEARCH;
    if (!Array.isArray(data)) return;
    var inputs = document.querySelectorAll('[data-search-input]');
    inputs.forEach(function (input) {
      var scope = input.getAttribute('data-search-scope') || 'all';
      var form = input.closest('[data-search]') || document;
      var results = form.querySelector('[data-search-results]');
      var defaults = form.querySelectorAll('[data-search-default]');
      if (!results) return;
      var title = results.querySelector('.search-results-title');
      var list = results.querySelector('.search-results-list');
      if (!list) {
        results.innerHTML = '<p class="search-results-title"></p><div class="search-results-list"></div>';
        title = results.querySelector('.search-results-title');
        list = results.querySelector('.search-results-list');
      }

      function normalize(s) {
        return (s || '').toString().normalize('NFKC').toLowerCase();
      }

      function excerpt(text, q) {
        var flat = (text || '').replace(/\s+/g, ' ').trim();
        if (!q) return flat.slice(0, 110) + (flat.length > 110 ? '…' : '');
        var idx = normalize(flat).indexOf(q);
        if (idx < 0) return flat.slice(0, 110) + (flat.length > 110 ? '…' : '');
        var from = Math.max(0, idx - 34);
        var to = Math.min(flat.length, idx + q.length + 74);
        return (from > 0 ? '…' : '') + flat.slice(from, to) + (to < flat.length ? '…' : '');
      }

      function render(q) {
        var query = normalize(q).trim();
        var pool = data.filter(function (item) {
          return scope === 'all' || item.vault === scope;
        });
        if (!query) {
          results.classList.remove('is-visible');
          defaults.forEach(function (el) { el.hidden = false; });
          list.innerHTML = '';
          if (title) title.textContent = '';
          return;
        }
        defaults.forEach(function (el) { el.hidden = true; });
        var hits = pool.filter(function (item) {
          return normalize(item.title).indexOf(query) >= 0 ||
            normalize(item.description).indexOf(query) >= 0 ||
            normalize(item.tags.join(' ')).indexOf(query) >= 0 ||
            normalize(item.text).indexOf(query) >= 0 ||
            normalize(item.vault_title).indexOf(query) >= 0;
        });
        results.classList.add('is-visible');
        if (title) title.textContent = hits.length ? '找到 ' + hits.length + ' 篇' : '没有找到';
        if (!hits.length) {
          list.innerHTML = '<p class="search-empty">换个关键词试试，或者把范围放宽一点。</p>';
          return;
        }
        list.innerHTML = hits.slice(0, 30).map(function (item) {
          return '<a class="search-result" href="' + (window.DHR_ROOT || '') + item.url + '">' +
            '<span class="search-meta">' + escapeHtml(item.vault_title) + (item.slug ? ' · ' + escapeHtml(item.slug) : '') + '</span>' +
            '<h4>' + escapeHtml(item.title) + '</h4>' +
            '<p>' + escapeHtml(excerpt(item.text || item.description, query)) + '</p>' +
            '</a>';
        }).join('');
      }

      input.addEventListener('input', function () { render(input.value); });
      input.addEventListener('search', function () { render(input.value); });
      if (input.value) render(input.value);
    });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initGraph() {
    document.querySelectorAll('.graph-wrap').forEach(function (wrap) {
      var nodes = wrap.querySelectorAll('.graph-node');
      var lines = wrap.querySelectorAll('.graph-line');
      function clear() {
        nodes.forEach(function (n) { n.classList.remove('is-dim'); });
        lines.forEach(function (l) { l.classList.remove('is-active'); });
      }
      nodes.forEach(function (node) {
        var id = node.getAttribute('data-note');
        node.addEventListener('mouseenter', function () {
          clear();
          var connected = {};
          connected[id] = true;
          lines.forEach(function (line) {
            if (line.getAttribute('data-a') === id || line.getAttribute('data-b') === id) {
              line.classList.add('is-active');
              connected[line.getAttribute('data-a')] = true;
              connected[line.getAttribute('data-b')] = true;
            }
          });
          nodes.forEach(function (n) {
            if (!connected[n.getAttribute('data-note')]) n.classList.add('is-dim');
          });
        });
        node.addEventListener('mouseleave', clear);
        node.addEventListener('focus', function () {
          node.dispatchEvent(new Event('mouseenter'));
        });
        node.addEventListener('blur', clear);
      });
    });
  }

  function initLightbox() {
    var images = document.querySelectorAll('.prose img, .teaching-figures img, .teaching-hero img');
    if (!images.length) return;
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', '图片预览');
    box.innerHTML = '<button class="lightbox-close" type="button" aria-label="关闭">×</button><img alt="">';
    document.body.appendChild(box);
    var img = box.querySelector('img');
    var close = box.querySelector('.lightbox-close');
    function open(src, alt) {
      img.src = src;
      img.alt = alt || '';
      box.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }
    function shut() {
      box.classList.remove('is-open');
      document.body.style.overflow = '';
      img.removeAttribute('src');
    }
    images.forEach(function (el) {
      if (el.closest('a')) return;
      el.addEventListener('click', function () {
        open(el.currentSrc || el.src, el.alt);
      });
    });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target === close) shut();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') shut();
    });
  }

  function init() {
    initTheme();
    initNav();
    initProgress();
    initTrap();
    initSearch();
    initGraph();
    initLightbox();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
