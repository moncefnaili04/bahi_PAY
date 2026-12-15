/**
 * Production & Payroll Tracker - localStorage based.
 * Includes: daily advance/expense deducted from wage + worker statement print/PDF.
 */

/* js/storage.js - الحالة والتخزين والأدوات المشتركة. عدّل هنا لمنطق البيانات/الحسابات. */

var STORAGE_KEY = 'production_payroll_v2';
var MIGRATION_SOURCE_KEY = 'bahi_pay_migration_source';
var refs = {};
var state = null;
var session = { type: null, workerId: null };
var confirmCallback = null;
var activeAdminPage = 'dashboard';
var backupHandle = null;
var backupTimer = null;
var backupWriteChain = Promise.resolve();
var backupReady = false;
var backupBannerDismissed = false;
var localStorageBlocked = false;
var loadedFromStorage = false;
var BACKUP_DB = 'bahi_pay_backup';
var BACKUP_STORE = 'handles';
var BACKUP_STATE_KEY = 'stateSnapshot';

function dbEnabled() { return !!(window.DB && window.DB.enabled && window.DB.enabled()); }
function cloudMisconfigured() { return !!(window.SUPABASE_CONFIG_PRESENT && !window.SUPABASE_CONFIGURED); }
var USE_DB = dbEnabled();
var cloudReady = false;
var cloudSyncStatus = '';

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
  badWorkerLogin: '\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629.',
  badAdminLogin: '\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0631\u0645\u0632 \u0627\u0644\u0645\u062F\u064A\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D.',
  usernameReq: '\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0637\u0644\u0648\u0628.',
  usernameDup: '\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644.',
  usernameReserved: '\u0647\u0630\u0627 \u0627\u0644\u0627\u0633\u0645 \u0645\u062D\u062C\u0648\u0632 \u0644\u0644\u0645\u062F\u064A\u0631.',
  passwordReq: '\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0645\u0637\u0644\u0648\u0628\u0629.',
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
  noItems: '\u0644\u0627 \u062A\u0648\u062C\u062F \u0639\u0646\u0627\u0635\u0631 \u0628\u0639\u062F.',
  backupLinked: 'تم ربط ملف JSON وستُحفظ التغييرات فيه تلقائياً.',
  backupUnlinked: 'تم فصل ملف JSON.',
  backupSaved: 'تم حفظ نسخة JSON.',
  backupFail: 'تعذر الحفظ في ملف JSON. تحقق من الإذن أو أعد ربط الملف.',
  backupUnsupported: 'هذا المتصفح لا يدعم الحفظ المباشر في ملف. استخدم تصدير JSON.',
  backupNotLinked: 'لم يتم ربط ملف حفظ تلقائي بعد.',
  backupNeedsPermission: 'ملف JSON مرتبط لكنه يحتاج إذن الكتابة. اضغط «ربط ملف JSON» لتفعيله.',
  backupActive: 'الحفظ التلقائي مفعّل إلى ملف JSON.',
  backupPath: 'الملف المرتبط: ',
  backupWriteError: 'تعذر تحديث ملف JSON. تحقق من إذن الملف.',
  restoreFile: 'استعادة من ملف JSON',
  noBackupFile: 'اختر ملف JSON أولاً.'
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
      { id: w1, name: '\u0623\u062D\u0645\u062F', role: '\u0639\u0627\u0645\u0644 \u062A\u0639\u0628\u0626\u0629', username: 'ahmed', pin: '1234', active: true },
      { id: w2, name: '\u0645\u062D\u0645\u062F', role: '\u0639\u0627\u0645\u0644', username: 'mohamed', pin: '1234', active: true }
    ],
    services: [ { id: s1, name: '\u062A\u0639\u0628\u0626\u0629 \u0648\u063A\u0644\u0642', active: true }, { id: s2, name: '\u062A\u063A\u0644\u064A\u0641', active: true } ],
    types: [ { id: t1, name: '\u0645\u0645\u062A\u0627\u0632', active: true }, { id: t2, name: '\u0639\u0627\u062F\u064A', active: true } ],
    sizes: [ { id: z1, name: '\u062C\u0627\u0641\u064A\u0644', active: true }, { id: z2, name: '\u062E\u0644', active: true } ],
    rates: [
      { id: uid('rate'), serviceId: s1, typeId: t1, sizeId: z1, unitPrice: 15, active: true },
      { id: uid('rate'), serviceId: s1, typeId: t2, sizeId: z1, unitPrice: 10, active: true }
    ],
    entries: [
      { id: uid('e'), workerId: w1, workerName: '\u0623\u062D\u0645\u062F', date: t, serviceId: s1, serviceName: '\u062A\u0639\u0628\u0626\u0629 \u0648\u063A\u0644\u0642', typeId: t1, typeName: '\u0645\u0645\u062A\u0627\u0632', sizeId: z1, sizeName: '\u062C\u0627\u0641\u064A\u0644', quantity: 10, unitPrice: 15, total: 150, note: '\u0645\u062B\u0627\u0644', createdAt: Date.now() }
    ],
    payments: [
      { id: uid('p'), workerId: w1, workerName: '\u0623\u062D\u0645\u062F', amount: 50, date: t, note: '\u0645\u0635\u0631\u0648\u0641 \u064A\u0648\u0645\u064A', kind: 'advance', createdAt: Date.now() }
    ],
    session: { type: null, workerId: null }
  };
}

