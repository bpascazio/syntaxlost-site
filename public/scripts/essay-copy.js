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

  // A quoted heredoc delimiter keeps the shell from touching $, ` and ! inside.
  function fileCommand(pre, text) {
    var file = pre.getAttribute('data-file');
    var append = pre.hasAttribute('data-append');
    var mark = 'EOF';
    while (text.split('\n').indexOf(mark) !== -1) mark += '_';
    var slash = file.lastIndexOf('/');
    var mkdir = slash > 0 ? 'mkdir -p ' + file.slice(0, slash) + ' && ' : '';
    return (
      mkdir +
      'cat ' + (append ? '>> ' : '> ') + file + " <<'" + mark + "'\n" +
      (append ? '\n\n' : '') + text + '\n' + mark + '\n'
    );
  }

  function copyButton(label, className) {
    var btn = document.createElement('button');
    btn.className = className;
    btn.type = 'button';
    btn.textContent = label;
    btn.setAttribute('data-label', label);
    return btn;
  }

  var groups = [];
  var latest = {};

  document.querySelectorAll('.essay pre').forEach(function (pre) {
    if (pre.closest('.code')) return;
    var wrap = document.createElement('div');
    wrap.className = 'code';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    var copy = copyButton('Copy', 'copy');
    copy.setAttribute('aria-label', 'Copy code');
    var file = pre.getAttribute('data-file');
    if (!file) {
      wrap.appendChild(copy);
      return;
    }

    var group = pre.hasAttribute('data-append') && latest[file];
    if (!group) {
      group = latest[file] = [];
      groups.push(group);
    }
    var head = document.createElement('div');
    head.className = 'code-file';
    var name = document.createElement('span');
    name.className = 'code-file-name';
    name.textContent = file;
    var part = document.createElement('span');
    part.className = 'code-file-part';
    var command = copyButton('Copy as command', 'copy copy-cmd');
    command.title =
      'Copy a terminal command that ' + (group.length ? 'adds this part to ' : 'creates ') + file;
    var actions = document.createElement('span');
    actions.className = 'code-file-actions';
    actions.appendChild(copy);
    actions.appendChild(command);
    head.appendChild(name);
    head.appendChild(part);
    head.appendChild(actions);
    wrap.insertBefore(head, pre);
    group.push(part);
  });

  groups.forEach(function (group) {
    if (group.length < 2) return;
    group.forEach(function (part, i) {
      part.textContent = 'part ' + (i + 1) + ' of ' + group.length;
    });
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.essay .copy');
    if (!btn) return;
    var pre = btn.closest('.code').querySelector('pre');
    if (!pre) return;
    var isCommand = btn.classList.contains('copy-cmd');
    var text = pre.textContent || '';
    if (isCommand) text = fileCommand(pre, text);
    var label = btn.getAttribute('data-label') || 'Copy';
    var done = function (ok) {
      btn.textContent = ok ? (isCommand ? 'Copied! Paste in your terminal' : 'Copied!') : 'Press Ctrl/Cmd+C';
      btn.classList.toggle('done', ok);
      setTimeout(
        function () {
          btn.textContent = label;
          btn.classList.remove('done');
        },
        isCommand ? 2400 : 1600,
      );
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
