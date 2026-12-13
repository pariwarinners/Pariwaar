// Lets the app talk to your Google Sheet from the installed app (replaces google.script.run).
(function () {
  function call(fn, args, ok, fail) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, fn === 'readBillAI' ? 90000 : 45000);
    fetch(window.APP_URL, { method: 'POST', body: JSON.stringify({ fn: fn, args: args }), signal: ctl ? ctl.signal : undefined, redirect: 'follow' })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        clearTimeout(timer);
        var j; try { j = JSON.parse(t); } catch (e) { throw new Error('NetworkError: unexpected reply'); }
        if (j.ok) ok && ok(j.data); else fail && fail(new Error(j.error || 'Something went wrong'));
      })
      .catch(function (e) {
        clearTimeout(timer);
        var m = String(e && e.message || e);
        fail && fail(new Error(/NetworkError|Failed to fetch|Load failed|abort|network/i.test(m) ? 'NetworkError: Connection failure' : m));
      });
  }
  function runner(ok, fail) {
    return new Proxy({}, {
      get: function (_, k) {
        if (k === 'withSuccessHandler') return function (f) { return runner(f, fail); };
        if (k === 'withFailureHandler') return function (f) { return runner(ok, f); };
        return function () { call(k, Array.prototype.slice.call(arguments), ok, fail); };
      }
    });
  }
  window.google = { script: { run: runner(null, null) } };
})();
