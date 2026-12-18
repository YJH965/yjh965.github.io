/* ============================================================
   林间集 · 交互脚本
   1) 桌宠入口 API（window.BlogPet）
   2) 代码块复制按钮
   3) 文章图片点击放大
   4) 搜索页
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 1. 桌宠入口：以后把组件节点传给 mount 即可替换占位宠 ---------- */
  window.BlogPet = {
    mount: function (node) {
      var mount = document.getElementById('pet-mount');
      if (!mount) return;
      mount.innerHTML = '';
      if (node) mount.appendChild(node);
    },
    hide: function () {
      var slot = document.getElementById('pet-slot');
      if (slot) slot.style.display = 'none';
    },
    show: function () {
      var slot = document.getElementById('pet-slot');
      if (slot) slot.style.display = '';
    }
  };

  var petPh = document.getElementById('petPh');
  if (petPh) {
    var bubble = document.getElementById('petBubble');
    var slot = document.getElementById('pet-slot');
    var petCfg = {};
    try { petCfg = JSON.parse((slot && slot.getAttribute('data-pet')) || '{}'); } catch (e) {}
    var petLines = (petCfg.lines && petCfg.lines.length) ? petCfg.lines : ['……'];
    var petLink = petCfg.link || '';
    var petIdx = 0;
    var petTimer = null;
    petPh.addEventListener('click', function () {
      // 配置了链接：点击直接跳转（站外链接新开标签页）
      if (petLink) {
        if (/^https?:\/\//i.test(petLink)) window.open(petLink, '_blank', 'noopener');
        else window.location.href = petLink;
        return;
      }
      // 否则轮换显示台词
      petIdx = (petIdx + 1) % petLines.length;
      bubble.textContent = petLines[petIdx];
      bubble.classList.add('show');
      clearTimeout(petTimer);
      petTimer = setTimeout(function () { bubble.classList.remove('show'); }, 3200);
    });
  }

  /* ---------- 2. 代码块复制 ---------- */
  document.querySelectorAll('.code-block').forEach(function (block) {
    var btn = block.querySelector('.code-copy');
    var code = block.querySelector('code');
    if (!btn || !code) return;
    btn.addEventListener('click', function () {
      var text = code.innerText;
      var done = function () {
        btn.textContent = '已复制';
        btn.classList.add('done');
        setTimeout(function () { btn.textContent = '复制'; btn.classList.remove('done'); }, 1800);
      };
      var fallbackCopy = function () {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  });

  /* ---------- 3. 图片点击放大 ---------- */
  var zoomImgs = document.querySelectorAll('.prose img');
  if (zoomImgs.length) {
    var lb = document.createElement('div');
    lb.className = 'lightbox';
    var lbImg = document.createElement('img');
    lbImg.alt = '';
    lb.appendChild(lbImg);
    document.body.appendChild(lb);
    var closeLb = function () { lb.classList.remove('show'); };
    zoomImgs.forEach(function (img) {
      img.addEventListener('click', function () {
        if (img.closest('a')) return;
        lbImg.src = img.currentSrc || img.src;
        lb.classList.add('show');
      });
    });
    lb.addEventListener('click', closeLb);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });
  }

  /* ---------- 4. 搜索页 ---------- */
  var input = document.getElementById('searchInput');
  if (input) {
    var resultsEl = document.getElementById('searchResults');
    var metaEl = document.getElementById('searchMeta');
    var data = null;
    var esc = function (s) {
      return String(s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    };
    var reEsc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    var mark = function (text, terms) {
      var re = new RegExp('(' + terms.map(reEsc).join('|') + ')', 'gi');
      return esc(text).replace(re, '<mark>$1</mark>');
    };

    var run = function () {
      if (!data) return;
      var q = input.value.trim().toLowerCase();
      if (!q) {
        metaEl.textContent = '输入关键词开始搜索，支持标题、标签和正文。';
        resultsEl.innerHTML = '';
        return;
      }
      var terms = q.split(/\s+/).filter(Boolean);
      var hits = [];
      data.forEach(function (item) {
        var title = item.t.toLowerCase();
        var tags = item.g.toLowerCase();
        var content = item.c.toLowerCase();
        var score = 0;
        for (var i = 0; i < terms.length; i++) {
          var t = terms[i];
          var any = false;
          if (title.indexOf(t) !== -1) { score += 10; any = true; }
          if (tags.indexOf(t) !== -1) { score += 5; any = true; }
          if (content.indexOf(t) !== -1) { score += 1; any = true; }
          if (!any) return;
        }
        hits.push({ item: item, score: score, contentLower: content });
      });
      hits.sort(function (a, b) { return b.score - a.score; });

      metaEl.textContent = hits.length
        ? '找到 ' + hits.length + ' 篇相关文章' + (hits.length > 30 ? '（显示前 30 篇）' : '')
        : '没有找到相关文章，换个关键词试试';

      resultsEl.innerHTML = hits.slice(0, 30).map(function (h) {
        var it = h.item;
        var pos = -1;
        for (var i = 0; i < terms.length; i++) {
          var p = h.contentLower.indexOf(terms[i]);
          if (p !== -1 && (pos === -1 || p < pos)) pos = p;
        }
        var snippet = it.e;
        if (pos > 30) {
          snippet = '…' + it.c.slice(Math.max(0, pos - 36), pos + 100) + '…';
        } else {
          snippet = it.c.slice(0, 130) + (it.c.length > 130 ? '…' : '');
        }
        return '<a class="card search-item" href="' + it.u + '">' +
          '<h3>' + mark(it.t, terms) + '</h3>' +
          '<div class="si-meta"><span>' + it.d + '</span>' + (it.g ? '<span>' + esc(it.g.split(',').join(' / ')) + '</span>' : '') + '</div>' +
          '<p>' + mark(snippet, terms) + '</p>' +
          '</a>';
      }).join('');
    };

    var debounce = null;
    input.addEventListener('input', function () {
      clearTimeout(debounce);
      debounce = setTimeout(run, 120);
    });

    metaEl.textContent = '正在加载搜索索引……';
    fetch('/search-index.json')
      .then(function (r) { return r.json(); })
      .then(function (json) {
        data = json;
        var params = new URLSearchParams(location.search);
        var q = params.get('q');
        if (q) { input.value = q; }
        run();
      })
      .catch(function () {
        metaEl.textContent = '搜索索引加载失败，请刷新重试。';
      });
  }

  /* ---------- 5. 评论区（Giscus / GitHub 登录）：滚到附近再加载 ---------- */
  var giscusMount = document.querySelector('.giscus[data-giscus]');
  if (giscusMount) {
    var giscusCfg = null;
    try { giscusCfg = JSON.parse(giscusMount.getAttribute('data-giscus') || 'null'); } catch (e) { giscusCfg = null; }
    if (giscusCfg && giscusCfg.repo && giscusCfg.repoId && giscusCfg.categoryId) {
      (function (mount, cfg) {
        var started = false;

        function fallback(message) {
          if (mount.getAttribute('data-failed')) return;
          mount.setAttribute('data-failed', '1');
          while (mount.firstChild) mount.removeChild(mount.firstChild);
          var box = document.createElement('div');
          box.className = 'giscus-fallback';
          var p = document.createElement('p');
          p.textContent = message;
          box.appendChild(p);
          var a = document.createElement('a');
          a.href = 'https://github.com/' + cfg.repo + '/discussions';
          a.target = '_blank';
          a.rel = 'noopener';
          a.textContent = '到 GitHub Discussions 查看讨论 ↗';
          box.appendChild(a);
          mount.appendChild(box);
        }

        function load() {
          var s = document.createElement('script');
          s.src = cfg.src || 'https://giscus.app/client.js';
          s.async = true;
          s.crossOrigin = 'anonymous';
          s.setAttribute('data-repo', cfg.repo);
          s.setAttribute('data-repo-id', cfg.repoId);
          s.setAttribute('data-category', cfg.category);
          s.setAttribute('data-category-id', cfg.categoryId);
          s.setAttribute('data-mapping', cfg.mapping || 'pathname');
          s.setAttribute('data-strict', '0');
          s.setAttribute('data-reactions-enabled', cfg.reactionsEnabled === false ? '0' : '1');
          s.setAttribute('data-emit-metadata', '0');
          s.setAttribute('data-input-position', cfg.inputPosition === 'bottom' ? 'bottom' : 'top');
          s.setAttribute('data-theme', cfg.theme || 'light');
          s.setAttribute('data-lang', cfg.lang || 'zh-CN');
          s.setAttribute('data-loading', 'lazy');
          s.addEventListener('error', function () {
            fallback('评论组件加载失败，可能是网络无法访问 giscus.app。');
          });
          document.body.appendChild(s);

          var tries = 0;
          var timer = setInterval(function () {
            if (mount.querySelector('iframe.giscus-frame')) { clearInterval(timer); return; }
            tries++;
            if (tries >= 16) {
              clearInterval(timer);
              if (!mount.querySelector('iframe')) fallback('评论组件没有加载出来，请检查网络后刷新重试。');
            }
          }, 500);
        }

        function start() {
          if (started) return;
          started = true;
          load();
        }

        if ('IntersectionObserver' in window) {
          var io = new IntersectionObserver(function (entries) {
            for (var i = 0; i < entries.length; i++) {
              if (entries[i].isIntersecting) { io.disconnect(); start(); break; }
            }
          }, { rootMargin: '300px 0px' });
          io.observe(mount);
        } else {
          setTimeout(start, 1200);
        }
      })(giscusMount, giscusCfg);
    }
  }
})();