function readLocalSnapshot() {
  try { return localStorage.getItem(STORAGE_KEY); }
  catch (e) { localStorageBlocked = true; return null; }
}
function writeLocalSnapshot(json) {
  try { localStorage.setItem(STORAGE_KEY, json); localStorageBlocked = false; return true; }
  catch (e) { localStorageBlocked = true; return false; }
}
function loadState() {
  try {
    var raw = readLocalSnapshot();
    if (!raw) { loadedFromStorage = false; var d = defaultState(); writeLocalSnapshot(JSON.stringify(d)); return d; }
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('bad');
    parsed.settings = Object.assign({ companyName: S.company, currency: S.currency, adminPin: '1234' }, parsed.settings || {});
    ['workers','services','types','sizes','rates','entries','payments'].forEach(function(k){ if(!Array.isArray(parsed[k])) parsed[k]=[]; });
    if (!parsed.session) parsed.session = { type: null, workerId: null };
    loadedFromStorage = true;
    return parsed;
  } catch (e) {
    loadedFromStorage = false;
    var d2 = defaultState();
    writeLocalSnapshot(JSON.stringify(d2));
    return d2;
  }
}
function countStateRecords(s) {
  if (!s) return 0;
  return ['workers','services','types','sizes','rates','entries','payments'].reduce(function(total, key){
    return total + (Array.isArray(s[key]) ? s[key].length : 0);
  }, 0);
}
function preserveLocalMigrationSource() {
  if (!dbEnabled()) return false;
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    var parsed = JSON.parse(raw);
    if (!parsed || !isMeaningfulState(parsed)) return false;
    var existing = null;
    try {
      var old = localStorage.getItem(MIGRATION_SOURCE_KEY);
      if (old) existing = JSON.parse(old);
    } catch (e) { existing = null; }
    if (existing && isMeaningfulState(existing) && countStateRecords(existing) >= countStateRecords(parsed)) return false;
    localStorage.setItem(MIGRATION_SOURCE_KEY, JSON.stringify(parsed));
    return true;
  } catch (e) {
    console.warn('Preserve local migration source failed:', e);
    return false;
  }
}
function getLocalMigrationSource() {
  try {
    var raw = localStorage.getItem(MIGRATION_SOURCE_KEY) || localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    var parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object' && Array.isArray(parsed.workers)) ? parsed : null;
  } catch (e) {
    return null;
  }
}
function saveState() {
  state.session = session;
  var json = JSON.stringify(state);
  writeLocalSnapshot(json);
  if (!dbEnabled()) saveIdbSnapshot(json);
  if (!dbEnabled()) scheduleJsonBackup();
  updateBackupBanner();
}

function cacheStateLocal() {
  try {
    state.session = session;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) { /* ignore */ }
}

