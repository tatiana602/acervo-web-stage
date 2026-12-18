import { createProduct, createSpace, filterProducts, validateReceipt } from './model.mjs';

const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const defaults = [{id:'personal',name:'Pessoal'},{id:'family',name:'Família'},{id:'company',name:'Empresa'}];
let db, products = [], spaces = [], activeSpace = 'all', selectedId = null, editingId = null, receiptUrl = null, pendingFile = null;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('acervo-local-v1', 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      database.createObjectStore('products', {keyPath:'id'});
      database.createObjectStore('spaces', {keyPath:'id'});
      database.createObjectStore('receipts', {keyPath:'id'});
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function getAll(store) {
  return new Promise((resolve,reject) => {
    const request = db.transaction(store).objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function getReceipt(id) {
  return new Promise((resolve,reject) => {
    const request = db.transaction('receipts').objectStore('receipts').get(id);
    request.onsuccess = () => resolve(request.result?.file ?? null);
    request.onerror = () => reject(request.error);
  });
}
function write(stores, fn) {
  return new Promise((resolve,reject) => {
    const tx = db.transaction(stores,'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Não foi possível salvar.'));
    try { fn(tx); } catch(error) { tx.abort(); reject(error); }
  });
}
async function refresh() {
  [products, spaces] = await Promise.all([getAll('products'),getAll('spaces')]);
  spaces.sort((a,b) => a.name.localeCompare(b.name,'pt'));
  if (activeSpace !== 'all' && !spaces.some(space => space.id === activeSpace)) activeSpace = 'all';
  render();
}
function labelFor(id) { return spaces.find(s=>s.id===id)?.name ?? 'Espaço removido'; }
function render() {
  $('#space-filters').innerHTML = [{id:'all',name:'Todos'},...spaces].map(s => `<button type="button" class="chip ${activeSpace===s.id?'active':''}" data-space="${escapeHtml(s.id)}" aria-pressed="${activeSpace===s.id}">${escapeHtml(s.name)}</button>`).join('');
  const query = $('#search').value;
  const visible = filterProducts(products,{search:query,spaceId:activeSpace}).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  $('#count').textContent = String(visible.length);
  $('#product-list').innerHTML = visible.map(item => `<button class="product-card" type="button" data-id="${escapeHtml(item.id)}"><span class="card-category">${escapeHtml(item.category)}</span><h3>${escapeHtml(item.name)}</h3><p class="card-meta">${escapeHtml(item.model || item.manufacturer || 'Modelo não informado')}</p><span class="card-foot"><span class="space-tag">${escapeHtml(labelFor(item.spaceId))}</span><span>${item.receiptName?'Comprovante ✓':'Sem comprovante'}</span></span></button>`).join('');
  $('#empty').hidden = visible.length > 0;
  if (!visible.length) {
    $('#empty-title').textContent = products.length ? 'Nenhum produto encontrado' : 'Seu acervo começa aqui';
    $('#empty-copy').textContent = products.length ? 'Tente outra busca ou selecione um espaço diferente.' : 'Adicione um produto e guarde o comprovante junto da ficha.';
    $('#empty-add').hidden = products.length > 0;
  }
  $('#product-space').innerHTML = spaces.map(s=>`<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
}
function startCapture() {
  pendingFile = null;
  $('#camera-input').value = '';
  $('#archive-input').value = '';
  $('#capture-error').hidden = true;
  $('#capture-dialog').showModal();
}
function onCaptureSelected(event) {
  const file = event.target.files[0];
  if (!file) return; // Closing the native picker keeps this step open.
  try {
    pendingFile = validateReceipt(file);
    $('#capture-dialog').close();
    openAdd();
  } catch (error) {
    pendingFile = null;
    $('#capture-error').textContent = error.message;
    $('#capture-error').hidden = false;
  }
}
function openAdd(item = null) {
  editingId = item?.id ?? null;
  if (item) pendingFile = null;
  const form = $('#product-form'); form.reset();
  $('#form-error').hidden = true;
  $('#form-step').textContent = item ? 'FICHA DO PRODUTO' : 'NOVA COMPRA · ETAPA 2 DE 2';
  $('#form-title').textContent = item ? 'Editar produto' : 'Completar ficha';
  $('#receipt-current').textContent = item?.receiptName ? `Atual: ${item.receiptName}. Escolha outro arquivo para substituir.` : pendingFile ? `Selecionado: ${pendingFile.name}. Escolha outro arquivo para substituir.` : '';
  $('#selected-receipt').textContent = pendingFile ? `Comprovante selecionado: ${pendingFile.name}` : '';
  $('#selected-receipt').hidden = !pendingFile;
  if (item) {
    for (const key of ['name','model','manufacturer','category','spaceId','store','purchaseDate','warrantyEnd','manualUrl','notes']) {
      if (form.elements[key]) form.elements[key].value = item[key] ?? '';
    }
  } else {
    $('#product-space').value = activeSpace==='all' ? 'personal' : activeSpace;
  }
  $('#product-dialog').showModal();
}
function validManual(url) { if (!url) return ''; const parsed = new URL(url); if(parsed.protocol!=='https:') throw new Error('O manual precisa usar um endereço https://.'); return parsed.href; }
async function saveProduct(event) {
  event.preventDefault(); const form = event.currentTarget; const error = $('#form-error'); error.hidden = true;
  try {
    const input = Object.fromEntries(new FormData(form));
    input.manualUrl = validManual(input.manualUrl?.trim());
    const file = $('#receipt').files[0] || pendingFile;
    if (file) validateReceipt(file);
    const previous = products.find(p=>p.id===editingId);
    if (file) input.receiptName = file.name;
    else input.receiptName = previous?.receiptName ?? '';
    const item = createProduct(input,spaces);
    if(previous) { item.id = previous.id; item.createdAt = previous.createdAt; }
    await write(['products','receipts'], tx => {
      tx.objectStore('products').put(item);
      if(file) tx.objectStore('receipts').put({id:item.id,file});
    });
    $('#product-dialog').close(); await refresh();
  } catch(e) { error.textContent = e.message || 'Não foi possível salvar o produto.'; error.hidden = false; }
}
function dateLabel(date) { if(!date) return 'Não informado'; const [y,m,d]=date.split('-'); return `${d}/${m}/${y}`; }
async function openDetail(id) {
  const item = products.find(p=>p.id===id); if(!item) return;
  selectedId = id;
  $('#detail-space').textContent = labelFor(item.spaceId)+' · '+item.category;
  $('#detail-name').textContent = item.name;
  const pairs = [['Modelo',item.model],['Fabricante',item.manufacturer],['Loja',item.store],['Compra',dateLabel(item.purchaseDate)],['Garantia informada até',dateLabel(item.warrantyEnd)]];
  $('#detail-content').innerHTML = `<p class="detail-description">${escapeHtml(item.model || 'Modelo ainda não informado')}</p><dl class="detail-fields">${pairs.map(([label,value])=>`<div><dt>${label}</dt><dd>${escapeHtml(value || 'Não informado')}</dd></div>`).join('')}</dl><div class="detail-links">${item.receiptName?'<a id="receipt-link" href="#" target="_blank" rel="noopener">Ver comprovante ↗</a>':''}${item.manualUrl?`<a href="${escapeHtml(item.manualUrl)}" target="_blank" rel="noopener noreferrer">Abrir manual ↗</a>`:''}</div>${item.notes?`<p class="detail-notes">${escapeHtml(item.notes)}</p>`:''}<div class="future-feature"><strong>Em desenvolvimento:</strong> leitura automática da nota, pesquisa de manuais e perguntas com IA. Esta ficha não calcula nem confirma cobertura de garantia.</div>`;
  if(receiptUrl) URL.revokeObjectURL(receiptUrl);
  receiptUrl = null;
  if(item.receiptName) {
    const file = await getReceipt(item.id);
    if(file) { receiptUrl = URL.createObjectURL(file); $('#receipt-link').href = receiptUrl; }
    else $('#receipt-link')?.remove();
  }
  $('#detail-dialog').showModal();
}
function closeDialog(dialog) { dialog.close(); }
$('#product-form').addEventListener('submit',saveProduct);
$('#space-form').addEventListener('submit',async event => {
  event.preventDefault(); const error=$('#space-error'); error.hidden=true;
  try { const space=createSpace(event.currentTarget.elements.spaceName.value,spaces); await write(['spaces'],tx=>tx.objectStore('spaces').put(space)); activeSpace=space.id; $('#space-dialog').close(); event.currentTarget.reset(); await refresh(); }
  catch(e) {error.textContent=e.message;error.hidden=false;}
});
for (const id of ['add-top', 'add-nav', 'empty-add']) $('#'+id).addEventListener('click', startCapture);
$('#camera-choice').addEventListener('click', () => $('#camera-input').click());
$('#file-choice').addEventListener('click', () => $('#archive-input').click());
for (const id of ['camera-input', 'archive-input']) $('#'+id).addEventListener('change', onCaptureSelected);
$('#receipt').addEventListener('change', event => {
  const file = event.target.files[0];
  if (file) {
    $('#selected-receipt').textContent = `Comprovante selecionado: ${file.name}`;
    $('#selected-receipt').hidden = false;
  }
});
$('#product-dialog').addEventListener('close', () => { pendingFile = null; });
for(const id of ['new-space','spaces-nav']) $('#'+id).addEventListener('click',()=>{$('#space-error').hidden=true;$('#space-dialog').showModal();});
$('#home-nav').addEventListener('click',()=>{activeSpace='all';$('#search').value='';render();window.scrollTo({top:0,behavior:'smooth'});});
$('#search').addEventListener('input',render);
$('#space-filters').addEventListener('click',event=>{const target=event.target.closest('[data-space]');if(target){activeSpace=target.dataset.space;render();}});
$('#product-list').addEventListener('click',event=>{const target=event.target.closest('[data-id]');if(target) openDetail(target.dataset.id).catch(showFatal);});
document.querySelectorAll('.close').forEach(button=>button.addEventListener('click',()=>closeDialog(button.closest('dialog'))));
$('#detail-dialog').addEventListener('close',()=>{if(receiptUrl)URL.revokeObjectURL(receiptUrl);receiptUrl=null;});
$('#edit-product').addEventListener('click',()=>{const item=products.find(p=>p.id===selectedId);$('#detail-dialog').close();openAdd(item);});
$('#delete-product').addEventListener('click',async()=>{if(!confirm('Excluir este produto e seu comprovante deste navegador?'))return;await write(['products','receipts'],tx=>{tx.objectStore('products').delete(selectedId);tx.objectStore('receipts').delete(selectedId);});$('#detail-dialog').close();await refresh();});
function showFatal(error) { console.error(error); $('#empty').hidden=false;$('#empty-title').textContent='Não foi possível abrir o acervo';$('#empty-copy').textContent='Verifique se o navegador permite armazenamento local e recarregue a página.';$('#empty-add').hidden=true; }
try {
  db = await openDatabase();
  if(!(await getAll('spaces')).length) await write(['spaces'],tx=>defaults.forEach(space=>tx.objectStore('spaces').put(space)));
  await refresh();
} catch(error) {showFatal(error);}
