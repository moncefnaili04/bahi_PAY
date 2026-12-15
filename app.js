/**
 * Production & Payroll Tracker - localStorage based.
 * Includes: daily advance/expense deducted from wage + worker statement print/PDF.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'production_payroll_v2';
  var refs = {};
  var state = null;
  var session = { type: null, workerId: null };
  var confirmCallback = null;
  var activeAdminPage = 'dashboard';

  var S = {
    currency: '\u062F\u062C',
    company: '\u0634\u0631\u0643\u062A\u064A',
    workerDeleted: '\u0639\u0627\u0645\u0644 \u0645\u062D\u0630\u0648\u0641',
    advance: '\u0645\u0635\u0631\u0648\u0641/\u0633\u0644\u0641\u0629',
    wage: '\u062F\u0641\u0639\u0629 \u0631\u0627\u062A\u0628',
    today: '\u0627\u0644\u064A\u0648\u0645: ',
    pickWorker: '\u2014 \u0627\u062E\u062A\u0631 \u0627\u0633\u0645\u0643 \u2014',
    pickService: '\u2014 \u0627\u062E\u062A\u0631 \u0627\u0644\u062E\u062F\u0645\u0629 \u2014',
    pickType: '\u2014 \u0627\u062E\u062A\u0631 \u0627\u0644\u0646\u0648\u0639 \u2014',
    pickSize: '\u2014 \u0627\u062E\u062A\u0631 \u0627\u0644\u0635\u0646\u0641 \u2014',
    pickWorker2: '\u2014 \u0627\u062E\u062A\u0631 \u0627\u0644\u0639\u0627\u0645\u0644 \u2014',
    noPrice: '\u0644\u0627 \u064A\u0648\u062C\u062F \u0633\u0639\u0631 \u0645\u062D\u062F\u062F \u0644\u0647\u0630\u0647 \u0627\u0644\u062E\u062F\u0645\u0629/\u0627\u0644\u0646\u0648\u0639/\u0627\u0644\u0635\u0646\u0641. \u0627\u0637\u0644\u0628 \u0645\u0646 \u0627\u0644\u0645\u062F\u064A\u0631 \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0633\u0639\u0631.',
    chooseQty: '\u0627\u062E\u062A\u0631 \u0627\u0644\u062E\u062F\u0645\u0629 \u0648\u0627\u0644\u0643\u0645\u064A\u0629 \u0644\u064A\u062A\u0645 \u062D\u0633\u0627\u0628 \u0627\u0644\u0645\u0628\u0644\u063A.',
    priceSet: '\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0645\u062D\u062F\u062F: ',
    perUnit: ' \u0644\u0644\u0648\u062D\u062F\u0629.',
    saved: '\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0628\u0646\u062C\u0627\u062D.',
    savedOk: '\u062A\u0645 \u0627\u0644\u062D\u0641\u0638.',
    deleted: '\u062A\u0645 \u0627\u0644\u062D\u0630\u0641.',
    added: '\u062A\u0645\u062A \u0627\u0644\u0625\u0636\u0627\u0641\u0629.',
    on: '\u062A\u0645 \u0627\u0644\u062A\u0641\u0639\u064A\u0644.',
    off: '\u062A\u0645 \u0627\u0644\u0625\u064A\u0642\u0627\u0641.',
    selectWorker: '\u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0633\u0645 \u0627\u0644\u0639\u0627\u0645\u0644.',
    accountOff: '\u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0648\u0642\u0648\u0641.',
    badPin: '\u0627\u0644\u0631\u0645\u0632 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D.',
    badAdminPin: '\u0631\u0645\u0632 \u0627\u0644\u0645\u062F\u064A\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D.',
    pickSvcErr: '\u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062E\u062F\u0645\u0629.',
    badQty: '\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0643\u0645\u064A\u0629 \u0635\u062D\u064A\u062D\u0629 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631.',
    noRate: '\u0644\u0627 \u064A\u0648\u062C\u062F \u0633\u0639\u0631 \u0644\u0647\u0630\u0647 \u0627\u0644\u062E\u062F\u0645\u0629/\u0627\u0644\u0646\u0648\u0639/\u0627\u0644\u0635\u0646\u0641. \u062A\u0648\u0627\u0635\u0644 \u0645\u0639 \u0627\u0644\u0645\u062F\u064A\u0631.',
    savedEntry: '\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u062A\u0633\u062C\u064A\u0644.',
    delEntry: '\u0647\u0644 \u062A\u0631\u064A\u062F \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u061F',
    delEntryTitle: '\u062D\u0630\u0641 \u062A\u0633\u062C\u064A\u0644',
    delWorkerTitle: '\u062D\u0630\u0641 \u0639\u0627\u0645\u0644',
    delRate: '\u0647\u0644 \u062A\u0631\u064A\u062F \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u0633\u0639\u0631\u061F',
    delRateTitle: '\u062D\u0630\u0641 \u0633\u0639\u0631',
    delTitle: '\u062D\u0630\u0641',
    confirm: '\u062A\u0623\u0643\u064A\u062F',
    cancel: '\u0625\u0644\u063A\u0627\u0621',
    nameReq: '\u0627\u0633\u0645 \u0627\u0644\u0639\u0627\u0645\u0644 \u0645\u0637\u0644\u0648\u0628.',
    nameDup: '\u064A\u0648\u062C\u062F \u0639\u0627\u0645\u0644 \u0628\u0646\u0641\u0633 \u0627\u0644\u0627\u0633\u0645.',
    savedWorker: '\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0639\u0627\u0645\u0644.',
    workerNotFound: '\u0627\u0644\u0639\u0627\u0645\u0644 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.',
    enterName: '\u0623\u062F\u062E\u0644 \u0627\u0633\u0645\u0627\u064B \u0623\u0648\u0644\u0627\u064B.',
    nameExists: '\u0647\u0630\u0627 \u0627\u0644\u0627\u0633\u0645 \u0645\u0648\u062C\u0648\u062F \u0628\u0627\u0644\u0641\u0639\u0644.',
    pickServiceErr: '\u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u062E\u062F\u0645\u0629.',
    badPrice: '\u0623\u062F\u062E\u0644 \u0633\u0639\u0631 \u0648\u062D\u062F\u0629 \u0635\u062D\u064A\u062D.',
    dupRate: '\u064A\u0648\u062C\u062F \u0633\u0639\u0631 \u0645\u0633\u062C\u0644 \u0644\u0646\u0641\u0633 (\u0627\u0644\u062E\u062F\u0645\u0629/\u0627\u0644\u0646\u0648\u0639/\u0627\u0644\u0635\u0646\u0641).',
    rateNotFound: '\u0627\u0644\u0633\u0639\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.',
    savedRate: '\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0633\u0639\u0631.',
    pickWorkerErr: '\u0627\u062E\u062A\u0631 \u0627\u0644\u0639\u0627\u0645\u0644.',
    pickDate: '\u0627\u062E\u062A\u0631 \u0627\u0644\u062A\u0627\u0631\u064A\u062E.',
    badQty2: '\u0623\u062F\u062E\u0644 \u0643\u0645\u064A\u0629 \u0635\u062D\u064A\u062D\u0629.',
    badUnit: '\u0623\u062F\u062E\u0644 \u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629.',
    entryNotFound: '\u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.',
    badAmount: '\u0623\u062F\u062E\u0644 \u0645\u0628\u0644\u063A\u0627\u064B \u0635\u062D\u064A\u062D\u0627\u064B.',
    recNotFound: '\u0627\u0644\u0633\u062C\u0644 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.',
    savedAdvance: '\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0645\u0635\u0631\u0648\u0641/\u0627\u0644\u0633\u0644\u0641\u0629.',
    savedWage: '\u062A\u0645 \u062D\u0641\u0638 \u062F\u0641\u0639\u0629 \u0627\u0644\u0631\u0627\u062A\u0628.',
    settingsSaved: '\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A.',
    pinShort: '\u0631\u0645\u0632 \u0627\u0644\u0645\u062F\u064A\u0631 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 4 \u0623\u062D\u0631\u0641/\u0623\u0631\u0642\u0627\u0645 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.',
    pinMismatch: '\u0631\u0645\u0632\u0627 \u0627\u0644\u0645\u062F\u064A\u0631 \u063A\u064A\u0631 \u0645\u062A\u0637\u0627\u0628\u0642\u064A\u0646.',
    exported: '\u062A\u0645 \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.',
    importOk: '\u062A\u0645 \u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0646\u062C\u0627\u062D.',
    importBad: '\u062A\u0639\u0630\u0631 \u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0627\u0644\u0645\u0644\u0641. \u062A\u0623\u0643\u062F \u0623\u0646\u0647 \u0645\u0644\u0641 JSON \u0635\u0627\u0644\u062D.',
    resetMsg: '\u0633\u064A\u062A\u0645 \u062D\u0630\u0641 \u062C\u0645\u064A\u0639 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0648\u0625\u0639\u0627\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u062A\u062C\u0631\u064A\u0628\u064A\u0629. \u0647\u0644 \u062A\u0631\u064A\u062F \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629\u061F',
    resetTitle: '\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0639\u064A\u064A\u0646',
    resetDone: '\u062A\u0645\u062A \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0639\u064A\u064A\u0646.',
    hello: '\u0645\u0631\u062D\u0628\u0627\u064B\u060C ',
    noData: '\u0644\u0627 \u062A\u0648\u062C\u062F \u0628\u064A\u0627\u0646\u0627\u062A.',
    noRows: '\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0633\u062C\u064A\u0644\u0627\u062A.',
    all: '\u0627\u0644\u0643\u0644',
    allWorkers: '\u0643\u0644 \u0627\u0644\u0639\u0645\u0627\u0644',
    allServices: '\u0643\u0644 \u0627\u0644\u062E\u062F\u0645\u0627\u062A',
    none: '\u0628\u062F\u0648\u0646',
    any: '\u2014 \u0628\u062F\u0648\u0646 / \u0627\u0644\u0643\u0644 \u2014',
    active: '\u0646\u0634\u0637',
    inactive: '\u0645\u0648\u0642\u0648\u0641',
    protected: '\u0645\u062D\u0645\u064A',
    noPin: '\u0628\u062F\u0648\u0646',
    edit: '\u062A\u0639\u062F\u064A\u0644',
    del: '\u062D\u0630\u0641',
    save: '\u062D\u0641\u0638',
    addWorker: '\u0625\u0636\u0627\u0641\u0629 \u0639\u0627\u0645\u0644',
    editWorker: '\u062A\u0639\u062F\u064A\u0644 \u0639\u0627\u0645\u0644',
    addRate: '\u0625\u0636\u0627\u0641\u0629 \u0633\u0639\u0631',
    editRate: '\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0633\u0639\u0631',
    addEntry: '\u0625\u0636\u0627\u0641\u0629 \u062A\u0633\u062C\u064A\u0644 \u0639\u0645\u0644',
    editEntry: '\u062A\u0639\u062F\u064A\u0644 \u062A\u0633\u062C\u064A\u0644 \u0639\u0645\u0644',
    addPay: '\u062A\u0633\u062C\u064A\u0644 \u062F\u0641\u0639\u0629 / \u0645\u0635\u0631\u0648\u0641',
    editPay: '\u062A\u0639\u062F\u064A\u0644 \u062F\u0641\u0639\u0629 / \u0645\u0635\u0631\u0648\u0641',
    periodAll: '\u0627\u0644\u0641\u062A\u0631\u0629: \u0627\u0644\u0643\u0644',
    period: '\u0627\u0644\u0641\u062A\u0631\u0629: ',
    to: ' \u0625\u0644\u0649 ',
    workerLabel: '\u0627\u0644\u0639\u0627\u0645\u0644: ',
    serviceLabel: '\u0627\u0644\u062E\u062F\u0645\u0629: ',
    totalBalance: ' | \u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u0643\u0644\u064A \u0627\u0644\u0645\u062A\u0628\u0642\u064A: ',
    autoPrice: '\u062A\u0645 \u062C\u0644\u0628 \u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0645\u0646 \u062C\u062F\u0648\u0644 \u0627\u0644\u0623\u0633\u0639\u0627\u0631.',
    noPriceManual: '\u0644\u0627 \u064A\u0648\u062C\u062F \u0633\u0639\u0631 \u0645\u0637\u0627\u0628\u0642. \u0623\u062F\u062E\u0644 \u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629 \u064A\u062F\u0648\u064A\u0627\u064B.',
    pickSvcQty: '\u0627\u062E\u062A\u0631 \u0627\u0644\u062E\u062F\u0645\u0629 \u0648\u0627\u0644\u0643\u0645\u064A\u0629.',
    refPrice: '\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0645\u0631\u062C\u0639\u064A: ',
    noMatch: '\u0644\u0627 \u064A\u0648\u062C\u062F \u0633\u0639\u0631 \u0645\u0637\u0627\u0628\u0642 \u0641\u064A \u0627\u0644\u062C\u062F\u0648\u0644.',
    payAdvance: '\u062F\u0641\u0639\u0629/\u0645\u0635\u0631\u0648\u0641',
    stopped: ' (\u0645\u0648\u0642\u0648\u0641)',
    deletedService: '\u062E\u062F\u0645\u0629 \u0645\u062D\u0630\u0648\u0641\u0629',
    delWorkerMsg: '\u0647\u0644 \u062A\u0631\u064A\u062F \u062D\u0630\u0641 \u0627\u0644\u0639\u0627\u0645\u0644 "',
    delWorkerMsg2: '"\u061F',
    delWorkerWarn: ' \u0633\u064A\u062A\u0645 \u0623\u064A\u0636\u0627\u064B \u062D\u0630\u0641 \u062A\u0633\u062C\u064A\u0644\u0627\u062A\u0647 \u0648\u0645\u062F\u0641\u0648\u0639\u0627\u062A\u0647/\u0645\u0635\u0631\u0648\u0641\u0627\u062A\u0647.',
    delMasterMsg: '\u0647\u0644 \u062A\u0631\u064A\u062F \u062D\u0630\u0641 "',
    delMasterWarn: '"\u061F (\u0645\u0633\u062A\u062E\u062F\u0645 \u0641\u064A \u0623\u0633\u0639\u0627\u0631/\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0633\u0627\u0628\u0642\u0629\u061B \u0644\u0646 \u062A\u064F\u062D\u0630\u0641 \u0627\u0644\u062A\u0633\u062C\u064A\u0644\u0627\u062A \u0644\u0643\u0646 \u0642\u062F \u064A\u0638\u0647\u0631 \u0627\u0644\u0627\u0633\u0645 \u0645\u062D\u0641\u0648\u0638\u0627\u064B \u0636\u0645\u0646 \u0627\u0644\u0633\u062C\u0644.)',
    noItems: '\u0644\u0627 \u062A\u0648\u062C\u062F \u0639\u0646\u0627\u0635\u0631 \u0628\u0639\u062F.'
  };

  function uid(prefix) { return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8); }
  function todayISO() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function monthStartISO(dateStr) { var d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10); }
  function monthEndISO(dateStr) { var d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10); }
  function toNum(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function clampMoney(n) { return Math.round((toNum(n) + Number.EPSILON) * 100) / 100; }
  function escapeHtml(str) { return String(str == null ? '' : str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function fmtNum(n) { var num = toNum(n); if (Number.isInteger(num)) return String(num); return num.toFixed(2).replace(/\.0+$/,'').replace(/(\.\d*[1-9])0+$/,'$1'); }
  function currency() { return (state && state.settings && state.settings.currency) ? state.settings.currency : S.currency; }
  function fmtMoney(n) { return fmtNum(clampMoney(n)) + ' ' + currency(); }
  function fmtDate(iso) { if (!iso) return '\u2014'; var parts = String(iso).split('-'); if (parts.length !== 3) return iso; return parts[0] + '/' + parts[1] + '/' + parts[2]; }
  function normalizeName(s) { return String(s || '').trim().toLowerCase(); }
  function byName(a,b) { return String(a.name||'').localeCompare(String(b.name||''), 'ar'); }

  function defaultState() {
    var t = todayISO();
    var s1 = uid('svc'), s2 = uid('svc');
    var t1 = uid('typ'), t2 = uid('typ');
    var z1 = uid('sz'), z2 = uid('sz');
    var w1 = uid('wrk'), w2 = uid('wrk');
    return {
      settings: { companyName: S.company, currency: S.currency, adminPin: '1234' },
      workers: [
        { id: w1, name: '\u0623\u062D\u0645\u062F', role: '\u0639\u0627\u0645\u0644 \u062A\u0639\u0628\u0626\u0629', pin: '', active: true },
        { id: w2, name: '\u0645\u062D\u0645\u062F', role: '\u0639\u0627\u0645\u0644', pin: '', active: true }
      ],
      services: [ { id: s1, name: '\u062A\u0639\u0628\u0626\u0629 \u0648\u063A\u0644\u0642', active: true }, { id: s2, name: '\u062A\u063A\u0644\u064A\u0641', active: true } ],
      types: [ { id: t1, name: '\u0645\u0645\u062A\u0627\u0632', active: true }, { id: t2, name: '\u0639\u0627\u062F\u064A', active: true } ],
      sizes: [ { id: z1, name: '\u062C\u0627\u0641\u064A\u0644', active: true }, { id: z2, name: '\u062E\u0644', active: true } ],
      rates: [
        { id: uid('rate'), serviceId: s1, typeId: t1, sizeId: z1, unitPrice: 15, active: true },
        { id: uid('rate'), serviceId: s1, typeId: t2, sizeId: z1, unitPrice: 10, active: true }
      ],
      entries: [
        { id: uid('e'), workerId: w1, workerName: '\u0623\u062D\u0645\u062F', date: t, serviceId: s1, serviceName: '\u062A\u0639\u0628\u0626\u0629 \u0648\u063A\u0644\u0642', typeId: t1, typeName: '\u0645\u0645\u062A\u0627\u0632', sizeId: z1, sizeName: '\\u062C\\u0627\\u0641\\u064A\\u0644', quantity: 10, unitPrice: 15, total: 150, note: '\u0645\u062B\u0627\u0644', createdAt: Date.now() }
      ],
      payments: [
        { id: uid('p'), workerId: w1, workerName: '\u0623\u062D\u0645\u062F', amount: 50, date: t, note: '\u0645\u0635\u0631\u0648\u0641 \u064A\u0648\u0645\u064A', kind: 'advance', createdAt: Date.now() }
      ],
      session: { type: null, workerId: null }
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { var d = defaultState(); localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); return d; }
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') throw new Error('bad');
      parsed.settings = Object.assign({ companyName: S.company, currency: S.currency, adminPin: '1234' }, parsed.settings || {});
      ['workers','services','types','sizes','rates','entries','payments'].forEach(function(k){ if(!Array.isArray(parsed[k])) parsed[k]=[]; });
      if (!parsed.session) parsed.session = { type: null, workerId: null };
      return parsed;
    } catch (e) { var d2 = defaultState(); localStorage.setItem(STORAGE_KEY, JSON.stringify(d2)); return d2; }
  }
  function saveState() { state.session = session; localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  function $(id) { return document.getElementById(id); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function cacheRefs() {
    var ids = [
      'loginView','workerView','adminView','workerLoginSelect','workerLoginPin','workerLoginBtn','workerLoginError','adminLoginPin','adminLoginBtn','adminLoginError',
      'workerWelcome','workerLogoutBtn','adminLogoutBtn','workerDateBadge','adminDateBadge',
      'workerStatEarned','workerStatPaid','workerStatBalance','workerStatToday','workerStatAdvance',
      'workEntryForm','workDate','workService','workType','workSize','workQty','workNote','workUnitPrice','workTotal','workPreviewNote','workFormError','workerServiceSummaryBody','workerServiceSummaryEmpty','workerHistoryBody','workerHistoryEmpty',
      'workerStatementPrintBtn','workerStatementFrom','workerStatementTo','workerStatementThisMonthBtn','workerStatementAllBtn',
      'wsCompanyName','wsMetaLine','wsGeneratedAt','wsEarned','wsAdvances','wsPaid','wsBalance','wsSummaryBody','wsSummaryEmpty','wsDetailsBody','wsDetailsEmpty','wsAdvancesBody','wsAdvancesEmpty','workerStatementPaper',
      'adminSidebar','adminSidebarOverlay','adminMenuBtn','adminTopTitle',
      'dashActiveWorkers','dashTotalEarned','dashTotalPaid','dashTotalBalance','dashTotalAdvances','dashAddWorkerBtn','dashAddAdvanceBtn','dashWorkersBody','dashWorkersEmpty','dashRecentEntriesBody','dashRecentEntriesEmpty',
      'addWorkerBtn','workersTableBody','workersEmpty',
      'newServiceName','addServiceBtn','servicesList','newTypeName','addTypeBtn','typesList','newSizeName','addSizeBtn','sizesList',
      'addRateBtn','ratesTableBody','ratesTableEmpty',
      'addEntryBtn','logWorkerFilter','logServiceFilter','logDateFrom','logDateTo','logClearFilters','worklogTableBody','worklogTableEmpty',
      'printReportBtn','reportFrom','reportTo','reportWorker','reportService','reportTodayBtn','reportThisMonthBtn','reportClearBtn',
      'reportCompanyName','reportMetaLine','reportGeneratedAt','reportStatCount','reportStatQty','reportStatTotal','reportStatPaid','reportStatAdvances','reportStatBalance',
      'reportSummaryBody','reportSummaryEmpty','reportDetailsBody','reportDetailsEmpty','reportPaymentsBody','reportPaymentsEmpty',
      'addPaymentBtn','paymentsWorkerFilter','paymentsTableBody','paymentsTableEmpty',
      'settingsForm','settingCompanyName','settingCurrency','settingAdminPin','settingAdminPinConfirm','settingsError','exportDataBtn','importDataInput','resetDataBtn',
      'workerModal','workerForm','workerModalTitle','workerId','workerName','workerRole','workerPin','workerActive','workerFormError',
      'rateModal','rateForm','rateModalTitle','rateId','rateService','rateType','rateSize','rateUnitPrice','rateActive','rateFormError',
      'entryModal','entryForm','entryModalTitle','entryId','entryWorker','entryDate','entryService','entryType','entrySize','entryQty','entryUnitPrice','entryNote','entryTotalPreview','entryPreviewNote','entryFormError',
      'paymentModal','paymentForm','paymentModalTitle','paymentId','paymentWorker','paymentAmount','paymentDate','paymentNote','paymentBalanceValue','paymentFormError','paymentKind',
      'confirmModal','confirmModalTitle','confirmModalMessage','confirmOkBtn',
      'toastContainer'
    ];
    ids.forEach(function(id){ refs[id] = $(id); });
  }

  function getWorker(id) { return state.workers.find(function(w){ return w.id === id; }) || null; }
  function getService(id) { return state.services.find(function(s){ return s.id === id; }) || null; }
  function getType(id) { return state.types.find(function(t){ return t.id === id; }) || null; }
  function getSize(id) { return state.sizes.find(function(z){ return z.id === id; }) || null; }
  function getRate(id) { return state.rates.find(function(r){ return r.id === id; }) || null; }
  function getEntry(id) { return state.entries.find(function(e){ return e.id === id; }) || null; }
  function getPayment(id) { return state.payments.find(function(p){ return p.id === id; }) || null; }
  function activeOnly(list) { return list.filter(function(x){ return x && x.active !== false; }); }
  function getActiveWorkers() { return activeOnly(state.workers).sort(byName); }
  function getActiveServices() { return activeOnly(state.services).sort(byName); }
  function getActiveTypes() { return activeOnly(state.types).sort(byName); }
  function getActiveSizes() { return activeOnly(state.sizes).sort(byName); }

  function workerName(id, fallback) { var w = getWorker(id); return w ? w.name : (fallback || S.workerDeleted); }
  function nameOfService(id) { var x = getService(id); return x ? x.name : ''; }
  function nameOfType(id) { var x = getType(id); return x ? x.name : ''; }
  function nameOfSize(id) { var x = getSize(id); return x ? x.name : ''; }
  function entryServiceName(e) { return nameOfService(e.serviceId) || e.serviceName || '\u2014'; }
  function entryTypeName(e) { return nameOfType(e.typeId) || e.typeName || '\u2014'; }
  function entrySizeName(e) { return nameOfSize(e.sizeId) || e.sizeName || '\u2014'; }
  function paymentKindBadge(kind) {
    if (kind === 'advance') return '<span class="badge badge-warn">' + escapeHtml(S.advance) + '</span>';
    return '<span class="badge badge-success">' + escapeHtml(S.wage) + '</span>';
  }

  function setSelectOptions(selectEl, options, placeholder, selectedValue) {
    if (!selectEl) return;
    var html = '';
    if (placeholder != null) html += '<option value="">' + escapeHtml(placeholder) + '</option>';
    html += options.map(function(opt){ return '<option value="' + escapeHtml(opt.value) + '">' + escapeHtml(opt.label) + '</option>'; }).join('');
    selectEl.innerHTML = html;
    if (selectedValue != null && selectedValue !== '') selectEl.value = selectedValue;
  }

  function findRate(serviceId, typeId, sizeId) {
    if (!serviceId) return null;
    var rates = state.rates.filter(function(r){ return r.active && r.serviceId === serviceId; });
    if (!rates.length) return null;
    var exact = rates.find(function(r){ return (r.typeId||'') === (typeId||'') && (r.sizeId||'') === (sizeId||''); });
    if (exact) return exact;
    var best = null, bestScore = -999;
    rates.forEach(function(r){
      var ok = true;
      if (typeId && r.typeId && r.typeId !== typeId) ok = false;
      if (sizeId && r.sizeId && r.sizeId !== sizeId) ok = false;
      if (!ok) return;
      var s = 0;
      if (typeId && r.typeId === typeId) s += 4; else if (!typeId && !r.typeId) s += 2; else if (r.typeId) s -= 2;
      if (sizeId && r.sizeId === sizeId) s += 4; else if (!sizeId && !r.sizeId) s += 2; else if (r.sizeId) s -= 2;
      if (!r.typeId) s += 1; if (!r.sizeId) s += 1;
      if (s > bestScore) { bestScore = s; best = r; }
    });
    return best || rates.find(function(r){ return !r.typeId && !r.sizeId; }) || null;
  }

  function sum(list, key) { return list.reduce(function(a,x){ return a + toNum(x[key]); }, 0); }
  function isAdvance(p) { return (p.kind || 'advance') === 'advance'; }
  function normalizePaymentKind(p) { if (p.kind === 'advance' || p.kind === 'wage') return p.kind; p.kind = 'wage'; return p.kind; }

  function calcWorkerTotals(workerId) {
    var entries = state.entries.filter(function(e){ return e.workerId === workerId; });
    var payments = state.payments.filter(function(p){ return p.workerId === workerId; });
    var earned = sum(entries, 'total');
    var advances = 0, paid = 0;
    payments.forEach(function(p){ normalizePaymentKind(p); if (isAdvance(p)) advances += toNum(p.amount); else paid += toNum(p.amount); });
    var today = todayISO();
    var todayEarned = sum(entries.filter(function(e){ return e.date === today; }), 'total');
    var balance = earned - paid - advances;
    return { earned: earned, paid: paid, advances: advances, balance: balance, todayEarned: todayEarned, count: entries.length, qty: sum(entries,'quantity') };
  }

  function calcOverallTotals() {
    var earned = sum(state.entries, 'total');
    var advances = 0, paid = 0;
    state.payments.forEach(function(p){ normalizePaymentKind(p); if (isAdvance(p)) advances += toNum(p.amount); else paid += toNum(p.amount); });
    return { earned: earned, paid: paid, advances: advances, balance: earned - paid - advances };
  }

  function getLastWorkDate(workerId) {
    var dates = state.entries.filter(function(e){ return e.workerId === workerId; }).map(function(e){ return e.date; }).filter(Boolean).sort();
    return dates.length ? dates[dates.length - 1] : null;
  }

  function showToast(message, type) {
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    var icon = type === 'success' ? '\u2713' : (type === 'error' ? '!' : '\u2022');
    el.innerHTML = '<span class="toast-icon">' + icon + '</span><span class="toast-msg">' + escapeHtml(message) + '</span>';
    refs.toastContainer.appendChild(el);
    setTimeout(function(){ el.style.opacity = '0'; el.style.transition = 'opacity .25s ease'; setTimeout(function(){ el.remove(); }, 260); }, 2600);
  }
  function showFormError(el, msg) { if (!el) return; el.textContent = msg || ''; el.classList.toggle('show', !!msg); }
  function openModal(modal) { if (modal) { modal.classList.add('show'); modal.setAttribute('aria-hidden','false'); } }
  function closeModal(modal) { if (modal) { modal.classList.remove('show'); modal.setAttribute('aria-hidden','true'); } }
  function closeAllModals() { qa('.modal.show').forEach(function(m){ closeModal(m); }); }
  function openAdminSidebar() { refs.adminSidebar.classList.add('open'); refs.adminSidebarOverlay.classList.add('show'); }
  function closeAdminSidebar() { refs.adminSidebar.classList.remove('open'); refs.adminSidebarOverlay.classList.remove('show'); }

  function updateDateBadges() {
    var label = S.today + fmtDate(todayISO());
    if (refs.workerDateBadge) refs.workerDateBadge.textContent = label;
    if (refs.adminDateBadge) refs.adminDateBadge.textContent = label;
  }

  function setView(name) {
    refs.loginView.style.display = name === 'login' ? '' : 'none';
    refs.workerView.style.display = name === 'worker' ? '' : 'none';
    refs.adminView.style.display = name === 'admin' ? '' : 'none';
    document.body.classList.toggle('admin-mode', name === 'admin');
  }

  function populateWorkerLogin() {
    var workers = getActiveWorkers();
    var prev = refs.workerLoginSelect.value;
    refs.workerLoginSelect.innerHTML = '<option value="">' + escapeHtml(S.pickWorker) + '</option>' + workers.map(function(w){
      return '<option value="' + escapeHtml(w.id) + '">' + escapeHtml(w.name) + '</option>';
    }).join('');
    if (prev && workers.some(function(w){ return w.id === prev; })) refs.workerLoginSelect.value = prev;
  }

  function getSessionWorker() { if (session.type !== 'worker' || !session.workerId) return null; return getWorker(session.workerId); }

  function handleWorkerLogin() {
    var workerId = refs.workerLoginSelect.value;
    var pin = (refs.workerLoginPin.value || '').trim();
    var worker = getWorker(workerId);
    if (!worker) { showFormError(refs.workerLoginError, S.selectWorker); return; }
    if (!worker.active) { showFormError(refs.workerLoginError, S.accountOff); return; }
    if (worker.pin && worker.pin !== pin) { showFormError(refs.workerLoginError, S.badPin); return; }
    showFormError(refs.workerLoginError, '');
    refs.workerLoginPin.value = '';
    session = { type: 'worker', workerId: worker.id };
    saveState();
    renderWorkerView();
    setView('worker');
  }

  function handleAdminLogin() {
    var pin = (refs.adminLoginPin.value || '').trim();
    var real = (state.settings && state.settings.adminPin) ? String(state.settings.adminPin) : '1234';
    if (pin !== real) { showFormError(refs.adminLoginError, S.badAdminPin); return; }
    showFormError(refs.adminLoginError, '');
    refs.adminLoginPin.value = '';
    session = { type: 'admin', workerId: null };
    saveState();
    renderAdminAll();
    setView('admin');
  }

  function logout() {
    session = { type: null, workerId: null };
    saveState();
    closeAllModals();
    closeAdminSidebar();
    populateWorkerLogin();
    setView('login');
  }

  function restoreSession() {
    if (session.type === 'admin') { renderAdminAll(); setView('admin'); return; }
    if (session.type === 'worker') {
      var w = getSessionWorker();
      if (w && w.active) { renderWorkerView(); setView('worker'); return; }
      session = { type: null, workerId: null }; saveState();
    }
    setView('login');
  }  // ---------- Worker view ----------
  function renderWorkerView() {
    var w = getSessionWorker();
    if (!w) { setView('login'); return; }
    refs.workerWelcome.textContent = S.hello + w.name;
    if (!refs.workDate.value) refs.workDate.value = todayISO();
    var t = calcWorkerTotals(w.id);
    refs.workerStatEarned.textContent = fmtMoney(t.earned);
    refs.workerStatPaid.textContent = fmtMoney(t.paid);
    refs.workerStatAdvance.textContent = fmtMoney(t.advances);
    refs.workerStatBalance.textContent = fmtMoney(t.balance);
    refs.workerStatToday.textContent = fmtMoney(t.todayEarned);
    renderWorkerEntryForm();
    renderWorkerServiceSummary(w.id);
    renderWorkerHistory(w.id);
    renderWorkerStatement(w);
  }

  function renderWorkerEntryForm() {
    var services = getActiveServices();
    var prevSvc = refs.workService.value;
    setSelectOptions(refs.workService, services.map(function(s){ return { value: s.id, label: s.name }; }), S.pickService, prevSvc);
    if (refs.workService.value && !services.some(function(s){return s.id===refs.workService.value;})) refs.workService.value = '';
    syncWorkerTypeSizeOptions();
    updateWorkerPreview();
  }

  function syncWorkerTypeSizeOptions() {
    var serviceId = refs.workService.value;
    var typePrev = refs.workType.value;
    var sizePrev = refs.workSize.value;
    var types = getActiveTypes();
    var sizes = getActiveSizes();
    if (serviceId) {
      var rates = state.rates.filter(function(r){ return r.active && r.serviceId === serviceId; });
      if (rates.length) {
        var typeIds = {}, sizeIds = {}, hasAnyType=false, hasAnySize=false;
        rates.forEach(function(r){ if(r.typeId) typeIds[r.typeId]=true; else hasAnyType=true; if(r.sizeId) sizeIds[r.sizeId]=true; else hasAnySize=true; });
        if (!hasAnyType) types = types.filter(function(t){ return typeIds[t.id]; });
        if (!hasAnySize) sizes = sizes.filter(function(z){ return sizeIds[z.id]; });
      }
    }
    setSelectOptions(refs.workType, types.map(function(t){ return {value:t.id,label:t.name}; }), S.pickType, typePrev);
    if (!types.some(function(t){return t.id===refs.workType.value;})) refs.workType.value = '';
    setSelectOptions(refs.workSize, sizes.map(function(z){ return {value:z.id,label:z.name}; }), S.pickSize, sizePrev);
    if (!sizes.some(function(z){return z.id===refs.workSize.value;})) refs.workSize.value = '';
  }

  function updateWorkerPreview() {
    var serviceId = refs.workService.value;
    var typeId = refs.workType.value;
    var sizeId = refs.workSize.value;
    var qty = toNum(refs.workQty.value);
    var rate = findRate(serviceId, typeId, sizeId);
    var unit = rate ? toNum(rate.unitPrice) : 0;
    var total = clampMoney(unit * qty);
    refs.workUnitPrice.textContent = fmtMoney(unit);
    refs.workTotal.textContent = fmtMoney(total);
    if (!serviceId) refs.workPreviewNote.textContent = S.chooseQty;
    else if (!rate) refs.workPreviewNote.textContent = S.noPrice;
    else refs.workPreviewNote.textContent = S.priceSet + fmtMoney(unit) + S.perUnit;
    return { rate: rate, unit: unit, total: total, qty: qty };
  }

  function handleWorkerSaveEntry(e) {
    e.preventDefault();
    var w = getSessionWorker();
    if (!w) { showFormError(refs.workFormError, S.selectWorker); return; }
    var serviceId = refs.workService.value;
    var typeId = refs.workType.value || '';
    var sizeId = refs.workSize.value || '';
    var qty = toNum(refs.workQty.value);
    var date = refs.workDate.value || todayISO();
    var note = (refs.workNote.value || '').trim();
    if (!serviceId) { showFormError(refs.workFormError, S.pickSvcErr); return; }
    if (!(qty > 0)) { showFormError(refs.workFormError, S.badQty); return; }
    var rate = findRate(serviceId, typeId, sizeId);
    if (!rate) { showFormError(refs.workFormError, S.noRate); return; }
    var unit = clampMoney(rate.unitPrice);
    var total = clampMoney(unit * qty);
    state.entries.push({
      id: uid('e'), workerId: w.id, workerName: w.name, date: date,
      serviceId: serviceId, serviceName: nameOfService(serviceId),
      typeId: typeId, typeName: nameOfType(typeId),
      sizeId: sizeId, sizeName: nameOfSize(sizeId),
      quantity: qty, unitPrice: unit, total: total, note: note, createdAt: Date.now()
    });
    saveState();
    refs.workQty.value = '';
    refs.workNote.value = '';
    showFormError(refs.workFormError, '');
    renderWorkerView();
    renderAdminAllLight();
    showToast(S.saved, 'success');
  }

  function renderWorkerServiceSummary(workerId) {
    var entries = state.entries.filter(function(e){ return e.workerId === workerId; });
    var map = {};
    entries.forEach(function(e){
      var k = (e.serviceId||'')+'|'+(e.typeId||'')+'|'+(e.sizeId||'');
      if (!map[k]) map[k] = { service: entryServiceName(e), type: entryTypeName(e), size: entrySizeName(e), qty: 0, total: 0 };
      map[k].qty += toNum(e.quantity); map[k].total += toNum(e.total);
    });
    var rows = Object.keys(map).map(function(k){ return map[k]; }).sort(function(a,b){ return (a.service+a.type+a.size).localeCompare((b.service+b.type+b.size),'ar'); });
    refs.workerServiceSummaryBody.innerHTML = rows.map(function(r){
      return '<tr><td>'+escapeHtml(r.service)+'</td><td>'+escapeHtml(r.type)+'</td><td>'+escapeHtml(r.size)+'</td><td>'+fmtNum(r.qty)+'</td><td>'+fmtMoney(r.total)+'</td></tr>';
    }).join('');
    refs.workerServiceSummaryEmpty.style.display = rows.length ? 'none' : '';
  }

  function canWorkerEditEntry(entry) {
    var w = getSessionWorker();
    return !!(w && entry && entry.workerId === w.id);
  }

  function workerEditEntry(id) {
    var e = getEntry(id);
    if (!canWorkerEditEntry(e)) { showToast(S.selectWorker, 'error'); return; }
    // open admin-style entry modal prefilled (worker locked to self)
    refs.entryModalTitle.textContent = S.editEntry;
    refs.entryId.value = e.id;
    var w = getSessionWorker();
    refs.entryWorker.innerHTML = '<option value="'+escapeHtml(w.id)+'">'+escapeHtml(w.name)+'</option>';
    refs.entryWorker.value = w.id;
    refs.entryWorker.disabled = true;
    refs.entryDate.value = e.date || todayISO();
    var services = getActiveServices().slice();
    if (e.serviceId && !services.some(function(s){return s.id===e.serviceId;})) { var sv=getService(e.serviceId); if(sv) services.push(sv); }
    refs.entryService.innerHTML = '<option value="">'+escapeHtml(S.pickService)+'</option>' + services.map(function(s){ return '<option value="'+escapeHtml(s.id)+'">'+escapeHtml(s.name)+'</option>'; }).join('');
    refs.entryService.value = e.serviceId || '';
    refs.entryType.value = e.typeId || '';
    refs.entrySize.value = e.sizeId || '';
    syncEntrySelectOptions();
    refs.entryType.value = e.typeId || '';
    refs.entrySize.value = e.sizeId || '';
    syncEntrySelectOptions();
    refs.entryQty.value = String(e.quantity);
    refs.entryUnitPrice.value = String(e.unitPrice);
    refs.entryUnitPrice.readOnly = true;
    refs.entryNote.value = e.note || '';
    showFormError(refs.entryFormError, '');
    updateEntryPreview(false);
    openModal(refs.entryModal);
  }

  function workerDeleteEntry(id) {
    var e = getEntry(id);
    if (!canWorkerEditEntry(e)) { showToast(S.selectWorker, 'error'); return; }
    openConfirm(S.delEntry, S.delEntryTitle, function(){
      state.entries = state.entries.filter(function(x){ return x.id !== id; });
      saveState(); closeModal(refs.confirmModal);
      renderWorkerView(); renderAdminAllLight();
      showToast(S.deleted, 'success');
    }, 'btn-danger');
  }

  function renderWorkerHistory(workerId) {
    var rows = state.entries.filter(function(e){ return e.workerId === workerId; })
      .sort(function(a,b){ return (b.date||'').localeCompare(a.date||'') || (b.createdAt||0)-(a.createdAt||0); }).slice(0, 50);
    refs.workerHistoryBody.innerHTML = rows.map(function(e){
      var actions = '<div class="row-actions">' +
        '<button class="btn btn-ghost btn-xs" data-action="worker-edit-entry" data-id="'+escapeHtml(e.id)+'">'+escapeHtml(S.edit)+'</button>' +
        '<button class="btn btn-danger-soft btn-xs" data-action="worker-delete-entry" data-id="'+escapeHtml(e.id)+'">'+escapeHtml(S.del)+'</button>' +
      '</div>';
      return '<tr><td>'+escapeHtml(fmtDate(e.date))+'</td><td>'+escapeHtml(entryServiceName(e))+'</td><td>'+escapeHtml(entryTypeName(e))+'</td><td>'+escapeHtml(entrySizeName(e))+'</td><td>'+fmtNum(e.quantity)+'</td><td>'+fmtMoney(e.unitPrice)+'</td><td>'+fmtMoney(e.total)+'</td><td>'+escapeHtml(e.note||'\u2014')+'</td><td>'+actions+'</td></tr>';
    }).join('');
    refs.workerHistoryEmpty.style.display = rows.length ? 'none' : '';
  }

  // ---------- Worker statement ----------
  function getWorkerStatementRange() {
    return { from: (refs.workerStatementFrom && refs.workerStatementFrom.value) ? refs.workerStatementFrom.value : '', to: (refs.workerStatementTo && refs.workerStatementTo.value) ? refs.workerStatementTo.value : '' };
  }
  function inRange(dateStr, from, to) {
    if (!dateStr) return false;
    if (from && dateStr < from) return false;
    if (to && dateStr > to) return false;
    return true;
  }
  function renderWorkerStatement(worker) {
    if (!worker) return;
    var range = getWorkerStatementRange();
    var from = range.from, to = range.to;
    var fromV = from || '0000-00-00', toV = to || '9999-99-99';
    var entries = state.entries.filter(function(e){ return e.workerId === worker.id && inRange(e.date, fromV, toV); });
    var payments = state.payments.filter(function(p){ return p.workerId === worker.id && inRange(p.date, fromV, toV); });
    var overall = calcWorkerTotals(worker.id);
    var periodEarned = sum(entries, 'total');
    var periodAdv = 0, periodPaid = 0;
    payments.forEach(function(p){ normalizePaymentKind(p); if (isAdvance(p)) periodAdv += toNum(p.amount); else periodPaid += toNum(p.amount); });
    refs.wsCompanyName.textContent = (state.settings && state.settings.companyName) ? state.settings.companyName : S.company;
    var periodLabel = (from || to) ? (S.period + (from ? fmtDate(from) : '...') + S.to + (to ? fmtDate(to) : '...')) : S.periodAll;
    refs.wsMetaLine.textContent = S.workerLabel + worker.name + (worker.role ? (' - ' + worker.role) : '') + ' | ' + periodLabel + S.totalBalance + fmtMoney(overall.balance);
    refs.wsGeneratedAt.textContent = fmtDate(todayISO());
    refs.wsEarned.textContent = fmtMoney(periodEarned);
    refs.wsAdvances.textContent = fmtMoney(periodAdv);
    refs.wsPaid.textContent = fmtMoney(periodPaid);
    refs.wsBalance.textContent = fmtMoney(periodEarned - periodPaid - periodAdv);

    var map = {};
    entries.forEach(function(e){ var k=(e.serviceId||'')+'|'+(e.typeId||'')+'|'+(e.sizeId||''); if(!map[k]) map[k]={service:entryServiceName(e),type:entryTypeName(e),size:entrySizeName(e),qty:0,total:0}; map[k].qty+=toNum(e.quantity); map[k].total+=toNum(e.total); });
    var srows = Object.keys(map).map(function(k){ return map[k]; }).sort(function(a,b){ return (a.service+a.type+a.size).localeCompare((b.service+b.type+b.size),'ar'); });
    refs.wsSummaryBody.innerHTML = srows.map(function(r){ return '<tr><td>'+escapeHtml(r.service)+'</td><td>'+escapeHtml(r.type)+'</td><td>'+escapeHtml(r.size)+'</td><td>'+fmtNum(r.qty)+'</td><td>'+fmtMoney(r.total)+'</td></tr>'; }).join('');
    refs.wsSummaryEmpty.style.display = srows.length ? 'none' : '';

    var drows = entries.slice().sort(function(a,b){ return (a.date||'').localeCompare(b.date||'') || (a.createdAt||0)-(b.createdAt||0); });
    refs.wsDetailsBody.innerHTML = drows.map(function(e){ return '<tr><td>'+escapeHtml(fmtDate(e.date))+'</td><td>'+escapeHtml(entryServiceName(e))+'</td><td>'+escapeHtml(entryTypeName(e))+'</td><td>'+escapeHtml(entrySizeName(e))+'</td><td>'+fmtNum(e.quantity)+'</td><td>'+fmtMoney(e.unitPrice)+'</td><td>'+fmtMoney(e.total)+'</td><td>'+escapeHtml(e.note||'\u2014')+'</td></tr>'; }).join('');
    refs.wsDetailsEmpty.style.display = drows.length ? 'none' : '';

    var prows = payments.slice().sort(function(a,b){ return (a.date||'').localeCompare(b.date||'') || (a.createdAt||0)-(b.createdAt||0); });
    refs.wsAdvancesBody.innerHTML = prows.map(function(p){ normalizePaymentKind(p); return '<tr><td>'+escapeHtml(fmtDate(p.date))+'</td><td>'+paymentKindBadge(p.kind)+'</td><td>'+fmtMoney(p.amount)+'</td><td>'+escapeHtml(p.note||'\u2014')+'</td></tr>'; }).join('');
    refs.wsAdvancesEmpty.style.display = prows.length ? 'none' : '';
  }
  function printWorkerStatement() {
    var w = getSessionWorker(); if (!w) return;
    renderWorkerStatement(w);
    document.body.classList.add('print-worker-statement');
    setTimeout(function(){ window.print(); setTimeout(function(){ document.body.classList.remove('print-worker-statement'); }, 300); }, 60);
  }
  // ---------- Admin navigation / render ----------
  var adminPageTitles = { dashboard: 'Dashboard', workers: S.allWorkers, services: S.serviceLabel, worklog: 'Worklog', reports: 'Reports', payments: S.addPay, settings: 'Settings' };
  // Arabic titles
  adminPageTitles = { dashboard: '\u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645', workers: '\u0627\u0644\u0639\u0645\u0627\u0644', services: '\u0627\u0644\u062E\u062F\u0645\u0627\u062A \u0648\u0627\u0644\u0623\u0633\u0639\u0627\u0631', worklog: '\u0633\u062C\u0644 \u0627\u0644\u0639\u0645\u0644', reports: '\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631', payments: '\u0627\u0644\u0645\u062F\u0641\u0648\u0639\u0627\u062A \u0648\u0627\u0644\u0645\u0635\u0631\u0648\u0641', settings: '\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A' };

  function goToAdminPage(page) {
    activeAdminPage = page || 'dashboard';
    qa('.side-nav-item[data-admin-page]').forEach(function(btn){ btn.classList.toggle('active', btn.getAttribute('data-admin-page') === activeAdminPage); });
    qa('.admin-page').forEach(function(sec){ sec.classList.toggle('active', sec.id === 'admin-page-' + activeAdminPage); });
    refs.adminTopTitle.textContent = adminPageTitles[activeAdminPage] || adminPageTitles.dashboard;
    closeAdminSidebar();
    renderAdminPage(activeAdminPage);
  }

  function renderAdminAll() {
    if (session.type !== 'admin') return;
    updateDateBadges();
    renderAdminPage(activeAdminPage);
    refs.adminTopTitle.textContent = adminPageTitles[activeAdminPage] || adminPageTitles.dashboard;
  }
  function renderAdminAllLight() {
    if (session.type === 'admin') { renderDashboard(); renderWorkersPage(); renderWorklogPage(); renderPaymentsPage(); renderReports(); }
  }
  function renderAdminPage(page) {
    switch (page) {
      case 'dashboard': renderDashboard(); break;
      case 'workers': renderWorkersPage(); break;
      case 'services': renderServicesPage(); break;
      case 'worklog': renderWorklogPage(); break;
      case 'reports': renderReports(); break;
      case 'payments': renderPaymentsPage(); break;
      case 'settings': renderSettings(); break;
      default: renderDashboard();
    }
  }

  function renderDashboard() {
    var totals = calcOverallTotals();
    refs.dashActiveWorkers.textContent = String(getActiveWorkers().length);
    refs.dashTotalEarned.textContent = fmtMoney(totals.earned);
    refs.dashTotalPaid.textContent = fmtMoney(totals.paid);
    refs.dashTotalAdvances.textContent = fmtMoney(totals.advances);
    refs.dashTotalBalance.textContent = fmtMoney(totals.balance);

    var workers = state.workers.slice().sort(byName);
    refs.dashWorkersBody.innerHTML = workers.map(function(w){
      var t = calcWorkerTotals(w.id); var last = getLastWorkDate(w.id);
      return '<tr><td>'+escapeHtml(w.name)+(w.active?'':' <span class="badge badge-muted">'+escapeHtml(S.inactive)+'</span>')+'</td><td>'+fmtMoney(t.earned)+'</td><td>'+fmtMoney(t.paid)+'</td><td>'+fmtMoney(t.advances)+'</td><td>'+fmtMoney(t.balance)+'</td><td>'+escapeHtml(last ? fmtDate(last) : '\u2014')+'</td></tr>';
    }).join('');
    refs.dashWorkersEmpty.style.display = workers.length ? 'none' : '';

    var recent = state.entries.slice().sort(function(a,b){ return (b.date||'').localeCompare(a.date||'') || (b.createdAt||0)-(a.createdAt||0); }).slice(0, 8);
    refs.dashRecentEntriesBody.innerHTML = recent.map(function(e){
      return '<tr><td>'+escapeHtml(fmtDate(e.date))+'</td><td>'+escapeHtml(workerName(e.workerId, e.workerName))+'</td><td>'+escapeHtml(entryServiceName(e))+'</td><td>'+escapeHtml(entryTypeName(e))+'</td><td>'+escapeHtml(entrySizeName(e))+'</td><td>'+fmtNum(e.quantity)+'</td><td>'+fmtMoney(e.total)+'</td></tr>';
    }).join('');
    refs.dashRecentEntriesEmpty.style.display = recent.length ? 'none' : '';
  }

  // ---------- Workers admin ----------
  function renderWorkersPage() {
    var rows = state.workers.slice().sort(byName);
    refs.workersTableBody.innerHTML = rows.map(function(w){
      var t = calcWorkerTotals(w.id);
      return '<tr><td><strong>'+escapeHtml(w.name)+'</strong></td><td>'+escapeHtml(w.role || '\u2014')+'</td><td>'+(w.pin ? '<span class="badge badge-muted">'+escapeHtml(S.protected)+'</span>' : '<span class="muted-note">'+escapeHtml(S.noPin)+'</span>')+'</td><td>'+(w.active ? '<span class="badge badge-success">'+escapeHtml(S.active)+'</span>' : '<span class="badge badge-muted">'+escapeHtml(S.inactive)+'</span>')+'</td><td>'+fmtMoney(t.earned)+'</td><td>'+fmtMoney(t.paid)+'</td><td>'+fmtMoney(t.advances)+'</td><td>'+fmtMoney(t.balance)+'</td>'+
        '<td><div class="row-actions"><button class="btn btn-ghost btn-xs" data-action="admin-edit-worker" data-id="'+escapeHtml(w.id)+'">'+escapeHtml(S.edit)+'</button><button class="btn btn-ghost btn-xs" data-action="admin-pay-worker" data-id="'+escapeHtml(w.id)+'">'+escapeHtml(S.payAdvance)+'</button><button class="btn btn-danger-soft btn-xs" data-action="admin-delete-worker" data-id="'+escapeHtml(w.id)+'">'+escapeHtml(S.del)+'</button></div></td></tr>';
    }).join('');
    refs.workersEmpty.style.display = rows.length ? 'none' : '';
  }

  function openWorkerModal(id) {
    var w = id ? getWorker(id) : null;
    refs.workerModalTitle.textContent = w ? S.editWorker : S.addWorker;
    refs.workerId.value = w ? w.id : '';
    refs.workerName.value = w ? w.name : '';
    refs.workerRole.value = w ? (w.role || '') : '';
    refs.workerPin.value = w ? (w.pin || '') : '';
    refs.workerActive.value = w ? String(!!w.active) : 'true';
    showFormError(refs.workerFormError, '');
    openModal(refs.workerModal);
  }

  function saveWorker(e) {
    e.preventDefault();
    var id = refs.workerId.value;
    var name = (refs.workerName.value || '').trim();
    var role = (refs.workerRole.value || '').trim();
    var pin = (refs.workerPin.value || '').trim();
    var active = refs.workerActive.value === 'true';
    if (!name) { showFormError(refs.workerFormError, S.nameReq); return; }
    var dup = state.workers.find(function(w){ return normalizeName(w.name) === normalizeName(name) && w.id !== id; });
    if (dup) { showFormError(refs.workerFormError, S.nameDup); return; }
    if (id) {
      var w = getWorker(id); if (!w) { showFormError(refs.workerFormError, S.workerNotFound); return; }
      w.name = name; w.role = role; w.pin = pin; w.active = active;
    } else {
      state.workers.push({ id: uid('wrk'), name: name, role: role, pin: pin, active: active });
    }
    saveState(); closeModal(refs.workerModal); populateWorkerLogin();
    renderWorkersPage(); renderDashboard(); renderWorklogPage(); renderReports(); renderPaymentsPage();
    if (session.type === 'worker') renderWorkerView();
    showToast(S.savedWorker, 'success');
  }

  function deleteWorker(id) {
    var w = getWorker(id); if (!w) return;
    var hasEntries = state.entries.some(function(e){ return e.workerId === id; });
    var hasPays = state.payments.some(function(p){ return p.workerId === id; });
    var msg = S.delWorkerMsg + w.name + S.delWorkerMsg2 + ((hasEntries||hasPays) ? S.delWorkerWarn : '');
    openConfirm(msg, S.delWorkerTitle, function(){
      state.entries = state.entries.filter(function(e){ return e.workerId !== id; });
      state.payments = state.payments.filter(function(p){ return p.workerId !== id; });
      state.workers = state.workers.filter(function(x){ return x.id !== id; });
      if (session.type === 'worker' && session.workerId === id) { session = { type:null, workerId:null }; }
      saveState(); closeModal(refs.confirmModal); populateWorkerLogin();
      renderAdminAll(); if (session.type==='worker') renderWorkerView(); else if (!session.type) setView('login');
      showToast(S.deleted, 'success');
    }, 'btn-danger');
  }

  // ---------- Services/Types/Sizes ----------
  function renderServicesPage() { renderMasters(); renderRates(); }
  function masterListHtml(items, kind) {
    if (!items.length) return '<div class="master-empty">'+escapeHtml(S.noItems)+'</div>';
    return items.slice().sort(byName).map(function(item){
      return '<div class="master-item"><div class="master-item-name">'+escapeHtml(item.name) + (item.active ? '' : ' <span class="badge badge-muted">'+escapeHtml(S.inactive)+'</span>') + '</div><div class="master-item-actions">'+
        '<button class="btn btn-ghost btn-xs" data-action="toggle-master" data-kind="'+kind+'" data-id="'+escapeHtml(item.id)+'">'+escapeHtml(item.active?S.off:S.on)+'</button>'+
        '<button class="btn btn-danger-soft btn-xs" data-action="delete-master" data-kind="'+kind+'" data-id="'+escapeHtml(item.id)+'">'+escapeHtml(S.del)+'</button></div></div>';
    }).join('');
  }
  function renderMasters() {
    refs.servicesList.innerHTML = masterListHtml(state.services, 'service');
    refs.typesList.innerHTML = masterListHtml(state.types, 'type');
    refs.sizesList.innerHTML = masterListHtml(state.sizes, 'size');
  }
  function addMaster(kind) {
    var input = kind === 'service' ? refs.newServiceName : (kind === 'type' ? refs.newTypeName : refs.newSizeName);
    var name = (input.value || '').trim();
    if (!name) { showToast(S.enterName, 'error'); return; }
    var list = kind === 'service' ? state.services : (kind === 'type' ? state.types : state.sizes);
    if (list.some(function(x){ return normalizeName(x.name) === normalizeName(name); })) { showToast(S.nameExists, 'error'); return; }
    var prefix = kind === 'service' ? 'svc' : (kind === 'type' ? 'typ' : 'sz');
    list.push({ id: uid(prefix), name: name, active: true });
    input.value = ''; saveState(); renderMasters(); renderRates(); renderWorkerEntryForm(); renderWorklogPage(); renderReports();
    showToast(S.added, 'success');
  }
  function deleteMaster(kind, id) {
    var list = kind === 'service' ? state.services : (kind === 'type' ? state.types : state.sizes);
    var item = list.find(function(x){ return x.id === id; }); if (!item) return;
    var usedInEntries = state.entries.some(function(e){ return (kind==='service' && e.serviceId===id) || (kind==='type' && e.typeId===id) || (kind==='size' && e.sizeId===id); });
    var usedInRates = state.rates.some(function(r){ return (kind==='service' && r.serviceId===id) || (kind==='type' && r.typeId===id) || (kind==='size' && r.sizeId===id); });
    var msg = S.delMasterMsg + item.name + ( (usedInEntries||usedInRates) ? S.delMasterWarn : S.delWorkerMsg2 );
    openConfirm(msg, S.delTitle, function(){
      if (kind === 'service') state.services = state.services.filter(function(x){ return x.id !== id; });
      if (kind === 'type') state.types = state.types.filter(function(x){ return x.id !== id; });
      if (kind === 'size') state.sizes = state.sizes.filter(function(x){ return x.id !== id; });
      state.rates = state.rates.filter(function(r){
        if (kind==='service' && r.serviceId===id) return false;
        if (kind==='type' && r.typeId===id) return false;
        if (kind==='size' && r.sizeId===id) return false;
        return true;
      });
      saveState(); closeModal(refs.confirmModal); renderServicesPage(); renderWorkerEntryForm(); renderWorklogPage(); renderReports();
      showToast(S.deleted, 'success');
    }, 'btn-danger');
  }
  function toggleMaster(kind, id) {
    var list = kind === 'service' ? state.services : (kind === 'type' ? state.types : state.sizes);
    var item = list.find(function(x){ return x.id === id; }); if (!item) return;
    item.active = !item.active; saveState(); renderServicesPage(); renderWorkerEntryForm();
    showToast(item.active ? S.on : S.off, 'success');
  }
  // ---------- Reports ----------
  function getReportFilters() {
    return { from: refs.reportFrom.value || '', to: refs.reportTo.value || '', workerId: refs.reportWorker.value || 'all', serviceId: refs.reportService.value || 'all' };
  }

  function renderReports() {
    var f = getReportFilters();
    refs.reportWorker.innerHTML = '<option value="all">'+escapeHtml(S.allWorkers)+'</option>' + state.workers.slice().sort(byName).map(function(w){ return '<option value="'+escapeHtml(w.id)+'"'+(w.id===f.workerId?' selected':'')+'>'+escapeHtml(w.name)+'</option>'; }).join('');
    refs.reportService.innerHTML = '<option value="all">'+escapeHtml(S.allServices)+'</option>' + state.services.slice().sort(byName).map(function(s){ return '<option value="'+escapeHtml(s.id)+'"'+(s.id===f.serviceId?' selected':'')+'>'+escapeHtml(s.name)+'</option>'; }).join('');
    refs.reportWorker.value = f.workerId; refs.reportService.value = f.serviceId;

    var entries = state.entries.filter(function(e){
      if (f.workerId !== 'all' && e.workerId !== f.workerId) return false;
      if (f.serviceId !== 'all' && e.serviceId !== f.serviceId) return false;
      if (f.from && e.date < f.from) return false;
      if (f.to && e.date > f.to) return false;
      return true;
    });
    var payments = state.payments.filter(function(p){
      if (f.workerId !== 'all' && p.workerId !== f.workerId) return false;
      if (f.from && p.date < f.from) return false;
      if (f.to && p.date > f.to) return false;
      return true;
    });

    refs.reportCompanyName.textContent = (state.settings && state.settings.companyName) ? state.settings.companyName : S.company;
    refs.reportMetaLine.textContent = S.period + (f.from ? fmtDate(f.from) : '...') + S.to + (f.to ? fmtDate(f.to) : '...') + ' | ' + S.workerLabel + (f.workerId === 'all' ? S.allWorkers : workerName(f.workerId)) + ' | ' + S.serviceLabel + (f.serviceId === 'all' ? S.allServices : (nameOfService(f.serviceId) || '\u2014'));
    refs.reportGeneratedAt.textContent = fmtDate(todayISO());

    var totalQty = sum(entries, 'quantity');
    var totalMoney = sum(entries, 'total');
    var adv = 0, paid = 0;
    payments.forEach(function(p){ normalizePaymentKind(p); if (isAdvance(p)) adv += toNum(p.amount); else paid += toNum(p.amount); });
    refs.reportStatCount.textContent = String(entries.length);
    refs.reportStatQty.textContent = fmtNum(totalQty);
    refs.reportStatTotal.textContent = fmtMoney(totalMoney);
    refs.reportStatAdvances.textContent = fmtMoney(adv);
    refs.reportStatPaid.textContent = fmtMoney(paid);
    refs.reportStatBalance.textContent = fmtMoney(totalMoney - adv - paid);

    var map = {};
    entries.forEach(function(e){ var k=(e.serviceId||'')+'|'+(e.typeId||'')+'|'+(e.sizeId||''); if(!map[k]) map[k]={service:entryServiceName(e),type:entryTypeName(e),size:entrySizeName(e),qty:0,total:0}; map[k].qty+=toNum(e.quantity); map[k].total+=toNum(e.total); });
    var srows = Object.keys(map).map(function(k){ return map[k]; }).sort(function(a,b){ return (a.service+a.type+a.size).localeCompare((b.service+b.type+b.size),'ar'); });
    refs.reportSummaryBody.innerHTML = srows.map(function(r){ return '<tr><td>'+escapeHtml(r.service)+'</td><td>'+escapeHtml(r.type)+'</td><td>'+escapeHtml(r.size)+'</td><td>'+fmtNum(r.qty)+'</td><td>'+fmtMoney(r.total)+'</td></tr>'; }).join('');
    refs.reportSummaryEmpty.style.display = srows.length ? 'none' : '';

    var drows = entries.slice().sort(function(a,b){ return (a.date||'').localeCompare(b.date||'') || (a.workerId||'').localeCompare(b.workerId||''); });
    refs.reportDetailsBody.innerHTML = drows.map(function(e){ return '<tr><td>'+escapeHtml(fmtDate(e.date))+'</td><td>'+escapeHtml(workerName(e.workerId, e.workerName))+'</td><td>'+escapeHtml(entryServiceName(e))+'</td><td>'+escapeHtml(entryTypeName(e))+'</td><td>'+escapeHtml(entrySizeName(e))+'</td><td>'+fmtNum(e.quantity)+'</td><td>'+fmtMoney(e.unitPrice)+'</td><td>'+fmtMoney(e.total)+'</td><td>'+escapeHtml(e.note||'\u2014')+'</td></tr>'; }).join('');
    refs.reportDetailsEmpty.style.display = drows.length ? 'none' : '';

    var prows = payments.slice().sort(function(a,b){ return (a.date||'').localeCompare(b.date||'') || (a.createdAt||0)-(b.createdAt||0); });
    refs.reportPaymentsBody.innerHTML = prows.map(function(p){ normalizePaymentKind(p); return '<tr><td>'+escapeHtml(fmtDate(p.date))+'</td><td>'+escapeHtml(workerName(p.workerId, p.workerName))+'</td><td>'+paymentKindBadge(p.kind)+'</td><td>'+fmtMoney(p.amount)+'</td><td>'+escapeHtml(p.note||'\u2014')+'</td></tr>'; }).join('');
    refs.reportPaymentsEmpty.style.display = prows.length ? 'none' : '';
  }

  function printReport() { renderReports(); goToAdminPage('reports'); setTimeout(function(){ window.print(); }, 60); }

  // ---------- Rates ----------
  function renderRates() {
    var rows = state.rates.slice().sort(function(a,b){ var sa=(nameOfService(a.serviceId)+nameOfType(a.typeId)+nameOfSize(a.sizeId)); var sb=(nameOfService(b.serviceId)+nameOfType(b.typeId)+nameOfSize(b.sizeId)); return sa.localeCompare(sb,'ar'); });
    refs.ratesTableBody.innerHTML = rows.map(function(r){
      var svc = getService(r.serviceId); var typ = r.typeId ? getType(r.typeId) : null; var sz = r.sizeId ? getSize(r.sizeId) : null;
      var missing = (!svc) ? ' <span class="badge badge-muted">'+escapeHtml(S.deletedService)+'</span>' : '';
      return '<tr><td>'+escapeHtml(svc?svc.name:'\u2014')+missing+'</td><td>'+escapeHtml(typ?typ.name:'\u2014')+'</td><td>'+escapeHtml(sz?sz.name:'\u2014')+'</td><td>'+fmtMoney(r.unitPrice)+'</td><td>'+(r.active?'<span class="badge badge-success">'+escapeHtml(S.active)+'</span>':'<span class="badge badge-muted">'+escapeHtml(S.inactive)+'</span>')+'</td>'+
        '<td><div class="row-actions"><button class="btn btn-ghost btn-xs" data-action="admin-edit-rate" data-id="'+escapeHtml(r.id)+'">'+escapeHtml(S.edit)+'</button><button class="btn btn-danger-soft btn-xs" data-action="admin-delete-rate" data-id="'+escapeHtml(r.id)+'">'+escapeHtml(S.del)+'</button></div></td></tr>';
    }).join('');
    refs.ratesTableEmpty.style.display = rows.length ? 'none' : '';
  }
  function openRateModal(id) {
    var r = id ? getRate(id) : null;
    refs.rateModalTitle.textContent = r ? S.editRate : S.addRate;
    refs.rateId.value = r ? r.id : '';
    var services = getActiveServices().slice();
    if (r && r.serviceId && !services.some(function(s){return s.id===r.serviceId;})) { var rs=getService(r.serviceId); if(rs) services.push(rs); }
    setSelectOptions(refs.rateService, services.map(function(s){ return {value:s.id,label:s.name}; }), S.pickService, r ? r.serviceId : '');
    var types = getActiveTypes().slice(); if (r && r.typeId && !types.some(function(t){return t.id===r.typeId;})) { var tt=getType(r.typeId); if (tt) types.push(tt); }
    var sizes = getActiveSizes().slice(); if (r && r.sizeId && !sizes.some(function(z){return z.id===r.sizeId;})) { var ss=getSize(r.sizeId); if (ss) sizes.push(ss); }
    setSelectOptions(refs.rateType, types.map(function(t){ return {value:t.id,label:t.name}; }), S.any, r ? (r.typeId||'') : '');
    setSelectOptions(refs.rateSize, sizes.map(function(z){ return {value:z.id,label:z.name}; }), S.any, r ? (r.sizeId||'') : '');
    refs.rateUnitPrice.value = r ? String(toNum(r.unitPrice)) : '';
    refs.rateActive.value = r ? String(!!r.active) : 'true';
    showFormError(refs.rateFormError, ''); openModal(refs.rateModal);
  }
  function saveRate(e) {
    e.preventDefault();
    var id = refs.rateId.value; var serviceId = refs.rateService.value; var typeId = refs.rateType.value || ''; var sizeId = refs.rateSize.value || '';
    var unitPrice = toNum(refs.rateUnitPrice.value); var active = refs.rateActive.value === 'true';
    if (!serviceId) { showFormError(refs.rateFormError, S.pickServiceErr); return; }
    if (!(unitPrice >= 0) || refs.rateUnitPrice.value === '') { showFormError(refs.rateFormError, S.badPrice); return; }
    var dup = state.rates.find(function(r){ return r.id !== id && r.serviceId===serviceId && (r.typeId||'')===typeId && (r.sizeId||'')===sizeId; });
    if (dup) { showFormError(refs.rateFormError, S.dupRate); return; }
    if (id) { var r = getRate(id); if (!r) { showFormError(refs.rateFormError, S.rateNotFound); return; } r.serviceId=serviceId; r.typeId=typeId; r.sizeId=sizeId; r.unitPrice=clampMoney(unitPrice); r.active=active; }
    else { state.rates.push({ id: uid('rate'), serviceId: serviceId, typeId: typeId, sizeId: sizeId, unitPrice: clampMoney(unitPrice), active: active }); }
    saveState(); closeModal(refs.rateModal); renderRates(); renderWorkerEntryForm(); showToast(S.savedRate, 'success');
  }
  function deleteRate(id) {
    var r = getRate(id); if (!r) return;
    openConfirm(S.delRate, S.delRateTitle, function(){ state.rates = state.rates.filter(function(x){ return x.id !== id; }); saveState(); closeModal(refs.confirmModal); renderRates(); renderWorkerEntryForm(); showToast(S.deleted, 'success'); }, 'btn-danger');
  }

  // ---------- Worklog (admin entries) ----------
  function renderWorklogPage() {
    var wv = refs.logWorkerFilter.value || 'all';
    var sv = refs.logServiceFilter.value || 'all';
    var from = refs.logDateFrom.value || '';
    var to = refs.logDateTo.value || '';
    refs.logWorkerFilter.innerHTML = '<option value="all">'+escapeHtml(S.allWorkers)+'</option>' + state.workers.slice().sort(byName).map(function(w){ return '<option value="'+escapeHtml(w.id)+'"'+(w.id===wv?' selected':'')+'>'+escapeHtml(w.name)+'</option>'; }).join('');
    refs.logServiceFilter.innerHTML = '<option value="all">'+escapeHtml(S.allServices)+'</option>' + state.services.slice().sort(byName).map(function(s){ return '<option value="'+escapeHtml(s.id)+'"'+(s.id===sv?' selected':'')+'>'+escapeHtml(s.name)+'</option>'; }).join('');
    refs.logWorkerFilter.value = wv; refs.logServiceFilter.value = sv;

    var rows = state.entries.filter(function(e){
      if (wv !== 'all' && e.workerId !== wv) return false;
      if (sv !== 'all' && e.serviceId !== sv) return false;
      if (from && e.date < from) return false;
      if (to && e.date > to) return false;
      return true;
    }).sort(function(a,b){ return (b.date||'').localeCompare(a.date||'') || (b.createdAt||0)-(a.createdAt||0); });

    refs.worklogTableBody.innerHTML = rows.map(function(e){
      return '<tr><td>'+escapeHtml(fmtDate(e.date))+'</td><td>'+escapeHtml(workerName(e.workerId, e.workerName))+'</td><td>'+escapeHtml(entryServiceName(e))+'</td><td>'+escapeHtml(entryTypeName(e))+'</td><td>'+escapeHtml(entrySizeName(e))+'</td><td>'+fmtNum(e.quantity)+'</td><td>'+fmtMoney(e.unitPrice)+'</td><td>'+fmtMoney(e.total)+'</td><td>'+escapeHtml(e.note||'\u2014')+'</td>'+
        '<td><div class="row-actions"><button class="btn btn-ghost btn-xs" data-action="admin-edit-entry" data-id="'+escapeHtml(e.id)+'">'+escapeHtml(S.edit)+'</button><button class="btn btn-danger-soft btn-xs" data-action="admin-delete-entry" data-id="'+escapeHtml(e.id)+'">'+escapeHtml(S.del)+'</button></div></td></tr>';
    }).join('');
    refs.worklogTableEmpty.style.display = rows.length ? 'none' : '';
  }

  function syncEntrySelectOptions() {
    var serviceId = refs.entryService.value;
    var typePrev = refs.entryType.value;
    var sizePrev = refs.entrySize.value;
    var types = getActiveTypes().slice();
    var sizes = getActiveSizes().slice();
    var curType = typePrev ? getType(typePrev) : null;
    var curSize = sizePrev ? getSize(sizePrev) : null;
    if (curType && !types.some(function(t){return t.id===curType.id;})) types.push(curType);
    if (curSize && !sizes.some(function(z){return z.id===curSize.id;})) sizes.push(curSize);
    if (serviceId) {
      var rates = state.rates.filter(function(r){ return r.active && r.serviceId === serviceId; });
      if (rates.length) {
        var typeIds={}, sizeIds={}, hasAnyType=false, hasAnySize=false;
        rates.forEach(function(r){ if(r.typeId) typeIds[r.typeId]=true; else hasAnyType=true; if(r.sizeId) sizeIds[r.sizeId]=true; else hasAnySize=true; });
        if (!hasAnyType) types = types.filter(function(t){ return typeIds[t.id] || t.id===typePrev; });
        if (!hasAnySize) sizes = sizes.filter(function(z){ return sizeIds[z.id] || z.id===sizePrev; });
      }
    }
    setSelectOptions(refs.entryType, types.map(function(t){ return {value:t.id,label:t.name}; }), S.pickType, typePrev);
    if (!types.some(function(t){return t.id===refs.entryType.value;})) refs.entryType.value='';
    setSelectOptions(refs.entrySize, sizes.map(function(z){ return {value:z.id,label:z.name}; }), S.pickSize, sizePrev);
    if (!sizes.some(function(z){return z.id===refs.entrySize.value;})) refs.entrySize.value='';
  }

  function updateEntryPreview(autoPrice) {
    var serviceId = refs.entryService.value;
    var typeId = refs.entryType.value || '';
    var sizeId = refs.entrySize.value || '';
    var qty = toNum(refs.entryQty.value);
    var rate = findRate(serviceId, typeId, sizeId);
    if (autoPrice && rate) { refs.entryUnitPrice.value = String(toNum(rate.unitPrice)); refs.entryPreviewNote.textContent = S.autoPrice; }
    else if (autoPrice && serviceId && !rate) { refs.entryPreviewNote.textContent = S.noPriceManual; }
    else if (!serviceId) { refs.entryPreviewNote.textContent = S.pickSvcQty; }
    else { refs.entryPreviewNote.textContent = rate ? (S.refPrice + fmtMoney(rate.unitPrice)) : S.noMatch; }
    var unit = toNum(refs.entryUnitPrice.value);
    refs.entryTotalPreview.textContent = fmtMoney(clampMoney(qty * unit));
  }

  function openEntryModal(id) {
    var e = id ? getEntry(id) : null;
    refs.entryModalTitle.textContent = e ? S.editEntry : S.addEntry;
    refs.entryId.value = e ? e.id : '';
    var workers = state.workers.slice().sort(byName);
    refs.entryWorker.innerHTML = '<option value="">'+escapeHtml(S.pickWorker2)+'</option>' + workers.map(function(w){ return '<option value="'+escapeHtml(w.id)+'">'+escapeHtml(w.name)+(w.active?'':escapeHtml(S.stopped))+'</option>'; }).join('');
    refs.entryWorker.disabled = false;
    refs.entryWorker.value = e ? e.workerId : (workers[0] ? workers[0].id : '');
    refs.entryDate.value = e ? e.date : todayISO();
    var services = getActiveServices().slice();
    if (e && e.serviceId && !services.some(function(s){return s.id===e.serviceId;})) { var sv=getService(e.serviceId); if(sv) services.push(sv); }
    refs.entryService.innerHTML = '<option value="">'+escapeHtml(S.pickService)+'</option>' + services.map(function(s){ return '<option value="'+escapeHtml(s.id)+'">'+escapeHtml(s.name)+'</option>'; }).join('');
    refs.entryService.value = e ? e.serviceId : '';
    refs.entryType.value = e ? (e.typeId||'') : '';
    refs.entrySize.value = e ? (e.sizeId||'') : '';
    syncEntrySelectOptions();
    if (e) { refs.entryType.value = e.typeId || ''; refs.entrySize.value = e.sizeId || ''; syncEntrySelectOptions(); refs.entryType.value = e.typeId || ''; refs.entrySize.value = e.sizeId || ''; }
    refs.entryQty.value = e ? String(e.quantity) : '';
    refs.entryUnitPrice.value = e ? String(e.unitPrice) : '';
    refs.entryUnitPrice.readOnly = false;
    refs.entryNote.value = e ? (e.note||'') : '';
    showFormError(refs.entryFormError, '');
    updateEntryPreview(!e);
    if (e) updateEntryPreview(false);
    openModal(refs.entryModal);
  }

  function saveEntry(ev) {
    ev.preventDefault();
    var id = refs.entryId.value; var workerId = refs.entryWorker.value; var date = refs.entryDate.value; var serviceId = refs.entryService.value;
    var typeId = refs.entryType.value || ''; var sizeId = refs.entrySize.value || ''; var qty = toNum(refs.entryQty.value); var unit = toNum(refs.entryUnitPrice.value); var note = (refs.entryNote.value || '').trim();
    var w = getWorker(workerId);
    if (!w) { showFormError(refs.entryFormError, S.pickWorkerErr); return; }
    if (!date) { showFormError(refs.entryFormError, S.pickDate); return; }
    if (!serviceId) { showFormError(refs.entryFormError, S.pickSvcErr); return; }
    if (!(qty > 0)) { showFormError(refs.entryFormError, S.badQty2); return; }
    if (!(unit >= 0) || refs.entryUnitPrice.value === '') { showFormError(refs.entryFormError, S.badUnit); return; }
    var total = clampMoney(qty * unit);
    if (id) {
      var e = getEntry(id); if (!e) { showFormError(refs.entryFormError, S.entryNotFound); return; }
      e.workerId = workerId; e.workerName = w.name; e.date = date; e.serviceId = serviceId; e.serviceName = nameOfService(serviceId);
      e.typeId = typeId; e.typeName = nameOfType(typeId); e.sizeId = sizeId; e.sizeName = nameOfSize(sizeId);
      e.quantity = qty; e.unitPrice = clampMoney(unit); e.total = total; e.note = note;
    } else {
      state.entries.push({ id: uid('e'), workerId: workerId, workerName: w.name, date: date, serviceId: serviceId, serviceName: nameOfService(serviceId), typeId: typeId, typeName: nameOfType(typeId), sizeId: sizeId, sizeName: nameOfSize(sizeId), quantity: qty, unitPrice: clampMoney(unit), total: total, note: note, createdAt: Date.now() });
    }
    saveState(); closeModal(refs.entryModal); renderWorklogPage(); renderDashboard(); renderReports(); renderWorkersPage();
    if (session.type === 'worker' && session.workerId === workerId) renderWorkerView();
    showToast(S.savedEntry, 'success');
  }
  function deleteEntry(id) {
    var e = getEntry(id); if (!e) return;
    openConfirm(S.delEntry, S.delEntryTitle, function(){ var owner=e.workerId; state.entries = state.entries.filter(function(x){ return x.id !== id; }); saveState(); closeModal(refs.confirmModal); renderWorklogPage(); renderDashboard(); renderReports(); renderWorkersPage(); if (session.type==='worker' && session.workerId===owner) renderWorkerView(); showToast(S.deleted, 'success'); }, 'btn-danger');
  }

  // ---------- Payments / Advances ----------
  function renderPaymentsPage() {
    var wf = refs.paymentsWorkerFilter.value || 'all';
    refs.paymentsWorkerFilter.innerHTML = '<option value="all">'+escapeHtml(S.allWorkers)+'</option>' + state.workers.slice().sort(byName).map(function(w){ return '<option value="'+escapeHtml(w.id)+'"'+(w.id===wf?' selected':'')+'>'+escapeHtml(w.name)+'</option>'; }).join('');
    refs.paymentsWorkerFilter.value = wf;

    var rows = state.payments.filter(function(p){ return wf === 'all' || p.workerId === wf; })
      .sort(function(a,b){ return (b.date||'').localeCompare(a.date||'') || (b.createdAt||0)-(a.createdAt||0); });
    refs.paymentsTableBody.innerHTML = rows.map(function(p){
      normalizePaymentKind(p);
      return '<tr><td>'+escapeHtml(fmtDate(p.date))+'</td><td>'+escapeHtml(workerName(p.workerId, p.workerName))+'</td><td>'+paymentKindBadge(p.kind)+'</td><td>'+fmtMoney(p.amount)+'</td><td>'+escapeHtml(p.note||'\u2014')+'</td>'+
        '<td><div class="row-actions"><button class="btn btn-ghost btn-xs" data-action="admin-edit-payment" data-id="'+escapeHtml(p.id)+'">'+escapeHtml(S.edit)+'</button><button class="btn btn-danger-soft btn-xs" data-action="admin-delete-payment" data-id="'+escapeHtml(p.id)+'">'+escapeHtml(S.del)+'</button></div></td></tr>';
    }).join('');
    refs.paymentsTableEmpty.style.display = rows.length ? 'none' : '';
  }

  function updatePaymentBalanceHint() {
    var workerId = refs.paymentWorker.value;
    var amount = toNum(refs.paymentAmount.value);
    var kind = refs.paymentKind.value || 'advance';
    var editingId = refs.paymentId.value;
    if (!workerId) { refs.paymentBalanceValue.textContent = '0'; return; }
    var t = calcWorkerTotals(workerId);
    if (editingId) {
      var old = getPayment(editingId);
      if (old && old.workerId === workerId) {
        if (normalizePaymentKind(old) === 'advance') t.advances -= toNum(old.amount); else t.paid -= toNum(old.amount);
        t.balance = t.earned - t.paid - t.advances;
      }
    }
    // both advance and wage reduce remaining balance owed to worker
    var bal = t.balance - amount;
    refs.paymentBalanceValue.textContent = fmtMoney(bal);
  }

  function openPaymentModal(id, presetWorkerId) {
    if (session.type !== 'admin') return; // admin only
    var p = id ? getPayment(id) : null;
    refs.paymentModalTitle.textContent = p ? S.editPay : S.addPay;
    refs.paymentId.value = p ? p.id : '';
    refs.paymentWorker.disabled = false;
    refs.paymentWorker.innerHTML = '<option value="">'+escapeHtml(S.pickWorker2)+'</option>' + state.workers.slice().sort(byName).map(function(w){ return '<option value="'+escapeHtml(w.id)+'">'+escapeHtml(w.name)+(w.active?'':escapeHtml(S.stopped))+'</option>'; }).join('');
    refs.paymentWorker.value = p ? p.workerId : (presetWorkerId || '');
    refs.paymentKind.value = p ? normalizePaymentKind(p) : 'advance';
    refs.paymentAmount.value = p ? String(toNum(p.amount)) : '';
    refs.paymentDate.value = p ? p.date : todayISO();
    refs.paymentNote.value = p ? (p.note || '') : '';
    showFormError(refs.paymentFormError, '');
    updatePaymentBalanceHint();
    openModal(refs.paymentModal);
  }

  function savePayment(e) {
    e.preventDefault();
    var id = refs.paymentId.value; var workerId = refs.paymentWorker.value; var kind = refs.paymentKind.value === 'wage' ? 'wage' : 'advance';
    var amount = toNum(refs.paymentAmount.value); var date = refs.paymentDate.value; var note = (refs.paymentNote.value || '').trim();
    var w = getWorker(workerId);
    if (!w) { showFormError(refs.paymentFormError, S.pickWorkerErr); return; }
    if (!(amount > 0)) { showFormError(refs.paymentFormError, S.badAmount); return; }
    if (!date) { showFormError(refs.paymentFormError, S.pickDate); return; }
    if (id) {
      var p = getPayment(id); if (!p) { showFormError(refs.paymentFormError, S.recNotFound); return; }
      p.workerId = workerId; p.workerName = w.name; p.amount = clampMoney(amount); p.date = date; p.note = note; p.kind = kind;
    } else {
      state.payments.push({ id: uid('p'), workerId: workerId, workerName: w.name, amount: clampMoney(amount), date: date, note: note, kind: kind, createdAt: Date.now() });
    }
    saveState(); closeModal(refs.paymentModal);
    if (session.type === 'admin') { renderPaymentsPage(); renderDashboard(); renderWorkersPage(); renderReports(); }
    if (session.type === 'worker' && session.workerId === workerId) { renderWorkerView(); }
    if (session.type === 'admin') { /* also refresh worker view not needed */ }
    renderAdminAllLight();
    if (session.type === 'worker') renderWorkerView();
    showToast(kind === 'advance' ? S.savedAdvance : S.savedWage, 'success');
  }

  function deletePayment(id) {
    var p = getPayment(id); if (!p) return;
    openConfirm(S.delEntry, S.delTitle, function(){ var owner=p.workerId; state.payments = state.payments.filter(function(x){ return x.id !== id; }); saveState(); closeModal(refs.confirmModal); if (session.type==='admin') { renderPaymentsPage(); renderDashboard(); renderWorkersPage(); renderReports(); } if (session.type==='worker' && session.workerId===owner) renderWorkerView(); renderAdminAllLight(); if (session.type==='worker') renderWorkerView(); showToast(S.deleted, 'success'); }, 'btn-danger');
  }
  // ---------- Reports ----------
  function getReportFilters() {
    return { from: refs.reportFrom.value || '', to: refs.reportTo.value || '', workerId: refs.reportWorker.value || 'all', serviceId: refs.reportService.value || 'all' };
  }

  function renderReports() {
    var f = getReportFilters();
    refs.reportWorker.innerHTML = '<option value="all">'+escapeHtml(S.allWorkers)+'</option>' + state.workers.slice().sort(byName).map(function(w){ return '<option value="'+escapeHtml(w.id)+'"'+(w.id===f.workerId?' selected':'')+'>'+escapeHtml(w.name)+'</option>'; }).join('');
    refs.reportService.innerHTML = '<option value="all">'+escapeHtml(S.allServices)+'</option>' + state.services.slice().sort(byName).map(function(s){ return '<option value="'+escapeHtml(s.id)+'"'+(s.id===f.serviceId?' selected':'')+'>'+escapeHtml(s.name)+'</option>'; }).join('');
    refs.reportWorker.value = f.workerId; refs.reportService.value = f.serviceId;

    var entries = state.entries.filter(function(e){
      if (f.workerId !== 'all' && e.workerId !== f.workerId) return false;
      if (f.serviceId !== 'all' && e.serviceId !== f.serviceId) return false;
      if (f.from && e.date < f.from) return false;
      if (f.to && e.date > f.to) return false;
      return true;
    });
    var payments = state.payments.filter(function(p){
      if (f.workerId !== 'all' && p.workerId !== f.workerId) return false;
      if (f.from && p.date < f.from) return false;
      if (f.to && p.date > f.to) return false;
      return true;
    });

    refs.reportCompanyName.textContent = (state.settings && state.settings.companyName) ? state.settings.companyName : S.company;
    refs.reportMetaLine.textContent = S.period + (f.from ? fmtDate(f.from) : '...') + S.to + (f.to ? fmtDate(f.to) : '...') + ' | ' + S.workerLabel + (f.workerId === 'all' ? S.allWorkers : workerName(f.workerId)) + ' | ' + S.serviceLabel + (f.serviceId === 'all' ? S.allServices : (nameOfService(f.serviceId) || '\u2014'));
    refs.reportGeneratedAt.textContent = fmtDate(todayISO());

    var totalQty = sum(entries, 'quantity');
    var totalMoney = sum(entries, 'total');
    var adv = 0, paid = 0;
    payments.forEach(function(p){ normalizePaymentKind(p); if (isAdvance(p)) adv += toNum(p.amount); else paid += toNum(p.amount); });
    refs.reportStatCount.textContent = String(entries.length);
    refs.reportStatQty.textContent = fmtNum(totalQty);
    refs.reportStatTotal.textContent = fmtMoney(totalMoney);
    refs.reportStatAdvances.textContent = fmtMoney(adv);
    refs.reportStatPaid.textContent = fmtMoney(paid);
    refs.reportStatBalance.textContent = fmtMoney(totalMoney - adv - paid);

    var map = {};
    entries.forEach(function(e){ var k=(e.serviceId||'')+'|'+(e.typeId||'')+'|'+(e.sizeId||''); if(!map[k]) map[k]={service:entryServiceName(e),type:entryTypeName(e),size:entrySizeName(e),qty:0,total:0}; map[k].qty+=toNum(e.quantity); map[k].total+=toNum(e.total); });
    var srows = Object.keys(map).map(function(k){ return map[k]; }).sort(function(a,b){ return (a.service+a.type+a.size).localeCompare((b.service+b.type+b.size),'ar'); });
    refs.reportSummaryBody.innerHTML = srows.map(function(r){ return '<tr><td>'+escapeHtml(r.service)+'</td><td>'+escapeHtml(r.type)+'</td><td>'+escapeHtml(r.size)+'</td><td>'+fmtNum(r.qty)+'</td><td>'+fmtMoney(r.total)+'</td></tr>'; }).join('');
    refs.reportSummaryEmpty.style.display = srows.length ? 'none' : '';

    var drows = entries.slice().sort(function(a,b){ return (a.date||'').localeCompare(b.date||'') || (a.workerId||'').localeCompare(b.workerId||''); });
    refs.reportDetailsBody.innerHTML = drows.map(function(e){ return '<tr><td>'+escapeHtml(fmtDate(e.date))+'</td><td>'+escapeHtml(workerName(e.workerId, e.workerName))+'</td><td>'+escapeHtml(entryServiceName(e))+'</td><td>'+escapeHtml(entryTypeName(e))+'</td><td>'+escapeHtml(entrySizeName(e))+'</td><td>'+fmtNum(e.quantity)+'</td><td>'+fmtMoney(e.unitPrice)+'</td><td>'+fmtMoney(e.total)+'</td><td>'+escapeHtml(e.note||'\u2014')+'</td></tr>'; }).join('');
    refs.reportDetailsEmpty.style.display = drows.length ? 'none' : '';

    var prows = payments.slice().sort(function(a,b){ return (a.date||'').localeCompare(b.date||'') || (a.createdAt||0)-(b.createdAt||0); });
    refs.reportPaymentsBody.innerHTML = prows.map(function(p){ normalizePaymentKind(p); return '<tr><td>'+escapeHtml(fmtDate(p.date))+'</td><td>'+escapeHtml(workerName(p.workerId, p.workerName))+'</td><td>'+paymentKindBadge(p.kind)+'</td><td>'+fmtMoney(p.amount)+'</td><td>'+escapeHtml(p.note||'\u2014')+'</td></tr>'; }).join('');
    refs.reportPaymentsEmpty.style.display = prows.length ? 'none' : '';
  }

  function printReport() { renderReports(); goToAdminPage('reports'); setTimeout(function(){ window.print(); }, 60); }
  // ---------- Settings / data ----------
  function renderSettings() {
    refs.settingCompanyName.value = (state.settings && state.settings.companyName) || '';
    refs.settingCurrency.value = (state.settings && state.settings.currency) || S.currency;
    refs.settingAdminPin.value = '';
    refs.settingAdminPinConfirm.value = '';
    showFormError(refs.settingsError, '');
  }
  function saveSettings(e) {
    e.preventDefault();
    showFormError(refs.settingsError, '');
    var companyName = (refs.settingCompanyName.value || '').trim() || S.company;
    var currencyVal = (refs.settingCurrency.value || '').trim() || S.currency;
    var newPin = (refs.settingAdminPin.value || '').trim();
    var newPin2 = (refs.settingAdminPinConfirm.value || '').trim();
    if (newPin || newPin2) {
      if (newPin.length < 4) { showFormError(refs.settingsError, S.pinShort); return; }
      if (newPin !== newPin2) { showFormError(refs.settingsError, S.pinMismatch); return; }
      state.settings.adminPin = newPin;
    }
    state.settings.companyName = companyName; state.settings.currency = currencyVal;
    saveState(); renderAdminAll(); if (session.type === 'worker') renderWorkerView();
    showToast(S.settingsSaved, 'success');
    refs.settingAdminPin.value = ''; refs.settingAdminPinConfirm.value = '';
  }
  function exportData() {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob); var a = document.createElement('a');
    a.href = url; a.download = 'production-payroll-backup.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    showToast(S.exported, 'success');
  }
  function importData(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function() {
      try {
        var parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.workers) || !Array.isArray(parsed.entries) || !Array.isArray(parsed.payments)) throw new Error('Invalid shape');
        parsed.settings = Object.assign({ companyName: S.company, currency: S.currency, adminPin: '1234' }, parsed.settings || {});
        ['services','types','sizes','rates'].forEach(function(k){ if (!Array.isArray(parsed[k])) parsed[k] = []; });
        parsed.session = { type: null, workerId: null };
        (parsed.payments || []).forEach(function(p){ normalizePaymentKind(p); });
        state = parsed; session = { type: null, workerId: null }; saveState(); closeAllModals(); setView('login'); populateWorkerLogin();
        showToast(S.importOk, 'success');
      } catch (err) { console.error(err); showToast(S.importBad, 'error'); }
      finally { refs.importDataInput.value = ''; }
    };
    reader.readAsText(file);
  }
  function resetData() {
    openConfirm(S.resetMsg, S.resetTitle, function(){
      state = defaultState(); session = { type: null, workerId: null }; state.session = session; saveState();
      closeModal(refs.confirmModal); closeAllModals(); setView('login'); populateWorkerLogin(); showToast(S.resetDone, 'success');
    }, 'btn-danger');
  }
  function openConfirm(message, title, onOk, okClass) {
    refs.confirmModalTitle.textContent = title || S.confirm;
    refs.confirmModalMessage.textContent = message || '';
    refs.confirmOkBtn.className = 'btn ' + (okClass || 'btn-danger');
    confirmCallback = typeof onOk === 'function' ? onOk : null;
    openModal(refs.confirmModal);
  }
  function bindEvents() {
    refs.workerLoginBtn.addEventListener('click', handleWorkerLogin);
    refs.adminLoginBtn.addEventListener('click', handleAdminLogin);
    refs.workerLoginPin.addEventListener('keydown', function(e){ if (e.key === 'Enter') handleWorkerLogin(); });
    refs.adminLoginPin.addEventListener('keydown', function(e){ if (e.key === 'Enter') handleAdminLogin(); });
    refs.workerLoginSelect.addEventListener('change', function(){ showFormError(refs.workerLoginError, ''); });

    refs.workerLogoutBtn.addEventListener('click', logout);
    refs.adminLogoutBtn.addEventListener('click', logout);

    refs.workEntryForm.addEventListener('submit', handleWorkerSaveEntry);
    refs.workService.addEventListener('change', function(){ syncWorkerTypeSizeOptions(); updateWorkerPreview(); });
    refs.workType.addEventListener('change', updateWorkerPreview);
    refs.workSize.addEventListener('change', updateWorkerPreview);
    refs.workQty.addEventListener('input', updateWorkerPreview);
    refs.workDate.addEventListener('change', updateWorkerPreview);

    refs.workerStatementPrintBtn.addEventListener('click', printWorkerStatement);
    refs.workerStatementFrom.addEventListener('change', function(){ var w=getSessionWorker(); if(w) renderWorkerStatement(w); });
    refs.workerStatementTo.addEventListener('change', function(){ var w=getSessionWorker(); if(w) renderWorkerStatement(w); });
    refs.workerStatementThisMonthBtn.addEventListener('click', function(){ var t=todayISO(); refs.workerStatementFrom.value=monthStartISO(t); refs.workerStatementTo.value=monthEndISO(t); var w=getSessionWorker(); if(w) renderWorkerStatement(w); });
    refs.workerStatementAllBtn.addEventListener('click', function(){ refs.workerStatementFrom.value=''; refs.workerStatementTo.value=''; var w=getSessionWorker(); if(w) renderWorkerStatement(w); });

    refs.adminMenuBtn.addEventListener('click', function(){ if (refs.adminSidebar.classList.contains('open')) closeAdminSidebar(); else openAdminSidebar(); });
    refs.adminSidebarOverlay.addEventListener('click', closeAdminSidebar);
    qa('.side-nav-item[data-admin-page]').forEach(function(btn){ btn.addEventListener('click', function(){ goToAdminPage(btn.getAttribute('data-admin-page')); }); });

    refs.dashAddWorkerBtn.addEventListener('click', function(){ openWorkerModal(); });
    if (refs.dashAddAdvanceBtn) refs.dashAddAdvanceBtn.addEventListener('click', function(){ openPaymentModal(null, ''); });
    refs.addWorkerBtn.addEventListener('click', function(){ openWorkerModal(); });
    refs.workerForm.addEventListener('submit', saveWorker);

    refs.addRateBtn.addEventListener('click', function(){ openRateModal(); });
    refs.rateForm.addEventListener('submit', saveRate);
    refs.addServiceBtn.addEventListener('click', function(){ addMaster('service'); });
    refs.addTypeBtn.addEventListener('click', function(){ addMaster('type'); });
    refs.addSizeBtn.addEventListener('click', function(){ addMaster('size'); });
    refs.newServiceName.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); addMaster('service'); } });
    refs.newTypeName.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); addMaster('type'); } });
    refs.newSizeName.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); addMaster('size'); } });

    refs.addEntryBtn.addEventListener('click', function(){ openEntryModal(); });
    refs.logWorkerFilter.addEventListener('change', renderWorklogPage);
    refs.logServiceFilter.addEventListener('change', renderWorklogPage);
    refs.logDateFrom.addEventListener('change', renderWorklogPage);
    refs.logDateTo.addEventListener('change', renderWorklogPage);
    refs.logClearFilters.addEventListener('click', function(){ refs.logWorkerFilter.value='all'; refs.logServiceFilter.value='all'; refs.logDateFrom.value=''; refs.logDateTo.value=''; renderWorklogPage(); });

    refs.entryForm.addEventListener('submit', saveEntry);
    refs.entryWorker.addEventListener('change', function(){ updateEntryPreview(false); });
    refs.entryService.addEventListener('change', function(){ syncEntrySelectOptions(); updateEntryPreview(true); });
    refs.entryType.addEventListener('change', function(){ updateEntryPreview(true); });
    refs.entrySize.addEventListener('change', function(){ updateEntryPreview(true); });
    refs.entryQty.addEventListener('input', function(){ updateEntryPreview(false); });
    refs.entryUnitPrice.addEventListener('input', function(){ updateEntryPreview(false); });

    [refs.reportFrom, refs.reportTo, refs.reportWorker, refs.reportService].forEach(function(el){ if (el) el.addEventListener('change', renderReports); });
    refs.reportThisMonthBtn.addEventListener('click', function(){ var t=todayISO(); refs.reportFrom.value=monthStartISO(t); refs.reportTo.value=monthEndISO(t); renderReports(); });
    refs.reportTodayBtn.addEventListener('click', function(){ var t=todayISO(); refs.reportFrom.value=t; refs.reportTo.value=t; renderReports(); });
    refs.reportClearBtn.addEventListener('click', function(){ refs.reportFrom.value=''; refs.reportTo.value=''; refs.reportWorker.value='all'; refs.reportService.value='all'; renderReports(); });
    refs.printReportBtn.addEventListener('click', printReport);

    refs.addPaymentBtn.addEventListener('click', function(){ openPaymentModal(); });
    refs.paymentForm.addEventListener('submit', savePayment);
    refs.paymentWorker.addEventListener('change', updatePaymentBalanceHint);
    refs.paymentKind.addEventListener('change', updatePaymentBalanceHint);
    refs.paymentAmount.addEventListener('input', updatePaymentBalanceHint);
    refs.paymentsWorkerFilter.addEventListener('change', renderPaymentsPage);

    refs.settingsForm.addEventListener('submit', saveSettings);
    refs.exportDataBtn.addEventListener('click', exportData);
    refs.importDataInput.addEventListener('change', function(e){ var file = e.target.files && e.target.files[0]; importData(file); });
    refs.resetDataBtn.addEventListener('click', resetData);

    document.addEventListener('click', function(e){
      var actionBtn = e.target.closest('[data-action]');
      if (actionBtn) { handleAction(actionBtn.getAttribute('data-action'), actionBtn.getAttribute('data-id'), actionBtn.getAttribute('data-kind')); return; }
      var closer = e.target.closest('[data-close-modal]');
      if (closer) { var modal = closer.closest('.modal'); if (modal) closeModal(modal); }
    });

    refs.confirmOkBtn.addEventListener('click', function(){ if (typeof confirmCallback === 'function') confirmCallback(); });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape') {
        var openModals = qa('.modal.show');
        if (openModals.length) { closeModal(openModals[openModals.length - 1]); return; }
        if (refs.adminSidebar && refs.adminSidebar.classList.contains('open')) closeAdminSidebar();
      }
    });
  }

  function handleAction(action, id, kind) {
    switch (action) {
      case 'admin-edit-worker': openWorkerModal(id); break;
      case 'admin-delete-worker': deleteWorker(id); break;
      case 'admin-pay-worker': openPaymentModal(null, id); break;
      case 'admin-edit-rate': openRateModal(id); break;
      case 'admin-delete-rate': deleteRate(id); break;
      case 'admin-edit-entry': openEntryModal(id); break;
      case 'admin-delete-entry': deleteEntry(id); break;
      case 'admin-edit-payment': openPaymentModal(id); break;
      case 'admin-delete-payment': deletePayment(id); break;
      case 'worker-edit-entry': workerEditEntry(id); break;
      case 'worker-delete-entry': workerDeleteEntry(id); break;
      case 'delete-master': deleteMaster(kind, id); break;
      case 'toggle-master': toggleMaster(kind, id); break;
      default: break;
    }
  }

  function init() {
    cacheRefs();
    state = loadState();
    state.settings = Object.assign({ companyName: S.company, currency: S.currency, adminPin: '1234' }, state.settings || {});
    ['workers','services','types','sizes','rates','entries','payments'].forEach(function(k){ if (!Array.isArray(state[k])) state[k] = []; });
    session = (state.session && typeof state.session === 'object') ? state.session : { type: null, workerId: null };
    if (!session.type) session = { type: null, workerId: null };
    state.workers.forEach(function(w){ if (typeof w.active !== 'boolean') w.active = true; w.pin = String(w.pin || ''); w.name = String(w.name || ''); w.role = String(w.role || ''); });
    state.services.forEach(function(s){ if (typeof s.active !== 'boolean') s.active = true; s.name = String(s.name || ''); });
    state.types.forEach(function(t){ if (typeof t.active !== 'boolean') t.active = true; t.name = String(t.name || ''); });
    state.sizes.forEach(function(s){ if (typeof s.active !== 'boolean') s.active = true; s.name = String(s.name || ''); });
    state.rates.forEach(function(r){ r.unitPrice = toNum(r.unitPrice); if (typeof r.active !== 'boolean') r.active = true; r.typeId = r.typeId || ''; r.sizeId = r.sizeId || ''; });
    state.entries.forEach(function(e){ e.quantity = toNum(e.quantity); e.unitPrice = toNum(e.unitPrice); e.total = toNum(e.total) || (e.quantity * e.unitPrice); e.typeId = e.typeId || ''; e.sizeId = e.sizeId || ''; e.note = e.note || ''; e.workerName = e.workerName || ''; e.serviceName = e.serviceName || ''; e.typeName = e.typeName || ''; e.sizeName = e.sizeName || ''; });
    state.payments.forEach(function(p){ p.amount = toNum(p.amount); p.note = p.note || ''; p.workerName = p.workerName || ''; normalizePaymentKind(p); });
    var t = todayISO();
    if (refs.reportFrom) refs.reportFrom.value = monthStartISO(t);
    if (refs.reportTo) refs.reportTo.value = monthEndISO(t);
    if (refs.workerStatementFrom) refs.workerStatementFrom.value = monthStartISO(t);
    if (refs.workerStatementTo) refs.workerStatementTo.value = monthEndISO(t);
    saveState();
    bindEvents();
    updateDateBadges();
    populateWorkerLogin();
    restoreSession();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