function saveIdbSnapshot(json) {
  if (!window.indexedDB) return;
  openBackupDb().then(function(db){
    var tx = db.transaction(BACKUP_STORE, 'readwrite');
    tx.objectStore(BACKUP_STORE).put(json, BACKUP_STATE_KEY);
  }).catch(function(){});
}
function getIdbSnapshot() {
  if (!window.indexedDB) return Promise.resolve(null);
  return openBackupDb().then(function(db){
    return new Promise(function(resolve, reject){
      var tx = db.transaction(BACKUP_STORE, 'readonly');
      var req = tx.objectStore(BACKUP_STORE).get(BACKUP_STATE_KEY);
      req.onsuccess = function(){ resolve(req.result || null); };
      req.onerror = function(){ reject(req.error); };
    });
  });
}
function restoreFromIdbSnapshotIfMissing() {
  if (loadedFromStorage) return Promise.resolve(false);
  return getIdbSnapshot().then(function(raw){
    if (!raw || typeof raw !== 'string') return false;
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return false;
    parsed.settings = Object.assign({ companyName: S.company, currency: S.currency, adminPin: '1234' }, parsed.settings || {});
    ['workers','services','types','sizes','rates','entries','payments'].forEach(function(k){ if(!Array.isArray(parsed[k])) parsed[k]=[]; });
    if (!parsed.session) parsed.session = { type: null, workerId: null };
    state = parsed;
    session = (state.session && typeof state.session === 'object') ? state.session : { type: null, workerId: null };
    writeLocalSnapshot(JSON.stringify(state));
    loadedFromStorage = true;
    return true;
  }).catch(function(err){
    console.warn('IDB snapshot restore failed:', err);
    return false;
  });
}

