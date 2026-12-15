/* js/worker.js - واجهة العامل: إدخال العمل، السجل، كشف الحساب/الفاتورة، تعديل/حذف تسجيل العامل. */

// ---------- Worker view ----------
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

async function handleWorkerSaveEntry(e) {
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
  var payload = {
    id: uid('e'), workerId: w.id, workerName: w.name, date: date,
    serviceId: serviceId, serviceName: nameOfService(serviceId),
    typeId: typeId, typeName: nameOfType(typeId),
    sizeId: sizeId, sizeName: nameOfSize(sizeId),
    quantity: qty, unitPrice: unit, total: total, note: note, createdAt: Date.now()
  };
  try {
    if (dbEnabled()) await window.DB.upsertEntry(payload);
    state.entries.push(payload);
    if (!dbEnabled()) saveState(); else cacheStateLocal();
    refs.workQty.value = '';
    refs.workNote.value = '';
    showFormError(refs.workFormError, '');
    renderWorkerView();
    renderAdminAllLight();
    showToast(S.saved, 'success');
  } catch (err) {
    console.error(err);
    showFormError(refs.workFormError, dbEnabled() ? window.DB.errMsg(err, 'تعذر حفظ التسجيل.') : 'تعذر الحفظ.');
  }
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
  openConfirm(S.delEntry, S.delEntryTitle, async function(){
    try {
      if (dbEnabled()) await window.DB.deleteEntry(id);
      state.entries = state.entries.filter(function(x){ return x.id !== id; });
      if (!dbEnabled()) saveState(); else cacheStateLocal();
      closeModal(refs.confirmModal);
      renderWorkerView(); renderAdminAllLight();
      showToast(S.deleted, 'success');
    } catch (err) {
      console.error(err);
      showToast(dbEnabled() ? window.DB.errMsg(err, 'تعذر الحذف.') : 'تعذر الحذف.', 'error');
    }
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
