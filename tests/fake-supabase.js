// Mock Supabase client for the simulation: same call shapes as the site, in-memory data.
(function () {
  const SESSION = { access_token: 'tok', refresh_token: 'ref', token_type: 'bearer', expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 86400, user: { id: 'u-test', aud: 'authenticated', role: 'authenticated', email: 't@t.it' } };
  const SIM = window.__SIM = window.__SIM || { log: [], db: {
    members: [
      { id: 'u-test', handle: 'Tester', role: 'member', approved: true, avatar: null, spec: null, ship: null, bio: null, fleet: [], hangar: null, created_at: '2026-01-01T00:00:00Z' },
      { id: 'u-two', handle: 'Altro', role: 'member', approved: true, avatar: null, spec: null, ship: null, bio: null, fleet: [], hangar: null, created_at: '2026-01-02T00:00:00Z' }],
    stock: [{ user_id: 'u-two', item_id: 'x1', name: 'Stileron', cat: 'Materiali', qty: 1, updated_at: '2026-01-03T00:00:00Z' }],
    bp: [], plans: [], logs: [], photos: [], ai_usage: [],
    chat: [{ id: 1, user_id: 'u-two', body: 'Ciao a tutti', created_at: '2026-01-03T10:00:00Z' }],
    news: [{ rsi_id: 1, channel: 'Comm-Link', title: 'Notizia di prova', url: 'https://robertsspaceindustries.com/comm-link/1', published_at: '2026-12-01T00:00:00Z' }],
  }};
  let SEQ = 1000;
  const tbl = t => (SIM.db[t] = SIM.db[t] || []);
  const eqf = (k, v) => r => String(r[k]) === String(v);
  function exec(st) {
    SIM.log.push({ op: st.op, table: st.table, values: st.values || null });
    // tables marked as missing: same error response as the real API
    if ((SIM.missing || []).includes(st.table)) return { data: null, error: { message: 'Could not find the table', code: 'PGRST205' } };
    const rows = tbl(st.table);
    if (st.op === 'select') {
      let out = rows.filter(r => st.filters.every(f => f(r)));
      for (const o of st.orders.slice().reverse()) out = out.slice().sort((a, b) => { const x = a[o.k], y = b[o.k]; return (x > y ? 1 : x < y ? -1 : 0) * (o.asc ? 1 : -1); });
      if (st.range) out = out.slice(st.range[0], st.range[1] + 1);
      if (st.limit != null) out = out.slice(0, st.limit);
      // like PostgREST: only the requested columns come back (a missing column in the list is a real bug)
      if (st.cols && st.cols !== '*' && !/[()*]/.test(st.cols)) { const ks = st.cols.split(',').map(x => x.trim()); out = out.map(r => Object.fromEntries(ks.filter(k => k in r).map(k => [k, r[k]]))); }
      if (st.single) return { data: out[0] || null, error: out[0] ? null : { message: 'no rows', code: 'PGRST116' } };
      return { data: out, error: null };
    }
    if (st.op === 'insert' || st.op === 'upsert') {
      const items = Array.isArray(st.values) ? st.values : [st.values];
      const saved = [];
      for (const it of items) {
        if (st.op === 'upsert' && st.conflict) {
          const keys = st.conflict.split(',');
          const i = rows.findIndex(r => keys.every(k => String(r[k]) === String(it[k])));
          if (i >= 0) { Object.assign(rows[i], it); saved.push(rows[i]); continue; }
        }
        const row = Object.assign({}, it);
        if (row.id === undefined && !['stock', 'bp'].includes(st.table)) row.id = ++SEQ;
        if (st.table === 'chat' && row.created_at === undefined) row.created_at = new Date().toISOString();
        rows.push(row); saved.push(row);
      }
      if (!st.ret) return { data: null, error: null };
      return { data: st.single ? saved[0] : saved, error: null };
    }
    if (st.op === 'update') { rows.forEach(r => { if (st.filters.every(f => f(r))) Object.assign(r, st.values); }); return { data: null, error: null }; }
    if (st.op === 'delete') { SIM.db[st.table] = rows.filter(r => !st.filters.every(f => f(r))); return { data: null, error: null }; }
    return { data: null, error: null };
  }
  function builder(table) {
    const st = { table, op: 'select', filters: [], orders: [], range: null, limit: null, single: false, ret: false, values: null, conflict: null };
    const b = {
      select(c) { if (st.op !== 'select') st.ret = true; else st.cols = c; return b; },
      insert(v) { st.op = 'insert'; st.values = v; return b; },
      upsert(v, o) { st.op = 'upsert'; st.values = v; st.conflict = o && o.onConflict; return b; },
      update(v) { st.op = 'update'; st.values = v; return b; },
      delete() { st.op = 'delete'; return b; },
      eq(k, v) { st.filters.push(eqf(k, v)); return b; },
      neq(k, v) { const f = eqf(k, v); st.filters.push(r => !f(r)); return b; },
      gte(k, v) { st.filters.push(r => String(r[k]) >= String(v)); return b; },
      lte(k, v) { st.filters.push(r => String(r[k]) <= String(v)); return b; },
      gt(k, v) { st.filters.push(r => String(r[k]) > String(v)); return b; },
      lt(k, v) { st.filters.push(r => String(r[k]) < String(v)); return b; },
      in(k, arr) { st.filters.push(r => (arr || []).map(String).includes(String(r[k]))); return b; },
      order(k, o) { st.orders.push({ k, asc: !(o && o.ascending === false) }); return b; },
      limit(n) { st.limit = n; return b; },
      range(a, z) { st.range = [a, z]; return b; },
      single() { st.single = true; st.ret = true; return b; },
      maybeSingle() { st.single = true; return b; },
      then(res, rej) { return Promise.resolve(exec(st)).then(res, rej); },
    };
    return new Proxy(b, { get: (t, p) => (p in t ? t[p] : () => b) });
  }
  const session = () => ({ data: { session: window.__SIM_ANON ? null : SESSION }, error: null });
  const client = {
    from: builder,
    rpc(name, args) { SIM.log.push({ op: 'rpc', table: name, values: args || null });
      // simplified versions of the database functions that change hangars
      const add = (u, k, n, q) => { const stock = tbl('stock'), r = stock.find(x => x.user_id === u && x.item_id === k); if (r) r.qty = +r.qty + q; else if (q > 0) stock.push({ user_id: u, item_id: k, name: n, cat: 'Materiali', qty: q }); SIM.db.stock = stock.filter(x => +x.qty > 0); };
      if (name === 'refinery_collect') { const j = tbl('refinery_jobs').find(x => x.id === args.p_id); if (!j) return Promise.resolve({ data: null, error: { message: 'Lavoro di raffineria non trovato' } }); SIM.db.refinery_jobs = tbl('refinery_jobs').filter(x => x !== j); add(j.user_id, j.item_id, j.name, +j.qty); }
      if (name === 'loan_close') { const l = tbl('loans').find(x => x.id === args.p_id); l.status = args.p_outcome; if (args.p_outcome === 'used') add(l.lender_id, l.item_id, l.name, -l.qty); }
      if (name === 'haul_add') { const h = { id: ++SEQ, event_id: args.p_event, title: 'Bottino di prova', created_by: 'u-test', created_at: new Date().toISOString() }; tbl('hauls').push(h);
        for (const q of args.p_shares) { const n = q.item_id.slice(2).replace('|', ' · '); tbl('haul_shares').push({ haul_id: h.id, member_id: q.member_id, item_id: q.item_id, name: n, qty: q.qty }); add(q.member_id, q.item_id, n, q.qty); } }
      return Promise.resolve({ data: name === 'ai_bump' ? 1 : null, error: null }); },
    functions: { invoke(name, o) { const mode = o && o.body && o.body.mode; SIM.log.push({ op: 'invoke', table: name, values: o && o.body });
      return Promise.resolve({ data: mode === 'chat' ? { text: 'Risposta di prova dal mock.', quota: { used: 1, limit: 40 } } : { text: 'Briefing di prova.', quota: { used: 2, limit: 40 } }, error: null }); } },
    auth: {
      getSession: () => Promise.resolve(session()),
      getUser: () => Promise.resolve({ data: { user: SESSION.user }, error: null }),
      onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
      signInWithOAuth() { SIM.log.push({ op: 'oauth' }); return Promise.resolve({ data: {}, error: null }); },
      signOut() { return Promise.resolve({ error: null }); },
    },
    channel() { const c = { on() { return c; }, subscribe(cb) { if (cb) cb('SUBSCRIBED'); return c; } }; return c; },
    removeChannel() {},
    storage: { from() { return { upload: () => Promise.resolve({ data: {}, error: null }), remove: () => Promise.resolve({ error: null }), getPublicUrl: p => ({ data: { publicUrl: 'https://example.invalid/' + p } }) }; } },
  };
  window.supabase = { createClient: () => client };
})();
