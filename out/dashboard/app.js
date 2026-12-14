// Radar's page: reads window.RADAR, which main.ts writes from the same rows as board.json.
(function () {
  'use strict';
  var D = window.RADAR;
  if (!D) return;
  var root = document.getElementById('app');
  function hashVal(k) {
    var m = new RegExp('(?:^#|[&])' + k + '=([^&]+)').exec(location.hash || '');
    return m ? decodeURIComponent(m[1]) : '';
  }
  var s = {
    q: '', cat: hashVal('filter') || 'all', sort: 'rank', dir: 1,
    watch: hashVal('watch') === '1', selected: hashVal('detail') || ''
  };
  function usd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + n;
  }
  function pct(n) { return n === null || n === undefined ? 'n/a' : (n > 0 ? '+' : '') + Number(n).toFixed(1) + '%'; }
  function age(d) { return d === null || d === undefined ? 'unknown' : d >= 365 ? (d / 365).toFixed(1) + 'y' : d + 'd'; }
  function node(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === 'c') e.className = v;
      else if (k === 't') e.textContent = v;
      else if (k === 'h') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (v !== null && v !== undefined) e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var ch = arguments[i];
      if (ch === null || ch === undefined) continue;
      if (Array.isArray(ch)) ch.forEach(function (x) { if (x) e.appendChild(x); });
      else e.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
    }
    return e;
  }
  function cover() {
    var f = D.fit;
    var top = node('div', { c: 'top' },
      node('div', null, node('div', { c: 'brand', t: 'RADAR / PRE-TOKEN INTELLIGENCE' }),
        node('h1', { t: 'What the next token would be worth' }),
        node('p', { t: 'Protocols that record no token, ranked by an implied value fitted to the tokens that already trade. Every figure comes from the sealed ' + D.as_of + ' snapshot. This is our claim, not a forecast of an issue date or a make.fun endorsement.' })),
      node('div', { c: 'meta', h: 'SNAPSHOT ' + D.as_of + '<br>' + D.source.replace(/^.*?fetched /, 'FETCHED ') + '<br>FLOOR ' + usd(D.floor_usd) }));
    var ledger = node('div', { c: 'ledger' },
      node('div', null, node('b', { t: String(f.n_total) }), node('span', { t: 'protocols accounted for' })),
      node('div', null, node('b', { t: String(f.n_ranked) }), node('span', { t: 'ranked pre-token rows' })),
      node('div', null, node('b', { t: String(f.n_traded) }), node('span', { t: 'token-trading anchors' })),
      node('div', null, node('b', { t: String(f.n_setaside) }), node('span', { t: 'set aside: wrapped, staked, exchange' })));
    var ev = node('div', { c: 'evidence' },
      node('div', { h: '<b>Fitted, not named.</b> Size curve log(mcap) = ' + f.size_a + ' + ' + f.size_b + ' · log(TVL) on ' + f.n_peers + ' traded peers, Huber IRLS, R² <b>' + f.r2.toFixed(3) + '</b>; token-odds logit AUC <b>' + f.auc.toFixed(3) + '</b>, Brier <b>' + f.brier.toFixed(3) + '</b> vs a ' + f.prob_base.toFixed(3) + ' base rate; <b>' + f.n_bootstrap + '</b> deterministic resamples give each row a value range. The whole watchlist is covered, then pre-token protocols below the floor are added — the floor is not the ceiling.' }),
      node('div', { c: 'formula', t: 'OUT OF FOLD: size-curve R² ' + f.r2_oos.toFixed(3) + ', odds AUC ' + f.auc_oos.toFixed(3) + ' (5 folds, split by slug). value = exp(a + b·log TVL + category offset) × (0.45 + odds) × (1 + 0.35·clamp(7d%, −60, 120) / 100), with ' + f.n_categories + ' category intercepts. Odds use TVL, seven-day change, days tracked and category; traded tokens never enter the ranked board.' }));
    return node('div', null, top, node('div', { c: 'cover' }, node('div', null, node('h2', { t: 'One ledger, three lanes: ranked, traded, set aside' }), ev), ledger));
  }
  function controls() {
    var q = node('input', { type: 'search', placeholder: 'Find a protocol', value: s.q, oninput: function (e) { s.q = e.target.value; table(); } });
    var all = ['all'];
    D.rows.forEach(function (r) { if (r.category && all.indexOf(r.category) < 0) all.push(r.category); });
    all.sort();
    var cat = node('select', { onchange: function (e) { s.cat = e.target.value; table(); } },
      all.map(function (c) { return node('option', { value: c, t: c === 'all' ? 'All categories' : c, selected: s.cat === c ? 'selected' : null }); }));
    var sort = node('select', { onchange: function (e) { s.sort = e.target.value; table(); } },
      [['rank', 'Rank'], ['implied_value_usd', 'Implied value'], ['odds', 'Token odds'], ['change_7d', '7d change'], ['tvl_usd', 'TVL'], ['age_days', 'Days tracked']]
        .map(function (p) { return node('option', { value: p[0], t: p[1], selected: s.sort === p[0] ? 'selected' : null }); }));
    var w = node('input', { type: 'checkbox', onchange: function (e) { s.watch = e.target.checked; table(); } });
    if (s.watch) w.setAttribute('checked', 'checked');
    return node('div', { c: 'controls' },
      node('div', { c: 'field' }, node('label', { t: 'Search' }), q),
      node('div', { c: 'field' }, node('label', { t: 'Category' }), cat),
      node('div', { c: 'field' }, node('label', { t: 'Sort by' }), sort),
      node('label', { c: 'field', t: '' }, node('span', { t: 'Watchlist only' }), w),
      node('div', { c: 'count', id: 'count' }));
  }
  function rows() {
    var q = s.q.toLowerCase();
    var r = D.rows.filter(function (x) {
      if (s.watch && !x.watchlist) return false;
      if (s.cat !== 'all' && x.category !== s.cat) return false;
      if (q && (x.name + ' ' + x.slug + ' ' + (x.chains || []).join(' ') + ' ' + (x.category || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    r.sort(function (a, b) {
      var x = a[s.sort], y = b[s.sort];
      if (x === null || x === undefined) x = -Infinity;
      if (y === null || y === undefined) y = -Infinity;
      return (x === y ? a.rank - b.rank : x < y ? -1 : 1) * (s.sort === 'rank' ? 1 : -1);
    });
    return r;
  }
  function th(label, key) {
    return node('th', { c: 's', h: label + (s.sort === key ? (s.sort === 'rank' ? ' ▾' : ' ▾') : ''), onclick: function () { s.sort = key; table(); } });
  }
  function table() {
    var r = rows(), box = document.getElementById('tbody');
    if (!box) return;
    box.textContent = '';
    r.forEach(function (x) {
      var ch = (x.change_7d === null ? 'n/a' : pct(x.change_7d));
      box.appendChild(node('tr', null,
        node('td', { c: 'rank', t: String(x.rank) }),
        node('td', null, node('span', { c: 'nm', t: x.name }), x.watchlist ? node('span', { c: 'star', t: ' ✦' }) : null,
          node('div', { c: 'tag', t: (x.category || 'uncategorized') + ' · ' + (x.chains || []).slice(0, 2).join('/') })),
        node('td', { c: 'num', t: usd(x.tvl_usd) }),
        node('td', { c: 'num ' + (x.change_7d >= 0 ? 'pos' : 'neg'), t: ch }),
        node('td', { c: 'num', t: age(x.age_days) }),
        node('td', { c: 'num', t: x.odds.toFixed(3) }),
        node('td', null, node('b', { t: usd(x.implied_value_usd) }), node('div', { c: 'rng', t: usd(x.low) + ' – ' + usd(x.high) })),
        node('td', null, node('button', { t: 'Plan', onclick: function () { s.selected = x.slug; detail(); } }))));
    });
    document.getElementById('count').textContent = r.length + ' of ' + D.rows.length + ' rows';
    detail();
  }
  function detail() {
    var old = document.getElementById('drawer');
    if (old) old.remove();
    var x = null;
    D.rows.forEach(function (r) { if (r.slug === s.selected) x = r; });
    if (!x) return;
    var kv = node('div', { c: 'kv' });
    [['Implied value', usd(x.implied_value_usd)], ['80% range', usd(x.low) + ' – ' + usd(x.high)],
      ['TVL', usd(x.tvl_usd)], ['7-day change', pct(x.change_7d)],
      ['Days tracked', age(x.age_days)], ['Token odds', x.odds.toFixed(3)],
      ['Size-curve base', usd(x.size_base)], ['Growth factor', '×' + x.growth_adjust.toFixed(3)],
      ['Category', x.category || 'uncategorized'], ['Chains', (x.chains || []).join(', ')]]
      .forEach(function (p) { kv.appendChild(node('div', null, node('span', { t: p[0] }), node('b', { t: p[1] }))); });
    var plan = node('ol', { c: 'plan' });
    x.farm_steps.forEach(function (st) { plan.appendChild(node('li', { t: st })); });
    document.body.appendChild(node('aside', { c: 'drawer', id: 'drawer' },
      node('button', { c: 'close', t: 'close', onclick: function () { s.selected = ''; detail(); } }),
      node('div', { c: 'brand', t: 'PROTOCOL ' + x.rank + ' / ' + x.slug }),
      node('h2', { t: x.name }),
      node('p', { c: 'tag', t: x.watchlist ? 'ON THE WATCHLIST · records no token' : 'EARLY ROW · records no token, below the floor' }),
      node('h3', { t: 'The model, in numbers' }), kv,
      node('h3', { t: 'Farm plan · ' + x.farm_steps.length + ' priced steps' }), plan,
      node('h3', { t: 'Reading' }),
      node('p', { t: 'A blank DefiLlama token record is not proof that no token exists. Check the protocol\'s own announcements before you size a position. Every step above names its cost and its time; the Treasury line is the hurdle the farm must clear.' })));
  }
  root.appendChild(cover());
  root.appendChild(controls());
  root.appendChild(node('div', { c: 'scroll' }, node('table', null,
    node('thead', null, node('tr', null, th('#', 'rank'), th('Protocol', 'rank'), th('TVL', 'tvl_usd'), th('7d', 'change_7d'), th('Age', 'age_days'), th('Odds', 'odds'), th('Implied value', 'implied_value_usd'), node('th', { t: 'Plan' }))),
    node('tbody', { id: 'tbody' }))));
  root.appendChild(node('p', { c: 'foot', t: 'Method: Huber size curve fitted on traded peers; token-odds logit over all snapshot records; 80 deterministic bootstrap refits per row; farm plans derived from each record\'s category, chain, TVL and age, with a Treasury-carry hurdle. The cover and this table are generated from the same board.json the program writes.' }));
  table();
  root.setAttribute('aria-busy', 'false');
})();
