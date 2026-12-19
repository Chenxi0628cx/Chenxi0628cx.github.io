(function () {
  'use strict';

  var photos = [];
  var current = 0;
  var lb = null;
  var keyBound = false;

  function caption(name) {
    return name.replace(/\.[^.]+$/, '').replace(/^[\d\s._-]+/, '').replace(/[-_]+/g, ' ');
  }

  function buildLightbox() {
    lb = document.getElementById('album-lightbox');
    if (lb) return;

    lb = document.createElement('div');
    lb.id = 'album-lightbox';
    lb.innerHTML =
      '<button class="alb-close" type="button" aria-label="关闭">&times;</button>' +
      '<button class="alb-nav alb-prev" type="button" aria-label="上一张"><i class="fas fa-angle-left"></i></button>' +
      '<img class="alb-img" alt="">' +
      '<button class="alb-nav alb-next" type="button" aria-label="下一张"><i class="fas fa-angle-right"></i></button>' +
      '<div class="alb-cap"></div>';
    document.body.appendChild(lb);

    lb.addEventListener('click', function (e) {
      if (e.target === lb) close();
    });
    lb.querySelector('.alb-close').addEventListener('click', close);
    lb.querySelector('.alb-prev').addEventListener('click', function (e) {
      e.stopPropagation();
      go(-1);
    });
    lb.querySelector('.alb-next').addEventListener('click', function (e) {
      e.stopPropagation();
      go(1);
    });

    var startX = 0;
    lb.addEventListener('touchstart', function (e) {
      startX = e.changedTouches[0].clientX;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) go(dx > 0 ? -1 : 1);
    }, { passive: true });

    if (!keyBound) {
      keyBound = true;
      document.addEventListener('keydown', function (e) {
        if (!lb.classList.contains('open')) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowLeft') go(-1);
        if (e.key === 'ArrowRight') go(1);
      });
    }
  }

  function show(i) {
    if (!photos.length) return;
    current = (i + photos.length) % photos.length;
    var img = lb.querySelector('.alb-img');
    img.src = '/photos/' + photos[current].url;
    img.alt = photos[current].name;
    lb.querySelector('.alb-cap').textContent =
      (current + 1) + ' / ' + photos.length + '　' + photos[current].name;
  }

  function open(i) {
    buildLightbox();
    show(i);
    lb.classList.add('open');
    document.body.classList.add('alb-lock');
  }

  function close() {
    if (!lb) return;
    lb.classList.remove('open');
    document.body.classList.remove('alb-lock');
  }

  function go(step) {
    show(current + step);
  }

  function render() {
    var root = document.getElementById('album');
    if (!root || root.dataset.ready === '1') return;
    root.dataset.ready = '1';

    var grid = root.querySelector('.alb-grid');
    if (!grid) return;

    fetch('manifest.json?t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (list) {
        if (!list || !list.length) {
          grid.innerHTML = '<div class="alb-empty">还没有照片<br>把图片放进 <code>source/photos/</code> 后重新生成，就会出现在这里</div>';
          return;
        }

        photos = list.map(function (name) {
          return { url: encodeURIComponent(name), name: caption(name) };
        });

        grid.innerHTML = photos.map(function (p, i) {
          return '<a class="alb-item" href="/photos/' + p.url + '" data-idx="' + i + '">' +
            '<img src="/photos/' + p.url + '" alt="' + p.name + '" loading="lazy">' +
            '<span class="alb-cap">' + p.name + '</span></a>';
        }).join('');

        grid.addEventListener('click', function (e) {
          var item = e.target.closest('.alb-item');
          if (!item) return;
          e.preventDefault();
          open(parseInt(item.dataset.idx, 10));
        });
      })
      .catch(function () {
        grid.innerHTML = '<div class="alb-empty">照片索引读取失败，请刷新页面重试</div>';
      });
  }

  document.addEventListener('DOMContentLoaded', render);
  document.addEventListener('pjax:complete', render);
  render();
})();
