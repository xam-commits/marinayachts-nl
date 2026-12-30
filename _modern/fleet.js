/* Marina Yachts — filter on the charter and sales pages (data: /_data/*.json, made by tools/jack.py). */
(function () {
  var STEP = 21;
  /* preferred dates chosen in the filter -> message field of the enquiry forms */
  function dates() {
    var d; try { d = sessionStorage.getItem('myDates'); } catch (e) {}
    if (!d) return;
    document.querySelectorAll('textarea[name^="form_fields"]').forEach(function (t) { if (!t.value) t.value = 'Preferred dates: ' + d + '\n'; });
  }
  function opt(v, t) { return '<option value="' + v + '">' + t + '</option>'; }
  function sel(name, label, body) { return '<label class="yf-f"><span>' + label + '</span><select name="' + name + '">' + body + '</select></label>'; }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function eur(n) { return '€' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function ranges(list, f, unit) {
    return list.map(function (x, i) {
      if (i === list.length - 1) return opt(x + '-', f(x) + unit + ' and more');
      return opt(x + '-' + list[i + 1], x === 0 ? 'Up to ' + f(list[1]) + unit : f(x) + ' – ' + f(list[i + 1]) + unit);
    }).join('');
  }
  var REG = { ibiza: 'Balearics', mallorca: 'Balearics', marbella: 'Costa del Sol', cannes: 'French Riviera & Monaco', monaco: 'French Riviera & Monaco', 'st-tropez': 'French Riviera & Monaco' };
  function m(x) { return x; }
  function inside(v, r) {
    if (!r) return true;
    if (v == null) return false;
    var a = r.split('-'); return v >= +a[0] && (a[1] === '' || v < +a[1]);
  }
  function start() {
    dates();
    var root = document.getElementById('my-fleet');
    if (!root) return;
    var charter = root.dataset.kind === 'charter', form = root.querySelector('.yf'), grid = root.querySelector('.yc-grid'),
      count = root.querySelector('.yf-count'), more = root.querySelector('.yf-more');
    fetch('/_data/' + (charter ? 'charter' : 'sale') + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (all) {
      var any = opt('', 'Any'), n = {};
      if (charter) {
        all.forEach(function (x) { (x.r || []).forEach(function (r) { n[r] = (n[r] || 0) + 1; }); });
        var others = Object.keys(n).filter(function (r) { return ['Balearics', 'Costa del Sol', 'French Riviera & Monaco'].indexOf(r) < 0; }).sort();
        form.innerHTML = sel('destination', 'Destination', any +
          '<optgroup label="Spain">' + opt('ibiza', 'Ibiza') + opt('mallorca', 'Mallorca') + opt('marbella', 'Marbella') + '</optgroup>' +
          '<optgroup label="French Riviera">' + opt('cannes', 'Cannes') + opt('monaco', 'Monaco') + opt('st-tropez', 'St Tropez') + '</optgroup>' +
          '<optgroup label="Other destinations">' + others.map(function (r) { return opt(esc(r), esc(r)); }).join('') + '</optgroup>') +
          sel('price', 'Price per week', any + ranges([0, 50000, 100000, 200000, 400000, 750000], eur, '')) +
          sel('size', 'Length', any + ranges([0, 20, 30, 40, 50, 70], m, ' m')) +
          sel('guests', 'Guests', any + [4, 6, 8, 10, 12, 14, 20].map(function (g) { return opt(g, g + ' or more'); }).join('')) +
          '<label class="yf-f"><span>From</span><input type="date" name="from"></label><label class="yf-f"><span>To</span><input type="date" name="to"></label>' +
          '<button type="reset" class="yf-x">Clear</button><p class="yf-note" hidden></p>';
      } else {
        all.forEach(function (x) { if (x.s) n[x.s] = (n[x.s] || 0) + 1; });
        form.innerHTML = sel('price', 'Price', any + ranges([0, 1000000, 2500000, 5000000, 10000000, 25000000, 50000000], eur, '')) +
          sel('size', 'Length', any + ranges([0, 20, 30, 40, 50, 70], m, ' m')) +
          sel('year', 'Year', any + [2025, 2020, 2015, 2010, 2000, 1990].map(function (y) { return opt(y + '-', y + ' or newer'); }).join('') + opt('0-1990', 'Before 1990')) +
          sel('builder', 'Builder', any + Object.keys(n).sort().map(function (b) { return opt(esc(b), esc(b)); }).join('')) +
          '<button type="reset" class="yf-x">Clear</button>';
      }
      var F = form.elements, list = all, shown = 0;
      var q = new URLSearchParams(location.search);
      ['destination', 'price', 'size', 'guests', 'year', 'builder'].forEach(function (k) { if (q.get(k) && F[k]) { F[k].value = q.get(k); if (F[k].selectedIndex < 0) F[k].value = ''; } });
      function add() {
        grid.insertAdjacentHTML('beforeend', list.slice(shown, shown + STEP).map(function (x) { return '<div class="jet-listing-grid__item yc-item">' + x.h + '</div>'; }).join(''));
        shown = Math.min(shown + STEP, list.length);
        more.hidden = shown >= list.length;
      }
      function run() {
        var v = function (k) { return F[k] ? F[k].value : ''; };
        var d = v('destination'), reg = REG[d] || d;
        list = all.filter(function (x) {
          return (!d || (x.r || []).indexOf(reg) >= 0) && inside(x.w, v('price')) && inside(x.m, v('size')) &&
            (!v('guests') || (x.g || 0) >= +v('guests')) && inside(x.y ? +x.y : null, v('year')) && (!v('builder') || x.s === v('builder'));
        });
        if (d) list = list.map(function (x, i) { return [(x.r || []).length, i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (a) { return a[2]; }); // local yachts first
        grid.textContent = ''; shown = 0; add();
        count.textContent = list.length ? list.length + (list.length === 1 ? ' yacht' : ' yachts') : 'No yachts match. Try a wider range, or contact us and we will search for you.';
        if (charter) {
          var note = form.querySelector('.yf-note'), a = v('from'), b = v('to');
          if (F.to) F.to.min = a;
          note.hidden = !(a || b);
          var t = (a || '…') + ' – ' + (b || '…');
          note.innerHTML = 'We check availability for your dates with each yacht. Your dates are added to your <a href="/contact/">enquiry</a>.';
          try { if (a || b) sessionStorage.setItem('myDates', t); else sessionStorage.removeItem('myDates'); } catch (e) {}
          document.querySelectorAll('textarea[name^="form_fields"]').forEach(function (x) { if (/^Preferred dates: [^\n]*\n?$/.test(x.value)) x.value = ''; });
          dates();
        }
        var u = new URLSearchParams();
        ['destination', 'price', 'size', 'guests', 'year', 'builder'].forEach(function (k) { if (v(k)) u.set(k, v(k)); });
        history.replaceState(history.state, '', location.pathname + (u.toString() ? '?' + u : '') + location.hash);
      }
      form.addEventListener('change', run);
      form.addEventListener('reset', function () { setTimeout(run, 0); });
      more.querySelector('button').addEventListener('click', add);
      run();
      if (location.search && q.get('destination')) setTimeout(function () { root.scrollIntoView({ block: 'start' }); }, 300);
    }).catch(function () { more.hidden = true; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
