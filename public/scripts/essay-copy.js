(function () {
  document.documentElement.classList.add('js');

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }

  document.querySelectorAll('.essay pre').forEach(function (pre) {
    if (pre.closest('.code')) return;
    var wrap = document.createElement('div');
    wrap.className = 'code';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);
    var btn = document.createElement('button');
    btn.className = 'copy';
    btn.type = 'button';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', 'Copy code');
    wrap.appendChild(btn);
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.essay .copy');
    if (!btn) return;
    var code = btn.closest('.code').querySelector('code, pre');
    if (!code) return;
    var text = code.textContent || '';
    var done = function (ok) {
      btn.textContent = ok ? 'Copied!' : 'Press Ctrl/Cmd+C';
      btn.classList.toggle('done', ok);
      setTimeout(function () {
        btn.textContent = 'Copy';
        btn.classList.remove('done');
      }, 1600);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () {
          done(true);
        },
        function () {
          done(fallbackCopy(text));
        },
      );
    } else {
      done(fallbackCopy(text));
    }
  });
})();
