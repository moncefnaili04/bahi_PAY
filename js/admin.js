/* js/admin.js - واجهة المدير: العمال، الخدمات/الأنواع/الأصناف/الأسعار، سجل العمل، المدفوعات/المصروف، التقارير، الإعدادات. */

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
    var userCell = w.username ? '<span class="username-chip" dir="ltr">'+escapeHtml(w.username)+'</span>' : '<span class="muted-note">'+escapeHtml(S.noPin)+'</span>';
    if (w.pin) userCell += ' <span class="badge badge-muted">'+escapeHtml(S.protected)+'</span>';
    return '<tr><td><strong>'+escapeHtml(w.name)+'</strong></td><td>'+userCell+'</td><td>'+escapeHtml(w.role || '\u2014')+'</td><td>'+(w.active ? '<span class="badge badge-success">'+escapeHtml(S.active)+'</span>' : '<span class="badge badge-muted">'+escapeHtml(S.inactive)+'</span>')+'</td><td>'+fmtMoney(t.earned)+'</td><td>'+fmtMoney(t.paid)+'</td><td>'+fmtMoney(t.advances)+'</td><td>'+fmtMoney(t.balance)+'</td>'+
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
  refs.workerUsername.value = w ? (w.username || '') : '';
  refs.workerPassword.value = dbEnabled() ? '' : (w ? (w.pin || '') : '');
  refs.workerPassword.placeholder = (dbEnabled() && w) ? 'اتركه فارغاً للإبقاء على كلمة المرور' : 'كلمة مرور العامل';
  refs.workerActive.value = w ? String(!!w.active) : 'true';
  showFormError(refs.workerFormError, '');
  openModal(refs.workerModal);
}

async function saveWorker(e) {
  e.preventDefault();
  var id = refs.workerId.value;
  var name = (refs.workerName.value || '').trim();
  var role = (refs.workerRole.value || '').trim();
  var username = (refs.workerUsername.value || '').trim();
  var pin = (refs.workerPassword.value || '').trim();
  var active = refs.workerActive.value === 'true';
  if (!name) { showFormError(refs.workerFormError, S.nameReq); return; }
  if (!username) { showFormError(refs.workerFormError, S.usernameReq); return; }
  if (normalizeName(username) === 'admin') { showFormError(refs.workerFormError, S.usernameReserved); return; }
  var userDup = state.workers.find(function(w){ return normalizeName(w.username) === normalizeName(username) && w.id !== id; });
  if (userDup) { showFormError(refs.workerFormError, S.usernameDup); return; }
  if (!pin && (!id || !dbEnabled())) { showFormError(refs.workerFormError, S.passwordReq); return; }
  var dup = state.workers.find(function(w){ return normalizeName(w.name) === normalizeName(name) && w.id !== id; });
  if (dup) { showFormError(refs.workerFormError, S.nameDup); return; }
  var payload = { id: id || uid('wrk'), name: name, role: role, username: username, pin: pin, active: active };
  try {
    if (dbEnabled()) {
      if (id) await window.DB.updateWorkerAccount(payload, pin || null);
      else await window.DB.createWorkerAccount(payload, pin);
      payload.pin = '';
    }
    if (id) {
      var w = getWorker(id); if (!w) { showFormError(refs.workerFormError, S.workerNotFound); return; }
      w.name = name; w.role = role; w.username = username; w.pin = dbEnabled() ? '' : pin; w.active = active;
    } else {
      state.workers.push(payload);
    }
    if (!dbEnabled()) saveState(); else cacheStateLocal();
    closeModal(refs.workerModal); resetLoginForm();
    renderWorkersPage(); renderDashboard(); renderWorklogPage(); renderReports(); renderPaymentsPage();
    if (session.type === 'worker') renderWorkerView();
    showToast(S.savedWorker, 'success');
  } catch (err) {
    console.error(err);
    showFormError(refs.workerFormError, dbEnabled() ? window.DB.errMsg(err, 'تعذر حفظ العامل.') : 'تعذر الحفظ.');
  }
}

