(function () {
  document.documentElement.classList.add('js');

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.copy');
    if (!btn) return;
    var code = btn.closest('.code').querySelector('code');
    var text = code.textContent;
    var done = function (ok) {
      btn.textContent = ok ? 'Copied!' : 'Press Ctrl/Cmd+C';
      btn.classList.toggle('done', ok);
      setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1600);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); },
        function () { done(fallbackCopy(text)); });
    } else {
      done(fallbackCopy(text));
    }
  });

  // Highlight the current chapter in the sidebar.
  var links = {};
  document.querySelectorAll('.toc a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  function update() {
    var current = sections[0];
    var y = window.scrollY + window.innerHeight * 0.25;
    sections.forEach(function (s) { if (s.offsetTop <= y) current = s; });
    Object.keys(links).forEach(function (id) { links[id].classList.toggle('active', current && id === current.id); });
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();

  // Close the mobile menu after choosing a chapter.
  document.querySelectorAll('.toc-mobile a').forEach(function (a) {
    a.addEventListener('click', function () { a.closest('details').removeAttribute('open'); });
  });
})();