// ---------- JSON file backup (File System Access API) ----------
function openBackupDb() {
  return new Promise(function(resolve, reject){
    if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
    var req = indexedDB.open(BACKUP_DB, 1);
    req.onupgradeneeded = function(){ if (!req.result.objectStoreNames.contains(BACKUP_STORE)) req.result.createObjectStore(BACKUP_STORE); };
    req.onsuccess = function(){ resolve(req.result); };
    req.onerror = function(){ reject(req.error); };
  });
}
function getStoredBackupHandle() {
  return openBackupDb().then(function(db){
    return new Promise(function(resolve, reject){
      var tx = db.transaction(BACKUP_STORE, 'readonly');
      var req = tx.objectStore(BACKUP_STORE).get('file');
      req.onsuccess = function(){ resolve(req.result || null); };
      req.onerror = function(){ reject(req.error); };
    });
  });
}
function storeBackupHandle(handle) {
  return openBackupDb().then(function(db){
    return new Promise(function(resolve, reject){
      var tx = db.transaction(BACKUP_STORE, 'readwrite');
      tx.objectStore(BACKUP_STORE).put(handle, 'file');
      tx.oncomplete = function(){ resolve(); };
      tx.onerror = function(){ reject(tx.error); };
    });
  });
}
function clearStoredBackupHandle() {
  return openBackupDb().then(function(db){
    return new Promise(function(resolve, reject){
      var tx = db.transaction(BACKUP_STORE, 'readwrite');
      tx.objectStore(BACKUP_STORE).delete('file');
      tx.oncomplete = function(){ resolve(); };
      tx.onerror = function(){ reject(tx.error); };
    });
  });
}
function backupPermission(handle) {
  if (!handle || typeof handle.queryPermission !== 'function') return Promise.resolve('granted');
  return handle.queryPermission({ mode: 'readwrite' }).catch(function(){ return 'prompt'; });
}
function updateBackupStatus() {
  if (!refs.backupStatus) return;
  if (cloudMisconfigured()) {
    refs.backupStatus.textContent = window.SUPABASE_CLIENT_ERROR || 'إعداد Supabase غير مكتمل.';
    refs.backupStatus.className = 'field-hint backup-status is-warn';
    if (refs.chooseBackupBtn) refs.chooseBackupBtn.textContent = 'مزامنة من Supabase';
    if (refs.backupNowBtn) refs.backupNowBtn.textContent = 'إعادة تحميل البيانات';
    if (refs.disableBackupBtn) refs.disableBackupBtn.textContent = 'فصل الجلسة المحلية';
    updateBackupBanner();
    return;
  }
  if (dbEnabled()) {
    refs.backupStatus.textContent = cloudReady ? ('متصل بقاعدة البيانات. البيانات مشتركة بين الأجهزة. ' + (cloudSyncStatus || '')) : 'Supabase غير مضبوط بعد. ضع رابط المشروع والمفتاح في js/supabase-config.js ثم أعد تحميل الصفحة.';
    refs.backupStatus.className = 'field-hint backup-status ' + (cloudReady ? 'is-on' : 'is-warn');
    if (refs.disableBackupBtn) refs.disableBackupBtn.disabled = false;
    if (refs.backupNowBtn) refs.backupNowBtn.disabled = !cloudReady;
    if (refs.chooseBackupBtn) refs.chooseBackupBtn.textContent = 'مزامنة من Supabase';
    if (refs.backupNowBtn) refs.backupNowBtn.textContent = 'إعادة تحميل البيانات';
    if (refs.disableBackupBtn) refs.disableBackupBtn.textContent = 'فصل الجلسة المحلية';
    updateBackupBanner();
    return;
  }
  var text = S.backupNotLinked;
  var cls = 'field-hint backup-status';
  if (backupHandle) {
    if (backupReady) { text = S.backupActive; cls += ' is-on'; }
    else { text = S.backupNeedsPermission; cls += ' is-warn'; }
    if (backupHandle.name) text += ' ' + S.backupPath + backupHandle.name;
  }
  refs.backupStatus.textContent = text;
  refs.backupStatus.className = cls;
  if (refs.disableBackupBtn) refs.disableBackupBtn.disabled = !backupHandle;
  if (refs.backupNowBtn) refs.backupNowBtn.disabled = !backupHandle;
  updateBackupBanner();
}
function updateBackupBanner() {
  if (!refs.backupBanner) return;
  if (cloudMisconfigured()) {
    if (backupBannerDismissed) { refs.backupBanner.style.display = 'none'; return; }
    refs.backupBanner.style.display = '';
    if (refs.backupBannerTitle) refs.backupBannerTitle.textContent = 'Supabase غير جاهز';
    if (refs.backupBannerText) refs.backupBannerText.textContent = (window.SUPABASE_CLIENT_ERROR || 'أكمل إعداد Supabase.') + ' الوضع المحلي (JSON) يعمل مؤقتاً حتى يكتمل الربط.';
    if (refs.bannerBackupBtn) { refs.bannerBackupBtn.textContent = 'إعادة المحاولة'; refs.bannerBackupBtn.style.display = ''; }
    if (refs.bannerBackupLaterBtn) { refs.bannerBackupLaterBtn.textContent = 'لاحقاً'; refs.bannerBackupLaterBtn.style.display = ''; }
    return;
  }
  if (dbEnabled()) {
    var showDb = !cloudReady;
    refs.backupBanner.style.display = showDb ? '' : 'none';
    if (!showDb) return;
    if (refs.backupBannerTitle) refs.backupBannerTitle.textContent = 'قاعدة البيانات غير مفعّلة';
    if (refs.backupBannerText) refs.backupBannerText.textContent = 'ضع SUPABASE_URL و SUPABASE_ANON_KEY في ملف js/supabase-config.js ثم أعد تحميل المنصة. بعد ذلك ستصبح البيانات مشتركة بين المدير والعمال على كل الأجهزة.';
    if (refs.bannerBackupBtn) { refs.bannerBackupBtn.textContent = 'إعادة المحاولة'; refs.bannerBackupBtn.style.display = ''; }
    if (refs.bannerBackupLaterBtn) refs.bannerBackupLaterBtn.style.display = 'none';
    return;
  }
  if (refs.backupBannerTitle) refs.backupBannerTitle.textContent = 'فعّل الحفظ التلقائي في ملف JSON';
  if (refs.bannerBackupBtn) { refs.bannerBackupBtn.textContent = 'اختيار ملف JSON'; refs.bannerBackupBtn.style.display = ''; }
  if (refs.bannerBackupLaterBtn) { refs.bannerBackupLaterBtn.textContent = 'لاحقاً'; refs.bannerBackupLaterBtn.style.display = ''; }
  var show = !backupReady && !backupBannerDismissed;
  refs.backupBanner.style.display = show ? '' : 'none';
  if (!show || !refs.backupBannerText) return;
  if (backupHandle) {
    refs.backupBannerText.textContent = 'ملف JSON مرتبط، لكن المتصفح يحتاج إذن الكتابة من جديد. اضغط الزر لتفعيل الحفظ التلقائي.';
  } else {
    refs.backupBannerText.textContent = 'اضغط «اختيار ملف JSON» مرة واحدة فقط. بعد ذلك أي تعديل (إضافة عامل، إدخال، مصروف...) يُحفظ تلقائياً داخل هذا الملف ولن تضيع البيانات بعد تحديث المتصفح.';
  }
}
function readJsonBackupFile() {
  if (!backupHandle || typeof backupHandle.getFile !== 'function') return Promise.resolve(null);
  return backupHandle.getFile().then(function(file){ return file.text(); }).then(function(text){
    if (!text || !text.trim()) return null;
    var parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') return null;
    parsed.settings = Object.assign({ companyName: S.company, currency: S.currency, adminPin: '1234' }, parsed.settings || {});
    ['workers','services','types','sizes','rates','entries','payments'].forEach(function(k){ if(!Array.isArray(parsed[k])) parsed[k]=[]; });
    if (!parsed.session) parsed.session = { type: null, workerId: null };
    return parsed;
  }).catch(function(err){
    console.warn('JSON backup read failed:', err);
    return null;
  });
}
function isMeaningfulState(s) {
  if (!s) return false;
  return (s.workers && s.workers.length) || (s.entries && s.entries.length) || (s.payments && s.payments.length) || (s.rates && s.rates.length > 0);
}
function applyRestoredState(parsed) {
  state = parsed;
  session = (state.session && typeof state.session === 'object') ? state.session : { type: null, workerId: null };
  if (!session.type) session = { type: null, workerId: null };
  normalizeState();
  writeLocalSnapshot(JSON.stringify(state));
  saveIdbSnapshot(JSON.stringify(state));
}
function writeJsonBackup(requestPermission) {
  if (!backupHandle || !state) return Promise.resolve(false);
  return backupPermission(backupHandle).then(function(perm){
    if (perm !== 'granted' && requestPermission && typeof backupHandle.requestPermission === 'function') {
      return backupHandle.requestPermission({ mode: 'readwrite' });
    }
    return perm;
  }).then(function(perm){
    if (perm !== 'granted') { backupReady = false; updateBackupStatus(); return false; }
    return backupHandle.createWritable().then(function(writable){
      return writable.write(JSON.stringify(state, null, 2)).then(function(){ return writable.close(); });
    }).then(function(){
      backupReady = true; updateBackupStatus(); return true;
    });
  }).catch(function(err){
    console.warn('JSON backup write failed:', err);
    backupReady = false; updateBackupStatus(); return false;
  });
}
function scheduleJsonBackup() {
  if (!backupHandle) return;
  clearTimeout(backupTimer);
  backupTimer = setTimeout(function(){
    backupWriteChain = backupWriteChain.then(function(){ return writeJsonBackup(false); });
  }, 700);
}
function initJsonBackup() {
  if (dbEnabled()) { updateBackupStatus(); updateBackupBanner(); return Promise.resolve(false); }
  if (!window.indexedDB) { updateBackupStatus(); updateBackupBanner(); return Promise.resolve(false); }
  return getStoredBackupHandle().then(function(handle){
    backupHandle = handle || null;
    if (!backupHandle) { updateBackupStatus(); updateBackupBanner(); return false; }
    return backupPermission(backupHandle).then(function(perm){
      backupReady = perm === 'granted';
      updateBackupStatus();
      if (!backupReady) return false;
      return readJsonBackupFile().then(function(parsed){
        if (parsed && (!loadedFromStorage || (!isMeaningfulState(state) && isMeaningfulState(parsed)))) {
          applyRestoredState(parsed);
          return true;
        }
        // file exists but is empty/default and we have real data -> write ours
        if (state && isMeaningfulState(state)) { writeJsonBackup(false); }
        return false;
      });
    });
  }).catch(function(err){
    console.warn('JSON backup init failed:', err);
    updateBackupStatus();
    updateBackupBanner();
    return false;
  });
}
function resumeJsonBackup(requestPermission) {
  if (!backupHandle) { updateBackupStatus(); updateBackupBanner(); return Promise.resolve(false); }
  return backupPermission(backupHandle).then(function(perm){
    if (perm !== 'granted' && requestPermission && typeof backupHandle.requestPermission === 'function') {
      return backupHandle.requestPermission({ mode: 'readwrite' });
    }
    return perm;
  }).then(function(perm){
    if (perm !== 'granted') {
      backupReady = false; updateBackupStatus(); updateBackupBanner(); return false;
    }
    backupReady = true; updateBackupStatus(); updateBackupBanner();
    return readJsonBackupFile().then(function(parsed){
      if (parsed && (!loadedFromStorage || (!isMeaningfulState(state) && isMeaningfulState(parsed)))) {
        applyRestoredState(parsed);
        renderAdminAll();
        if (session.type === 'worker') renderWorkerView();
      }
      return writeJsonBackup(false);
    });
  }).catch(function(err){
    console.warn('JSON backup resume failed:', err);
    backupReady = false; updateBackupStatus(); updateBackupBanner(); return false;
  });
}
function enableJsonBackup() {
  if (dbEnabled()) { refreshFromCloud(true); return; }
  if (!window.showSaveFilePicker) { showToast(S.backupUnsupported, 'error'); return; }
  if (backupHandle) {
    backupHandle.requestPermission && backupHandle.requestPermission({ mode: 'readwrite' }).then(function(perm){
      if (perm === 'granted') {
        backupReady = true; updateBackupStatus(); updateBackupBanner();
        return readJsonBackupFile().then(function(parsed){
          if (parsed && (!loadedFromStorage || (!isMeaningfulState(state) && isMeaningfulState(parsed)))) {
            applyRestoredState(parsed);
            renderAdminAll();
            if (session.type === 'worker') renderWorkerView();
          }
          return writeJsonBackup(false);
        }).then(function(ok){
          showToast(ok ? S.backupActive : S.backupFail, ok ? 'success' : 'error');
        });
      }
      showToast(S.backupFail, 'error');
    }).catch(function(err){
      console.warn('JSON backup permission failed:', err);
      showToast(S.backupFail, 'error');
    });
    return;
  }
  chooseJsonBackupFile();
}
function chooseJsonBackupFile() {
  if (!window.showSaveFilePicker) { showToast(S.backupUnsupported, 'error'); return; }
  window.showSaveFilePicker({
    suggestedName: 'bahi-pay-data.json',
    types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }]
  }).then(function(handle){
    backupHandle = handle;
    backupBannerDismissed = false;
    return storeBackupHandle(handle).then(function(){ return writeJsonBackup(true); });
  }).then(function(ok){
    if (ok) showToast(S.backupLinked, 'success');
    else showToast(S.backupFail, 'error');
    updateBackupStatus();
  }).catch(function(err){
    if (err && err.name === 'AbortError') return;
    console.warn('Choose backup file failed:', err);
    showToast(S.backupFail, 'error');
  });
}
function saveJsonBackupNow() {
  if (dbEnabled()) { refreshFromCloud(true); return; }
  if (!backupHandle) { showToast(S.backupNotLinked, 'error'); return; }
  writeJsonBackup(true).then(function(ok){ showToast(ok ? S.backupSaved : S.backupFail, ok ? 'success' : 'error'); });
}
function disableJsonBackup() {
  if (dbEnabled()) {
    logout().catch(function(){});
    return;
  }
  clearStoredBackupHandle().catch(function(){});
  backupHandle = null; backupReady = false; backupBannerDismissed = false; updateBackupStatus();
  showToast(S.backupUnlinked, 'success');
}

