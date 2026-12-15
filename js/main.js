/* js/main.js - ربط الأحداث وتشغيل التطبيق (bindEvents / init). */
'use strict';

function bindEvents() {
  refs.loginBtn.addEventListener('click', function(){ handleLogin(); });
  [refs.loginUser, refs.loginPass].forEach(function(el){
    el.addEventListener('keydown', function(e){ if (e.key === 'Enter') handleLogin(); });
    el.addEventListener('input', function(){ showFormError(refs.loginError, ''); });
  });

  refs.workerLogoutBtn.addEventListener('click', function(){ logout(); });
  refs.adminLogoutBtn.addEventListener('click', function(){ logout(); });

  refs.workEntryForm.addEventListener('submit', handleWorkerSaveEntry);
  refs.workService.addEventListener('change', function(){ syncWorkerTypeSizeOptions(); updateWorkerPreview(); });
  refs.workType.addEventListener('change', updateWorkerPreview);
  refs.workSize.addEventListener('change', updateWorkerPreview);
  refs.workQty.addEventListener('input', updateWorkerPreview);
  refs.workDate.addEventListener('change', updateWorkerPreview);

  refs.workerStatementPrintBtn.addEventListener('click', printWorkerStatement);
  if (refs.workerAddAdvanceBtn) refs.workerAddAdvanceBtn.addEventListener('click', function(){ var w = getSessionWorker(); if (w) openPaymentModal(null, w.id); });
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
  if (refs.chooseBackupBtn) refs.chooseBackupBtn.addEventListener('click', enableJsonBackup);
  if (refs.backupNowBtn) refs.backupNowBtn.addEventListener('click', saveJsonBackupNow);
  if (refs.disableBackupBtn) refs.disableBackupBtn.addEventListener('click', disableJsonBackup);
  if (refs.bannerBackupBtn) refs.bannerBackupBtn.addEventListener('click', enableJsonBackup);
  if (refs.bannerBackupLaterBtn) refs.bannerBackupLaterBtn.addEventListener('click', function(){
    backupBannerDismissed = true; updateBackupBanner();
  });
  if (refs.migrateLocalBtn) refs.migrateLocalBtn.addEventListener('click', function(){ migrateLocalDataToCloud(); });
  refs.exportDataBtn.addEventListener('click', exportData);
  refs.importDataInput.addEventListener('change', function(e){ var file = e.target.files && e.target.files[0]; importData(file); });
  refs.resetDataBtn.addEventListener('click', resetData);

  document.addEventListener('click', function(e){
    var actionBtn = e.target.closest('[data-action]');
    if (actionBtn) { handleAction(actionBtn.getAttribute('data-action'), actionBtn.getAttribute('data-id'), actionBtn.getAttribute('data-kind')); return; }
    var closer = e.target.closest('[data-close-modal]');
    if (closer) { var modal = closer.closest('.modal'); if (modal) closeModal(modal); }
  });

  refs.confirmOkBtn.addEventListener('click', async function(){
    if (typeof confirmCallback !== 'function') return;
    var fn = confirmCallback;
    confirmCallback = null;
    try {
      await fn();
    } catch (err) {
      console.error(err);
      showToast(dbEnabled() ? (window.DB && window.DB.errMsg ? window.DB.errMsg(err, 'حدث خطأ.') : 'حدث خطأ.') : 'حدث خطأ.', 'error');
    }
  });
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

function normalizeState() {
  state.settings = Object.assign({ companyName: S.company, currency: S.currency, adminPin: '1234' }, state.settings || {});
  ['workers','services','types','sizes','rates','entries','payments'].forEach(function(k){ if (!Array.isArray(state[k])) state[k] = []; });
  session = (state.session && typeof state.session === 'object') ? state.session : { type: null, workerId: null };
  if (!session.type) session = { type: null, workerId: null };
  state.workers.forEach(function(w){ if (typeof w.active !== 'boolean') w.active = true; w.pin = String(w.pin || ''); w.username = String(w.username || ''); w.name = String(w.name || ''); w.role = String(w.role || ''); });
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
}

function finishInit() {
  normalizeState();
  bindEvents();
  updateDateBadges();
  resetLoginForm();
  if (refs.migrateLocalBtn) refs.migrateLocalBtn.style.display = dbEnabled() ? '' : 'none';
  initJsonBackup().then(function(restoredFromFile){
    if (restoredFromFile) {
      normalizeState();
    }
    if (!dbEnabled()) saveState();
    return restoreSession();
  }).catch(function(){
    if (!dbEnabled()) saveState();
    return restoreSession();
  }).finally(function(){
    updateBackupBanner();
  });
}

function init() {
  cacheRefs();
  state = loadState();
  if (dbEnabled()) {
    // In DB mode local cache is only a fallback; real source is Supabase after login.
    // Keep the original local snapshot before any cloud data overwrites it.
    preserveLocalMigrationSource();
    finishInit();
    return;
  }
  restoreFromIdbSnapshotIfMissing().then(function(restored){
    if (restored) console.info('Restored data from internal snapshot.');
  }).catch(function(){}).finally(function(){
    finishInit();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
