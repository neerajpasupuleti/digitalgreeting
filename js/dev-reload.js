/* Dev-only live reload for local / LAN previews (e.g. testing on a phone).
   Only runs when the page is opened from localhost or a private LAN address,
   so the production deploy is completely unaffected. Add ?noreload to disable. */
(function () {
  'use strict';

  var host = location.hostname;
  var isLocal =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '' ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);

  if (!isLocal || /[?&]noreload\b/.test(location.search)) return;

  /* Force-bust same-origin CSS/JS so a reload always shows the file on disk,
     even when a version query wasn't bumped. Runs before the deferred app
     scripts execute (this file is loaded without `defer`). */
  var stamp = String(Date.now());
  function bust(value) {
    try {
      var url = new URL(value, location.href);
      if (url.origin !== location.origin) return value;
      if (url.pathname.indexOf('dev-reload.js') !== -1) return value;
      url.searchParams.set('dev', stamp);
      return url.pathname + '?' + url.searchParams.toString();
    } catch (error) {
      return value;
    }
  }

  Array.prototype.forEach.call(
    document.querySelectorAll('link[rel~="stylesheet"][href]'),
    function (link) {
      link.href = bust(link.getAttribute('href'));
    }
  );

  var files = [
    'index.html',
    'css/style.css',
    'css/cinematic.css',
    'css/premium.css',
    'css/performance.css',
    'js/config.js',
    'js/app.js',
    'js/cake.js',
    'js/cinematic.js',
    'js/premium.js',
    'js/dev-reload.js'
  ];

  var signature = null;
  var polling = false;
  var reloading = false;

  function check() {
    if (polling || reloading || document.hidden) return;
    polling = true;

    var stamp = Date.now();
    var requests = files.map(function (file) {
      var url = file + (file.indexOf('?') === -1 ? '?' : '&') + 'dev=' + stamp;
      return fetch(url, { method: 'HEAD', cache: 'no-store' })
        .then(function (response) {
          return (
            file +
            '|' +
            (response.headers.get('last-modified') || '') +
            '|' +
            (response.headers.get('content-length') || '')
          );
        })
        .catch(function () {
          return file + '|?';
        });
    });

    Promise.all(requests)
      .then(function (parts) {
        polling = false;
        var next = parts.join('~');
        if (signature === null) {
          signature = next;
          return;
        }
        if (next !== signature) {
          signature = next;
          reloading = true;
          location.reload();
        }
      })
      .catch(function () {
        polling = false;
      });
  }

  setInterval(check, 1000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) check();
  });
  window.addEventListener('focus', check);
  setTimeout(check, 1200);
})();