function $(id) { return document.getElementById(id); }
function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

function cacheRefs() {
  var ids = [
    'loginView','workerView','adminView','loginUser','loginPass','loginBtn','loginError',
    'workerWelcome','workerLogoutBtn','adminLogoutBtn','workerDateBadge','adminDateBadge',
    'workerStatEarned','workerStatPaid','workerStatBalance','workerStatToday','workerStatAdvance',
    'workEntryForm','workDate','workService','workType','workSize','workQty','workNote','workUnitPrice','workTotal','workPreviewNote','workFormError','workerServiceSummaryBody','workerServiceSummaryEmpty','workerHistoryBody','workerHistoryEmpty',
    'workerAddAdvanceBtn','workerStatementPrintBtn','workerStatementFrom','workerStatementTo','workerStatementThisMonthBtn','workerStatementAllBtn',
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
    'settingsForm','settingCompanyName','settingCurrency','settingAdminPin','settingAdminPinConfirm','settingsError','backupBanner','backupBannerTitle','backupBannerText','bannerBackupBtn','bannerBackupLaterBtn','chooseBackupBtn','backupNowBtn','disableBackupBtn','backupStatus','migrateLocalBtn','exportDataBtn','importDataInput','resetDataBtn',
    'workerModal','workerForm','workerModalTitle','workerId','workerName','workerRole','workerUsername','workerPassword','workerActive','workerFormError',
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
  updateBackupBanner();
}

function resetLoginForm() {
  if (refs.loginUser) refs.loginUser.value = '';
  if (refs.loginPass) refs.loginPass.value = '';
  showFormError(refs.loginError, '');
}

function findWorkerForLogin(username) {
  var key = normalizeName(username);
  if (!key) return null;
  var byUser = state.workers.find(function(w){ return normalizeName(w.username) === key; });
  if (byUser) return byUser;
  // توافق مع العمال القدامى الذين لم يُحدَّد لهم اسم مستخدم بعد: الدخول باسم العامل.
  return state.workers.find(function(w){ return !w.username && normalizeName(w.name) === key; }) || null;
}

function getSessionWorker() { if (session.type !== 'worker' || !session.workerId) return null; return getWorker(session.workerId); }

async function loadCloudState() {
  var data = await window.DB.fetchAll();
  data.session = { type: session.type, workerId: session.workerId };
  state = Object.assign(defaultState(), data);
  normalizeState();
  cloudReady = true;
  cloudSyncStatus = 'آخر تحديث: ' + new Date().toLocaleTimeString('ar-DZ');
  cacheStateLocal();
  updateBackupStatus();
  return state;
}

async function refreshFromCloud(showToastMsg) {
  if (!dbEnabled()) { updateBackupStatus(); return; }
  try {
    await loadCloudState();
    if (session.type === 'admin') renderAdminAll();
    else if (session.type === 'worker') renderWorkerView();
    if (showToastMsg) showToast('تم تحديث البيانات من قاعدة البيانات.', 'success');
  } catch (e) {
    console.error(e);
    showToast('تعذر تحميل البيانات من Supabase: ' + window.DB.errMsg(e, ''), 'error');
  }
}

function setSessionFromProfile(profile) {
  if (!profile) { session = { type: null, workerId: null }; return; }
  if (profile.role === 'admin') session = { type: 'admin', workerId: null };
  else if (profile.role === 'worker') session = { type: 'worker', workerId: profile.worker_id || profile.workerId || null };
  else session = { type: null, workerId: null };
}

async function handleLogin() {
  var username = (refs.loginUser.value || '').trim();
  var pass = (refs.loginPass.value || '').trim();
  if (!username || !pass) { showFormError(refs.loginError, S.badWorkerLogin); return; }

  if (dbEnabled()) {
    showFormError(refs.loginError, '');
    refs.loginBtn.disabled = true;
    refs.loginBtn.textContent = 'جارٍ تسجيل الدخول...';
    try {
      await window.DB.signIn(username, pass);
      var profile = await window.DB.getProfile();
      if (!profile) throw new Error('لم يتم العثور على حساب هذا المستخدم.');
      await loadCloudState();
      setSessionFromProfile(profile);
      cacheStateLocal();
      refs.loginPass.value = '';
      if (session.type === 'admin') { renderAdminAll(); setView('admin'); }
      else {
        var w = getSessionWorker();
        if (!w) throw new Error('حساب العامل غير مرتبط بسجل عامل.');
        if (!w.active) throw new Error(S.accountOff);
        renderWorkerView(); setView('worker');
      }
    } catch (e) {
      console.error(e);
      var msg = window.DB.errMsg(e, S.badWorkerLogin);
      if (/Invalid login credentials/i.test(msg)) msg = (normalizeName(username) === 'admin') ? S.badAdminLogin : S.badWorkerLogin;
      if (normalizeName(username) === 'admin' && /لم يتم العثور على حساب هذا المستخدم/.test(msg)) {
        msg = 'لم يكتمل إعداد حساب المدير في Supabase. نفّذ خطوة bootstrap_admin الموضحة في README.';
      }
      showFormError(refs.loginError, msg);
      session = { type: null, workerId: null };
      try { await window.DB.signOut(); } catch (_) {}
    } finally {
      refs.loginBtn.disabled = false;
      refs.loginBtn.textContent = 'تسجيل الدخول';
    }
    return;
  }

  if (normalizeName(username) === 'admin') {
    var real = (state.settings && state.settings.adminPin) ? String(state.settings.adminPin) : '1234';
    if (pass !== real) { showFormError(refs.loginError, S.badAdminLogin); return; }
    showFormError(refs.loginError, '');
    refs.loginPass.value = '';
    session = { type: 'admin', workerId: null };
    saveState();
    renderAdminAll();
    setView('admin');
    return;
  }

  var worker = findWorkerForLogin(username);
  if (!worker) { showFormError(refs.loginError, S.badWorkerLogin); return; }
  if (!worker.active) { showFormError(refs.loginError, S.accountOff); return; }
  if (String(worker.pin || '') !== pass) { showFormError(refs.loginError, S.badWorkerLogin); return; }
  showFormError(refs.loginError, '');
  refs.loginPass.value = '';
  session = { type: 'worker', workerId: worker.id };
  saveState();
  renderWorkerView();
  setView('worker');
}

async function logout() {
  session = { type: null, workerId: null };
  if (dbEnabled()) {
    try { await window.DB.signOut(); } catch (e) { console.warn(e); }
    cacheStateLocal();
  } else {
    saveState();
  }
  closeAllModals();
  closeAdminSidebar();
  resetLoginForm();
  setView('login');
}

async function restoreSession() {
  if (dbEnabled()) {
    try {
      var sess = await window.DB.getSession();
      if (!sess) { session = { type: null, workerId: null }; setView('login'); return; }
      var profile = await window.DB.getProfile();
      if (!profile) { await window.DB.signOut(); session = { type: null, workerId: null }; setView('login'); return; }
      await loadCloudState();
      setSessionFromProfile(profile);
      cacheStateLocal();
      if (session.type === 'admin') { renderAdminAll(); setView('admin'); return; }
      if (session.type === 'worker') {
        var w = getSessionWorker();
        if (w && w.active) { renderWorkerView(); setView('worker'); return; }
      }
      await window.DB.signOut();
      session = { type:null, workerId:null };
      setView('login');
      return;
    } catch (e) {
      console.error('restoreSession cloud error', e);
      cloudReady = false;
      session = { type: null, workerId: null };
      updateBackupStatus();
      setView('login');
      showToast('تعذر الاتصال بقاعدة البيانات. تحقق من الإعدادات أو الإنترنت.', 'error');
      return;
    }
  }

  if (session.type === 'admin') { renderAdminAll(); setView('admin'); return; }
  if (session.type === 'worker') {
    var w2 = getSessionWorker();
    if (w2 && w2.active) { renderWorkerView(); setView('worker'); return; }
    session = { type: null, workerId: null }; saveState();
  }
  setView('login');
}
