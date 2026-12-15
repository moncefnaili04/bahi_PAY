/* js/api.js - Supabase data/auth layer. Maps DB rows <-> app state shape. */
(function () {
  'use strict';

  var DB = {};
  var domain = window.SUPABASE_AUTH_EMAIL_DOMAIN || 'bahipay.local';

  function sb() { return window.supabaseClient; }
  DB.enabled = function () { return !!window.SUPABASE_CONFIGURED && !!sb(); };

  function usernameToEmail(username) {
    var u = String(username || '').trim().toLowerCase();
    if (!u) return '';
    if (u.indexOf('@') !== -1) return u; // allow full email just in case
    return u + '@' + domain;
  }

  function errMsg(err, fallback) {
    if (!err) return fallback || 'حدث خطأ.';
    return err.message || err.error_description || err.details || fallback || 'حدث خطأ.';
  }

  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function money(v) { return Math.round((num(v) + Number.EPSILON) * 100) / 100; }
  function str(v) { return v == null ? '' : String(v); }
  function bool(v) { return !!v; }

  // ---------- mappers (DB -> app) ----------
  DB.mapWorker = function (r) { return { id: str(r.id), name: str(r.name), role: str(r.role), username: str(r.username), pin: '', active: r.active !== false }; };
  DB.mapService = function (r) { return { id: str(r.id), name: str(r.name), active: r.active !== false }; };
  DB.mapType = function (r) { return { id: str(r.id), name: str(r.name), active: r.active !== false }; };
  DB.mapSize = function (r) { return { id: str(r.id), name: str(r.name), active: r.active !== false }; };
  DB.mapRate = function (r) { return { id: str(r.id), serviceId: str(r.service_id), typeId: str(r.type_id || ''), sizeId: str(r.size_id || ''), unitPrice: money(r.unit_price), active: r.active !== false }; };
  DB.mapEntry = function (r) {
    return {
      id: str(r.id), workerId: str(r.worker_id), workerName: str(r.worker_name),
      date: str(r.date), serviceId: str(r.service_id || ''), serviceName: str(r.service_name),
      typeId: str(r.type_id || ''), typeName: str(r.type_name),
      sizeId: str(r.size_id || ''), sizeName: str(r.size_name),
      quantity: num(r.quantity), unitPrice: money(r.unit_price), total: money(r.total),
      note: str(r.note), createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now()
    };
  };
  DB.mapPayment = function (r) {
    return {
      id: str(r.id), workerId: str(r.worker_id), workerName: str(r.worker_name),
      amount: money(r.amount), date: str(r.date), note: str(r.note),
      kind: r.kind === 'wage' ? 'wage' : 'advance',
      createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now()
    };
  };
  DB.mapSettings = function (r) {
    r = r || {};
    return { companyName: str(r.company_name || 'شركتي'), currency: str(r.currency || 'دج'), adminPin: '' };
  };

  // ---------- app -> DB ----------
  DB.workerRow = function (w) { return { id: w.id, name: w.name, role: w.role || '', username: String(w.username || '').toLowerCase(), active: w.active !== false }; };
  DB.serviceRow = function (s) { return { id: s.id, name: s.name, active: s.active !== false }; };
  DB.typeRow = function (t) { return { id: t.id, name: t.name, active: t.active !== false }; };
  DB.sizeRow = function (z) { return { id: z.id, name: z.name, active: z.active !== false }; };
  DB.rateRow = function (r) { return { id: r.id, service_id: r.serviceId, type_id: r.typeId || null, size_id: r.sizeId || null, unit_price: money(r.unitPrice), active: r.active !== false }; };
  DB.entryRow = function (e) {
    return {
      id: e.id, worker_id: e.workerId, worker_name: e.workerName || '',
      date: e.date, service_id: e.serviceId || null, service_name: e.serviceName || '',
      type_id: e.typeId || null, type_name: e.typeName || '',
      size_id: e.sizeId || null, size_name: e.sizeName || '',
      quantity: num(e.quantity), unit_price: money(e.unitPrice), total: money(e.total), note: e.note || ''
    };
  };
  DB.paymentRow = function (p) {
    return { id: p.id, worker_id: p.workerId, worker_name: p.workerName || '', amount: money(p.amount), date: p.date, note: p.note || '', kind: p.kind === 'wage' ? 'wage' : 'advance' };
  };

  // ---------- auth ----------
  DB.signIn = async function (username, password) {
    var email = usernameToEmail(username);
    var res = await sb().auth.signInWithPassword({ email: email, password: password });
    if (res.error) throw res.error;
    return res.data;
  };

  DB.signOut = async function () {
    try { await sb().auth.signOut(); } catch (e) { console.warn('signOut error', e); }
  };

  DB.getSession = async function () {
    var res = await sb().auth.getSession();
    if (res.error) throw res.error;
    return res.data.session || null;
  };

  DB.getProfile = async function () {
    var session = await DB.getSession();
    if (!session || !session.user) return null;
    var res = await sb().from('profiles').select('id,role,worker_id,username').eq('id', session.user.id).maybeSingle();
    if (res.error) throw res.error;
    // A profile row is required. The admin profile is created by bootstrap_admin in SQL.
    return res.data || null;
  };

  // ---------- fetch ----------
  DB.fetchAll = async function () {
    var results = await Promise.all([
      sb().from('settings').select('*').eq('id', 1).maybeSingle(),
      sb().from('workers').select('*').order('created_at', { ascending: true }),
      sb().from('services').select('*').order('created_at', { ascending: true }),
      sb().from('types').select('*').order('created_at', { ascending: true }),
      sb().from('sizes').select('*').order('created_at', { ascending: true }),
      sb().from('rates').select('*').order('created_at', { ascending: true }),
      sb().from('entries').select('*').order('date', { ascending: false }).order('created_at', { ascending: false }),
      sb().from('payments').select('*').order('date', { ascending: false }).order('created_at', { ascending: false })
    ]);
    var labels = ['settings','workers','services','types','sizes','rates','entries','payments'];
    for (var i = 0; i < results.length; i++) {
      if (results[i].error) {
        results[i].error.message = (labels[i] + ': ' + (results[i].error.message || 'error'));
        throw results[i].error;
      }
    }
    return {
      settings: DB.mapSettings(results[0].data || {}),
      workers: (results[1].data || []).map(DB.mapWorker),
      services: (results[2].data || []).map(DB.mapService),
      types: (results[3].data || []).map(DB.mapType),
      sizes: (results[4].data || []).map(DB.mapSize),
      rates: (results[5].data || []).map(DB.mapRate),
      entries: (results[6].data || []).map(DB.mapEntry),
      payments: (results[7].data || []).map(DB.mapPayment),
      session: { type: null, workerId: null }
    };
  };

  // ---------- mutations ----------
  async function must(res) { if (res.error) throw res.error; return res; }

  DB.upsertSettings = async function (settings) {
    await must(await sb().from('settings').upsert({
      id: 1, company_name: settings.companyName || 'شركتي', currency: settings.currency || 'دج', updated_at: new Date().toISOString()
    }, { onConflict: 'id' }));
  };

  async function callWorkerAdmin(body) {
    var res = await sb().functions.invoke('admin-worker-accounts', { body: body });
    if (res.error) throw res.error;
    var data = res.data || {};
    if (data.error) throw new Error(data.error);
    return data;
  }

  DB.createWorkerAccount = async function (worker, password) {
    return callWorkerAdmin({
      action: 'create',
      workerId: worker.id,
      name: worker.name,
      role: worker.role || '',
      username: String(worker.username || '').toLowerCase(),
      password: password,
      active: worker.active !== false
    });
  };

  DB.updateWorkerAccount = async function (worker, password) {
    return callWorkerAdmin({
      action: 'update',
      workerId: worker.id,
      name: worker.name,
      role: worker.role || '',
      username: String(worker.username || '').toLowerCase(),
      password: password || null,
      active: worker.active !== false
    });
  };

  DB.deleteWorkerAccount = async function (workerId) {
    return callWorkerAdmin({ action: 'delete', workerId: workerId });
  };

  DB.upsertService = async function (s) { await must(await sb().from('services').upsert(DB.serviceRow(s), { onConflict: 'id' })); };
  DB.deleteService = async function (id) { await must(await sb().from('services').delete().eq('id', id)); };

  DB.upsertType = async function (t) { await must(await sb().from('types').upsert(DB.typeRow(t), { onConflict: 'id' })); };
  DB.deleteType = async function (id) {
    await must(await sb().from('rates').delete().eq('type_id', id));
    await must(await sb().from('types').delete().eq('id', id));
  };

  DB.upsertSize = async function (z) { await must(await sb().from('sizes').upsert(DB.sizeRow(z), { onConflict: 'id' })); };
  DB.deleteSize = async function (id) {
    await must(await sb().from('rates').delete().eq('size_id', id));
    await must(await sb().from('sizes').delete().eq('id', id));
  };

  DB.upsertRate = async function (r) { await must(await sb().from('rates').upsert(DB.rateRow(r), { onConflict: 'id' })); };
  DB.deleteRate = async function (id) { await must(await sb().from('rates').delete().eq('id', id)); };

  DB.upsertEntry = async function (e) { await must(await sb().from('entries').upsert(DB.entryRow(e), { onConflict: 'id' })); };
  DB.deleteEntry = async function (id) { await must(await sb().from('entries').delete().eq('id', id)); };

  DB.upsertPayment = async function (p) { await must(await sb().from('payments').upsert(DB.paymentRow(p), { onConflict: 'id' })); };
  DB.deletePayment = async function (id) { await must(await sb().from('payments').delete().eq('id', id)); };

  // ---------- migration (local JSON/state -> Supabase) ----------
  DB.migrateLocalState = async function (src) {
    // upsert in dependency order
    var workers = (src.workers || []).slice();
    var services = (src.services || []).slice();
    var types = (src.types || []).slice();
    var sizes = (src.sizes || []).slice();
    var rates = (src.rates || []).slice();
    var entries = (src.entries || []).slice();
    var payments = (src.payments || []).slice();

    await DB.upsertSettings(src.settings || { companyName: 'شركتي', currency: 'دج' });

    // master tables
    for (var i = 0; i < services.length; i++) await DB.upsertService(services[i]);
    for (i = 0; i < types.length; i++) await DB.upsertType(types[i]);
    for (i = 0; i < sizes.length; i++) await DB.upsertSize(sizes[i]);

    // workers - use RPC so auth accounts exist; default password to existing pin or 1234
    var workerErrors = [];
    for (i = 0; i < workers.length; i++) {
      var w = workers[i];
      var password = String(w.pin || '').trim() || '1234';
      if (!w.username) { workerErrors.push((w.name || w.id) + ': بدون اسم مستخدم'); continue; }
      try {
        await DB.createWorkerAccount({
          id: w.id, name: w.name || 'عامل', role: w.role || '', username: w.username, active: w.active !== false
        }, password);
      } catch (e) {
        // if exists, try update
        try {
          await DB.updateWorkerAccount({ id: w.id, name: w.name || 'عامل', role: w.role || '', username: w.username, active: w.active !== false }, password);
        } catch (e2) {
          workerErrors.push((w.name || w.username || w.id) + ': ' + errMsg(e2, 'فشل'));
        }
      }
    }

    for (i = 0; i < rates.length; i++) await DB.upsertRate(rates[i]);
    for (i = 0; i < entries.length; i++) await DB.upsertEntry(entries[i]);
    for (i = 0; i < payments.length; i++) await DB.upsertPayment(payments[i]);

    return { workerErrors: workerErrors };
  };

  DB.errMsg = errMsg;
  window.DB = DB;
})();