function deleteWorker(id) {
  var w = getWorker(id); if (!w) return;
  var hasEntries = state.entries.some(function(e){ return e.workerId === id; });
  var hasPays = state.payments.some(function(p){ return p.workerId === id; });
  var msg = S.delWorkerMsg + w.name + S.delWorkerMsg2 + ((hasEntries||hasPays) ? S.delWorkerWarn : '');
  openConfirm(msg, S.delWorkerTitle, async function(){
    try {
      if (dbEnabled()) await window.DB.deleteWorkerAccount(id);
      state.entries = state.entries.filter(function(e){ return e.workerId !== id; });
      state.payments = state.payments.filter(function(p){ return p.workerId !== id; });
      state.workers = state.workers.filter(function(x){ return x.id !== id; });
      if (session.type === 'worker' && session.workerId === id) { session = { type:null, workerId:null }; }
      if (!dbEnabled()) saveState(); else cacheStateLocal();
      closeModal(refs.confirmModal); resetLoginForm();
      renderAdminAll(); if (session.type==='worker') renderWorkerView(); else if (!session.type) setView('login');
      showToast(S.deleted, 'success');
    } catch (err) {
      console.error(err);
      showToast(dbEnabled() ? window.DB.errMsg(err, 'تعذر حذف العامل.') : 'تعذر الحذف.', 'error');
    }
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
async function addMaster(kind) {
  var input = kind === 'service' ? refs.newServiceName : (kind === 'type' ? refs.newTypeName : refs.newSizeName);
  var name = (input.value || '').trim();
  if (!name) { showToast(S.enterName, 'error'); return; }
  var list = kind === 'service' ? state.services : (kind === 'type' ? state.types : state.sizes);
  if (list.some(function(x){ return normalizeName(x.name) === normalizeName(name); })) { showToast(S.nameExists, 'error'); return; }
  var prefix = kind === 'service' ? 'svc' : (kind === 'type' ? 'typ' : 'sz');
  var item = { id: uid(prefix), name: name, active: true };
  try {
    if (dbEnabled()) {
      if (kind === 'service') await window.DB.upsertService(item);
      if (kind === 'type') await window.DB.upsertType(item);
      if (kind === 'size') await window.DB.upsertSize(item);
    }
    list.push(item);
    input.value = '';
    if (!dbEnabled()) saveState(); else cacheStateLocal();
    renderMasters(); renderRates(); renderWorkerEntryForm(); renderWorklogPage(); renderReports();
    showToast(S.added, 'success');
  } catch (err) {
    console.error(err);
    showToast(dbEnabled() ? window.DB.errMsg(err, 'تعذر الحفظ.') : 'تعذر الحفظ.', 'error');
  }
}
function deleteMaster(kind, id) {
  var list = kind === 'service' ? state.services : (kind === 'type' ? state.types : state.sizes);
  var item = list.find(function(x){ return x.id === id; }); if (!item) return;
  var usedInEntries = state.entries.some(function(e){ return (kind==='service' && e.serviceId===id) || (kind==='type' && e.typeId===id) || (kind==='size' && e.sizeId===id); });
  var usedInRates = state.rates.some(function(r){ return (kind==='service' && r.serviceId===id) || (kind==='type' && r.typeId===id) || (kind==='size' && r.sizeId===id); });
  var msg = S.delMasterMsg + item.name + ( (usedInEntries||usedInRates) ? S.delMasterWarn : S.delWorkerMsg2 );
  openConfirm(msg, S.delTitle, async function(){
    try {
      if (dbEnabled()) {
        if (kind === 'service') await window.DB.deleteService(id);
        if (kind === 'type') await window.DB.deleteType(id);
        if (kind === 'size') await window.DB.deleteSize(id);
      }
      if (kind === 'service') state.services = state.services.filter(function(x){ return x.id !== id; });
      if (kind === 'type') state.types = state.types.filter(function(x){ return x.id !== id; });
      if (kind === 'size') state.sizes = state.sizes.filter(function(x){ return x.id !== id; });
      state.rates = state.rates.filter(function(r){
        if (kind==='service' && r.serviceId===id) return false;
        if (kind==='type' && r.typeId===id) return false;
        if (kind==='size' && r.sizeId===id) return false;
        return true;
      });
      if (!dbEnabled()) saveState(); else cacheStateLocal();
      closeModal(refs.confirmModal); renderServicesPage(); renderWorkerEntryForm(); renderWorklogPage(); renderReports();
      showToast(S.deleted, 'success');
    } catch (err) {
      console.error(err);
      showToast(dbEnabled() ? window.DB.errMsg(err, 'تعذر الحذف.') : 'تعذر الحذف.', 'error');
    }
  }, 'btn-danger');
}
async function toggleMaster(kind, id) {
  var list = kind === 'service' ? state.services : (kind === 'type' ? state.types : state.sizes);
  var item = list.find(function(x){ return x.id === id; }); if (!item) return;
  var prev = item.active;
  item.active = !item.active;
  try {
    if (dbEnabled()) {
      if (kind === 'service') await window.DB.upsertService(item);
      if (kind === 'type') await window.DB.upsertType(item);
      if (kind === 'size') await window.DB.upsertSize(item);
    }
    if (!dbEnabled()) saveState(); else cacheStateLocal();
    renderServicesPage(); renderWorkerEntryForm();
    showToast(item.active ? S.on : S.off, 'success');
  } catch (err) {
    item.active = prev;
    console.error(err);
    showToast(dbEnabled() ? window.DB.errMsg(err, 'تعذر الحفظ.') : 'تعذر الحفظ.', 'error');
  }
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
async function saveRate(e) {
  e.preventDefault();
  var id = refs.rateId.value; var serviceId = refs.rateService.value; var typeId = refs.rateType.value || ''; var sizeId = refs.rateSize.value || '';
  var unitPrice = toNum(refs.rateUnitPrice.value); var active = refs.rateActive.value === 'true';
  if (!serviceId) { showFormError(refs.rateFormError, S.pickServiceErr); return; }
  if (!(unitPrice >= 0) || refs.rateUnitPrice.value === '') { showFormError(refs.rateFormError, S.badPrice); return; }
  var dup = state.rates.find(function(r){ return r.id !== id && r.serviceId===serviceId && (r.typeId||'')===typeId && (r.sizeId||'')===sizeId; });
  if (dup) { showFormError(refs.rateFormError, S.dupRate); return; }
  var payload = { id: id || uid('rate'), serviceId: serviceId, typeId: typeId, sizeId: sizeId, unitPrice: clampMoney(unitPrice), active: active };
  try {
    if (dbEnabled()) await window.DB.upsertRate(payload);
    if (id) { var r = getRate(id); if (!r) { showFormError(refs.rateFormError, S.rateNotFound); return; } r.serviceId=serviceId; r.typeId=typeId; r.sizeId=sizeId; r.unitPrice=clampMoney(unitPrice); r.active=active; }
    else { state.rates.push(payload); }
    if (!dbEnabled()) saveState(); else cacheStateLocal();
    closeModal(refs.rateModal); renderRates(); renderWorkerEntryForm(); showToast(S.savedRate, 'success');
  } catch (err) {
    console.error(err);
    showFormError(refs.rateFormError, dbEnabled() ? window.DB.errMsg(err, 'تعذر حفظ السعر.') : 'تعذر الحفظ.');
  }
}
function deleteRate(id) {
  var r = getRate(id); if (!r) return;
  openConfirm(S.delRate, S.delRateTitle, async function(){
    try {
      if (dbEnabled()) await window.DB.deleteRate(id);
      state.rates = state.rates.filter(function(x){ return x.id !== id; });
      if (!dbEnabled()) saveState(); else cacheStateLocal();
      closeModal(refs.confirmModal); renderRates(); renderWorkerEntryForm(); showToast(S.deleted, 'success');
    } catch (err) {
      console.error(err);
      showToast(dbEnabled() ? window.DB.errMsg(err, 'تعذر حذف السعر.') : 'تعذر الحذف.', 'error');
    }
  }, 'btn-danger');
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

async function saveEntry(ev) {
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
  var payload = { id: id || uid('e'), workerId: workerId, workerName: w.name, date: date, serviceId: serviceId, serviceName: nameOfService(serviceId), typeId: typeId, typeName: nameOfType(typeId), sizeId: sizeId, sizeName: nameOfSize(sizeId), quantity: qty, unitPrice: clampMoney(unit), total: total, note: note, createdAt: Date.now() };
  try {
    if (dbEnabled()) await window.DB.upsertEntry(payload);
    if (id) {
      var e = getEntry(id); if (!e) { showFormError(refs.entryFormError, S.entryNotFound); return; }
      e.workerId = workerId; e.workerName = w.name; e.date = date; e.serviceId = serviceId; e.serviceName = nameOfService(serviceId);
      e.typeId = typeId; e.typeName = nameOfType(typeId); e.sizeId = sizeId; e.sizeName = nameOfSize(sizeId);
      e.quantity = qty; e.unitPrice = clampMoney(unit); e.total = total; e.note = note;
    } else {
      state.entries.push(payload);
    }
    if (!dbEnabled()) saveState(); else cacheStateLocal();
    closeModal(refs.entryModal); renderWorklogPage(); renderDashboard(); renderReports(); renderWorkersPage();
    if (session.type === 'worker' && session.workerId === workerId) renderWorkerView();
    showToast(S.savedEntry, 'success');
  } catch (err) {
    console.error(err);
    showFormError(refs.entryFormError, dbEnabled() ? window.DB.errMsg(err, 'تعذر حفظ التسجيل.') : 'تعذر الحفظ.');
  }
}
function deleteEntry(id) {
  var e = getEntry(id); if (!e) return;
  openConfirm(S.delEntry, S.delEntryTitle, async function(){
    try {
      var owner=e.workerId;
      if (dbEnabled()) await window.DB.deleteEntry(id);
      state.entries = state.entries.filter(function(x){ return x.id !== id; });
      if (!dbEnabled()) saveState(); else cacheStateLocal();
      closeModal(refs.confirmModal); renderWorklogPage(); renderDashboard(); renderReports(); renderWorkersPage();
      if (session.type==='worker' && session.workerId===owner) renderWorkerView();
      showToast(S.deleted, 'success');
    } catch (err) {
      console.error(err);
      showToast(dbEnabled() ? window.DB.errMsg(err, 'تعذر الحذف.') : 'تعذر الحذف.', 'error');
    }
  }, 'btn-danger');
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
  var isWorker = session.type === 'worker';
  var wSelf = getSessionWorker();
  if (session.type !== 'admin' && !(isWorker && wSelf)) return;
  if (isWorker && id) return; // العامل يضيف مصروفاً جديداً فقط
  var p = id ? getPayment(id) : null;
  refs.paymentModalTitle.textContent = isWorker ? 'إضافة مصروف / سلفة' : (p ? S.editPay : S.addPay);
  refs.paymentId.value = p ? p.id : '';
  if (isWorker) {
    refs.paymentWorker.innerHTML = '<option value="'+escapeHtml(wSelf.id)+'">'+escapeHtml(wSelf.name)+'</option>';
    refs.paymentWorker.value = wSelf.id;
    refs.paymentWorker.disabled = true;
    refs.paymentKind.value = 'advance';
    refs.paymentKind.disabled = true;
  } else {
    refs.paymentWorker.disabled = false;
    refs.paymentWorker.innerHTML = '<option value="">'+escapeHtml(S.pickWorker2)+'</option>' + state.workers.slice().sort(byName).map(function(w){ return '<option value="'+escapeHtml(w.id)+'">'+escapeHtml(w.name)+(w.active?'':escapeHtml(S.stopped))+'</option>'; }).join('');
    refs.paymentWorker.value = p ? p.workerId : (presetWorkerId || '');
    refs.paymentKind.disabled = false;
    refs.paymentKind.value = p ? normalizePaymentKind(p) : 'advance';
  }
  refs.paymentAmount.value = p ? String(toNum(p.amount)) : '';
  refs.paymentDate.value = p ? p.date : todayISO();
  refs.paymentNote.value = p ? (p.note || '') : '';
  showFormError(refs.paymentFormError, '');
  updatePaymentBalanceHint();
  openModal(refs.paymentModal);
}

async function savePayment(e) {
  e.preventDefault();
  var id = refs.paymentId.value; var workerId = refs.paymentWorker.value; var kind = refs.paymentKind.value === 'wage' ? 'wage' : 'advance';
  var amount = toNum(refs.paymentAmount.value); var date = refs.paymentDate.value; var note = (refs.paymentNote.value || '').trim();
  if (session.type === 'worker') {
    var self = getSessionWorker();
    if (!self || id) return;
    workerId = self.id;
    kind = 'advance';
  }
  var w = getWorker(workerId);
  if (!w) { showFormError(refs.paymentFormError, S.pickWorkerErr); return; }
  if (!(amount > 0)) { showFormError(refs.paymentFormError, S.badAmount); return; }
  if (!date) { showFormError(refs.paymentFormError, S.pickDate); return; }
  var payload = { id: id || uid('p'), workerId: workerId, workerName: w.name, amount: clampMoney(amount), date: date, note: note, kind: kind, createdAt: Date.now() };
  try {
    if (dbEnabled()) await window.DB.upsertPayment(payload);
    if (id) {
      var p = getPayment(id); if (!p) { showFormError(refs.paymentFormError, S.recNotFound); return; }
      p.workerId = workerId; p.workerName = w.name; p.amount = clampMoney(amount); p.date = date; p.note = note; p.kind = kind;
    } else {
      state.payments.push(payload);
    }
    if (!dbEnabled()) saveState(); else cacheStateLocal();
    closeModal(refs.paymentModal);
    if (session.type === 'admin') { renderPaymentsPage(); renderDashboard(); renderWorkersPage(); renderReports(); }
    if (session.type === 'worker' && session.workerId === workerId) { renderWorkerView(); }
    renderAdminAllLight();
    if (session.type === 'worker') renderWorkerView();
    showToast(kind === 'advance' ? S.savedAdvance : S.savedWage, 'success');
  } catch (err) {
    console.error(err);
    showFormError(refs.paymentFormError, dbEnabled() ? window.DB.errMsg(err, 'تعذر حفظ العملية.') : 'تعذر الحفظ.');
  }
}

function deletePayment(id) {
  var p = getPayment(id); if (!p) return;
  openConfirm(S.delEntry, S.delTitle, async function(){
    try {
      var owner=p.workerId;
      if (dbEnabled()) await window.DB.deletePayment(id);
      state.payments = state.payments.filter(function(x){ return x.id !== id; });
      if (!dbEnabled()) saveState(); else cacheStateLocal();
      closeModal(refs.confirmModal);
      if (session.type==='admin') { renderPaymentsPage(); renderDashboard(); renderWorkersPage(); renderReports(); }
      if (session.type==='worker' && session.workerId===owner) renderWorkerView();
      renderAdminAllLight();
      if (session.type==='worker') renderWorkerView();
      showToast(S.deleted, 'success');
    } catch (err) {
      console.error(err);
      showToast(dbEnabled() ? window.DB.errMsg(err, 'تعذر الحذف.') : 'تعذر الحذف.', 'error');
    }
  }, 'btn-danger');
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
async function saveSettings(e) {
  e.preventDefault();
  showFormError(refs.settingsError, '');
  var companyName = (refs.settingCompanyName.value || '').trim() || S.company;
  var currencyVal = (refs.settingCurrency.value || '').trim() || S.currency;
  var newPin = (refs.settingAdminPin.value || '').trim();
  var newPin2 = (refs.settingAdminPinConfirm.value || '').trim();
  if (newPin || newPin2) {
    if (newPin.length < 4) { showFormError(refs.settingsError, S.pinShort); return; }
    if (newPin !== newPin2) { showFormError(refs.settingsError, S.pinMismatch); return; }
    if (dbEnabled()) {
      showFormError(refs.settingsError, 'تغيير كلمة مرور المدير يتم من Supabase Auth (Dashboard) للحفاظ على الأمان.');
      return;
    }
    state.settings.adminPin = newPin;
  }
  state.settings.companyName = companyName; state.settings.currency = currencyVal;
  try {
    if (dbEnabled()) await window.DB.upsertSettings(state.settings);
    if (!dbEnabled()) saveState(); else cacheStateLocal();
    renderAdminAll(); if (session.type === 'worker') renderWorkerView();
    showToast(S.settingsSaved, 'success');
    refs.settingAdminPin.value = ''; refs.settingAdminPinConfirm.value = '';
  } catch (err) {
    console.error(err);
    showFormError(refs.settingsError, dbEnabled() ? window.DB.errMsg(err, 'تعذر حفظ الإعدادات.') : 'تعذر الحفظ.');
  }
}
function exportData() {
  var exportState = JSON.parse(JSON.stringify(state || defaultState()));
  exportState.session = { type: null, workerId: null };
  var blob = new Blob([JSON.stringify(exportState, null, 2)], { type: 'application/json' });
  var url = URL.createObjectURL(blob); var a = document.createElement('a');
  a.href = url; a.download = 'production-payroll-backup.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  showToast(S.exported, 'success');
}

async function migrateLocalDataToCloud() {
  if (!dbEnabled() || session.type !== 'admin') return;
  var parsed = getLocalMigrationSource();
  if (!parsed) { showToast('لا توجد بيانات محلية لنقلها.', 'error'); return; }
  try {
    if (!parsed || !Array.isArray(parsed.workers)) throw new Error('bad');
    openConfirm('سيتم رفع البيانات المحلية (العمال/الخدمات/التسجيلات/المدفوعات) إلى قاعدة Supabase المشتركة. لن يتم حذف النسخة المحلية. متابعة؟', 'نقل البيانات إلى Supabase', async function(){
      try {
        refs.migrateLocalBtn.disabled = true;
        refs.migrateLocalBtn.textContent = 'جارٍ النقل...';
        var result = await window.DB.migrateLocalState(parsed);
        await refreshFromCloud(false);
        closeModal(refs.confirmModal);
        var msg = 'تم نقل البيانات إلى Supabase.';
        if (result && result.workerErrors && result.workerErrors.length) msg += ' تنبيه لبعض العمال: ' + result.workerErrors.join(' | ');
        showToast(msg, result && result.workerErrors && result.workerErrors.length ? 'error' : 'success');
      } catch (err) {
        console.error(err);
        showToast('تعذر نقل البيانات: ' + window.DB.errMsg(err,''), 'error');
      } finally {
        refs.migrateLocalBtn.disabled = false;
        refs.migrateLocalBtn.textContent = 'رفع البيانات المحلية إلى Supabase';
      }
    }, 'btn-primary');
  } catch (e) {
    console.error(e);
    showToast('ملف/بيانات محلية غير صالحة.', 'error');
  }
}

function importData(file) {
  if (!file) return;
  var reader = new FileReader();
  reader.onload = async function() {
    try {
      var parsed = JSON.parse(String(reader.result));
      if (!parsed || !Array.isArray(parsed.workers) || !Array.isArray(parsed.entries) || !Array.isArray(parsed.payments)) throw new Error('Invalid shape');
      parsed.settings = Object.assign({ companyName: S.company, currency: S.currency, adminPin: '1234' }, parsed.settings || {});
      ['services','types','sizes','rates'].forEach(function(k){ if (!Array.isArray(parsed[k])) parsed[k] = []; });
      parsed.session = { type: null, workerId: null };
      (parsed.payments || []).forEach(function(p){ normalizePaymentKind(p); });

      if (dbEnabled()) {
        if (session.type !== 'admin') { showToast('استيراد البيانات إلى القاعدة يتطلب حساب المدير.', 'error'); return; }
        var result = await window.DB.migrateLocalState(parsed);
        await refreshFromCloud(false);
        showToast('تم استيراد البيانات إلى Supabase.' + ((result && result.workerErrors && result.workerErrors.length) ? (' تنبيه: ' + result.workerErrors.join(' | ')) : ''), (result && result.workerErrors && result.workerErrors.length) ? 'error' : 'success');
      } else {
        state = parsed; session = { type: null, workerId: null }; saveState(); closeAllModals(); setView('login'); resetLoginForm();
        showToast(S.importOk, 'success');
      }
    } catch (err) { console.error(err); showToast(S.importBad, 'error'); }
    finally { refs.importDataInput.value = ''; }
  };
  reader.readAsText(file);
}
function resetData() {
  if (dbEnabled()) {
    showToast('إعادة التعيين الكاملة معطلة في وضع Supabase للحماية. يمكنك حذف السجلات من اللوحة أو Supabase.', 'error');
    return;
  }
  openConfirm(S.resetMsg, S.resetTitle, function(){
    state = defaultState(); session = { type: null, workerId: null }; state.session = session; saveState();
    closeModal(refs.confirmModal); closeAllModals(); setView('login'); resetLoginForm(); showToast(S.resetDone, 'success');
  }, 'btn-danger');
}
function openConfirm(message, title, onOk, okClass) {
  refs.confirmModalTitle.textContent = title || S.confirm;
  refs.confirmModalMessage.textContent = message || '';
  refs.confirmOkBtn.className = 'btn ' + (okClass || 'btn-danger');
  confirmCallback = typeof onOk === 'function' ? onOk : null;
  openModal(refs.confirmModal);
}
