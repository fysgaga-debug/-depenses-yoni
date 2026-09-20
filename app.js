const EUR = new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const CATEGORIES = {
  'Transport':'🚌',
  'Hébergement':'🏠',
  'Études':'🎓',
  'Alimentation':'🍽️',
  'Frais courants':'🧾'
};
const MONTHS_FR = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];

const seed = [
  {id:'demo1',date:'2026-09-05',merchant:'Université Paris-Dauphine',amount:175,category:'Études',payer:'parents',nature:'courante',note:'Frais universitaires',source:'demo'},
  {id:'demo2',date:'2026-09-08',merchant:'SNCF',amount:120,category:'Transport',payer:'parents',nature:'courante',note:'Paris → Aix',source:'demo'},
  {id:'demo3',date:'2026-09-10',merchant:'IKEA',amount:248.50,category:'Hébergement',payer:'parents',nature:'exceptionnelle',note:'Meubles studio',source:'demo'},
  {id:'demo4',date:'2026-09-14',merchant:'Monoprix',amount:34.80,category:'Alimentation',payer:'yoni',nature:'courante',note:'Courses',source:'demo'},
  {id:'demo5',date:'2026-09-15',merchant:'RATP',amount:22.80,category:'Transport',payer:'yoni',nature:'courante',note:'Transport',source:'demo'}
];

let expenses = loadExpenses();
let recurring = JSON.parse(localStorage.getItem('dy_recurring') || '[]');
let batch = [];
let batchDefaultPayer = 'yoni';
let messages = JSON.parse(localStorage.getItem('dy_messages') || '[]');
let photoMeta = JSON.parse(localStorage.getItem('dy_photo_meta') || '[]');

function loadExpenses(){
  const raw = JSON.parse(localStorage.getItem('dy_expenses') || localStorage.getItem('dd_expenses') || 'null');
  if(!raw) return seed;
  return raw.map(migrateExpense);
}
function migrateExpense(x){
  const map = {Courses:'Alimentation',Repas:'Alimentation',Logement:'Hébergement','Études':'Études',Transport:'Transport',Santé:'Frais courants',Loisirs:'Frais courants','Vêtements':'Frais courants',Divers:'Frais courants'};
  return {
    id:x.id || uid(), date:x.date || todayISO(), merchant:x.merchant || 'Dépense', amount:Number(x.amount||0),
    category:CATEGORIES[x.category]?x.category:(map[x.category]||'Frais courants'),
    payer:x.payer || 'yoni', nature:x.nature || 'courante', note:x.note || '', source:x.source || 'historique',
    receipt:x.receipt || ''
  };
}
function uid(){return `${Date.now()}_${Math.random().toString(36).slice(2,8)}`}
function saveAll(){
  localStorage.setItem('dy_expenses',JSON.stringify(expenses));
  localStorage.setItem('dy_recurring',JSON.stringify(recurring));
  localStorage.setItem('dy_messages',JSON.stringify(messages));
  localStorage.setItem('dy_photo_meta',JSON.stringify(photoMeta));
  render();
  renderSocial();
}
function parseDate(d){return new Date(`${d}T12:00:00`)}
function todayISO(){return new Date().toLocaleDateString('sv-SE')}
function monthKey(s){return s.slice(0,7)}
function monthLabel(k){return new Date(`${k}-01T12:00:00`).toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}
function fmtDate(s){return parseDate(s).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})}
function isoWeekStart(date){const d=new Date(date);const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);d.setHours(12,0,0,0);return d}
function keyWeek(s){return isoWeekStart(parseDate(s)).toISOString().slice(0,10)}
function total(list){return list.reduce((a,b)=>a+Number(b.amount||0),0)}
function academicYearForDate(s){const d=parseDate(s);const y=d.getFullYear();return d.getMonth()>=8?`${y}/${y+1}`:`${y-1}/${y}`}
function academicRange(year){const y=Number(year.split('/')[0]);return {start:`${y}-09-01`,end:`${y+1}-08-31`}}
function inAcademicYear(x,year){const r=academicRange(year);return x.date>=r.start && x.date<=r.end}
function availableYears(){
  const ys = new Set(expenses.map(x=>academicYearForDate(x.date)));
  ys.add(academicYearForDate(todayISO()));
  return [...ys].sort().reverse();
}
function catIcon(c){return CATEGORIES[c]||'🧾'}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function sameExpense(a,b){return a.date===b.date && Math.abs(Number(a.amount)-Number(b.amount))<0.01 && norm(a.merchant)===norm(b.merchant)}
function norm(s=''){return s.toLowerCase().replace(/[^a-z0-9à-ÿ]/g,'').slice(0,24)}
function profileName(p){return p==='yoni'?'Yoni':p==='sabrina'?'Sabrina':'Florent'}
function academicRangeLabel(year){const y=Number(year.split('/')[0]);return `Du 1er septembre ${y} au 31 août ${y+1}`}
function photoKey(profile,date=todayISO()){return `${profile}_${date}`}
function openPhotoDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('depenses_yoni_media',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('photos'))req.result.createObjectStore('photos')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function putDailyPhoto(profile,file){const data=await compressDailyPhoto(file);const db=await openPhotoDB();await new Promise((resolve,reject)=>{const tx=db.transaction('photos','readwrite');tx.objectStore('photos').put(data,photoKey(profile));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});if(!photoMeta.some(x=>x.profile===profile&&x.date===todayISO()))photoMeta.push({profile,date:todayISO(),kudos:[]});localStorage.setItem('dy_photo_meta',JSON.stringify(photoMeta));return data}
async function getDailyPhoto(profile,date=todayISO()){try{const db=await openPhotoDB();return await new Promise((resolve,reject)=>{const tx=db.transaction('photos','readonly');const req=tx.objectStore('photos').get(photoKey(profile,date));req.onsuccess=()=>resolve(req.result||'');req.onerror=()=>reject(req.error)})}catch(e){return ''}}
async function compressDailyPhoto(file){return new Promise(resolve=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const scale=Math.min(1,900/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',.72))};img.onerror=()=>resolve('');img.src=url})}
function streakFor(profile){const dates=new Set(photoMeta.filter(x=>x.profile===profile).map(x=>x.date));let d=parseDate(todayISO());let n=0;while(dates.has(d.toISOString().slice(0,10))){n++;d.setDate(d.getDate()-1)}return n}
function toggleKudo(profile,date,viewer){let m=photoMeta.find(x=>x.profile===profile&&x.date===date);if(!m){m={profile,date,kudos:[]};photoMeta.push(m)}m.kudos=m.kudos||[];m.kudos=m.kudos.includes(viewer)?m.kudos.filter(x=>x!==viewer):[...m.kudos,viewer];localStorage.setItem('dy_photo_meta',JSON.stringify(photoMeta));renderSocial()}
function addMessage(from,text){messages.push({id:uid(),from,text:text.trim(),ts:new Date().toISOString()});messages=messages.slice(-100);localStorage.setItem('dy_messages',JSON.stringify(messages));renderMessages()}
function renderMessages(){const html=messages.slice(-30).map(m=>`<div class="message ${m.from==='yoni'?'from-yoni':'from-parent'}"><strong>${escapeHtml(profileName(m.from))}</strong><span>${escapeHtml(m.text)}</span><small>${new Date(m.ts).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small></div>`).join('')||'<p class="empty">Aucun message pour le moment.</p>';if($('#studentMessages'))$('#studentMessages').innerHTML=html;if($('#parentMessages'))$('#parentMessages').innerHTML=html;['studentMessages','parentMessages'].forEach(id=>{const el=$(`#${id}`);if(el)el.scrollTop=el.scrollHeight})}
async function renderPhotoCard(target,profile,viewer){const el=$(target);if(!el)return;const data=await getDailyPhoto(profile);const meta=photoMeta.find(x=>x.profile===profile&&x.date===todayISO());const kudos=meta?.kudos?.length||0;if(!data){el.innerHTML=`<div class="mini-photo empty-photo"><span>📷</span><small>${profileName(profile)} n'a pas encore ajouté sa photo.</small></div>`;return}el.innerHTML=`<div class="mini-photo"><img src="${data}" alt="Photo du jour de ${profileName(profile)}"><div class="mini-photo-foot"><strong>${profileName(profile)}</strong><button class="kudo-btn ${meta?.kudos?.includes(viewer)?'active':''}" data-kudo-profile="${profile}" data-kudo-viewer="${viewer}">🔥 ${kudos}</button></div></div>`;el.querySelector('[data-kudo-profile]')?.addEventListener('click',e=>toggleKudo(e.currentTarget.dataset.kudoProfile,todayISO(),e.currentTarget.dataset.kudoViewer))}
async function renderSocial(){if(!$('#studentView'))return;$('#studentStreak').textContent=streakFor('yoni');const y=await getDailyPhoto('yoni');$('#yoniPhotoSlot').innerHTML=y?`<img src="${y}" alt="Ma photo du jour">`:'<span>📷</span><small>Photo du jour</small>';$('#yoniPhotoStatus').textContent=y?'Ajoutée aujourd\'hui':'Pas encore';const pp=$('#parentProfileSelect')?.value||'sabrina';$('#parentStreak').textContent=streakFor(pp);const pd=await getDailyPhoto(pp);$('#parentPhotoSlot').innerHTML=pd?`<img src="${pd}" alt="Ma photo du jour">`:'<span>📷</span><small>Photo du jour</small>';$('#parentPhotoStatus').textContent=pd?'Ajoutée aujourd\'hui':'Pas encore';$('#studentParentPhotos').innerHTML='<div id="studentSabrinaPhoto"></div><div id="studentFlorentPhoto"></div>';await renderPhotoCard('#studentSabrinaPhoto','sabrina','yoni');await renderPhotoCard('#studentFlorentPhoto','florent','yoni');$('#parentYoniPhoto').innerHTML='<div id="parentYoniPhotoInner"></div>';await renderPhotoCard('#parentYoniPhotoInner','yoni',pp);renderMessages()}

function populateStaticSelects(){
  const options = Object.keys(CATEGORIES).map(c=>`<option value="${c}">${catIcon(c)} ${c}</option>`).join('');
  ['manualCategory','recurringCategory','editCategory'].forEach(id=>{$(`#${id}`).innerHTML=options});
  $('#filterCategory').innerHTML='<option value="all">Toutes catégories</option>'+options;
}
populateStaticSelects();

function ensureRecurringEntries(){
  const nowMonth = monthKey(todayISO());
  recurring.filter(r=>r.active!==false).forEach(r=>{
    let cur = r.start;
    const end = r.end && r.end<nowMonth ? r.end : nowMonth;
    while(cur<=end){
      const day=String(Math.min(Number(r.day||1),28)).padStart(2,'0');
      const date=`${cur}-${day}`;
      const recurrenceKey=`rec_${r.id}_${cur}`;
      if(!expenses.some(e=>e.recurrenceKey===recurrenceKey)){
        expenses.push({id:uid(),date,merchant:r.merchant,amount:Number(r.amount),category:r.category,payer:'parents',nature:'courante',note:'Dépense mensuelle automatique',source:'recurring',recurrenceKey});
      }
      const [y,m]=cur.split('-').map(Number); const next=new Date(y,m,1); cur=`${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,'0')}`;
    }
  });
  localStorage.setItem('dy_expenses',JSON.stringify(expenses));
}
ensureRecurringEntries();

function render(){
  renderYearSelectors();
  renderStudent();
  renderParent();
  renderRecurring();
}
function renderYearSelectors(){
  const ys=availableYears();
  const current=academicYearForDate(todayISO());
  ['studentYearSelect','parentYearSelect'].forEach(id=>{
    const el=$(`#${id}`); const keep=el.value||current;
    el.innerHTML=ys.map(y=>`<option value="${y}" ${y===keep?'selected':''}>${y}</option>`).join('');
    if(!el.value)el.value=ys[0];
  });
}
function renderStudent(){
  const year=$('#studentYearSelect').value || academicYearForDate(todayISO());
  const yearList=expenses.filter(x=>inAcademicYear(x,year));
  const ownYear=yearList.filter(x=>x.payer==='yoni');
  const parentYear=yearList.filter(x=>x.payer==='parents');
  $('#studentYearLabel').textContent=year; $('#studentAnnualRange').textContent=academicRangeLabel(year);
  $('#studentAnnualGlobal').textContent=EUR.format(total(yearList));
  $('#studentAnnualSplit').textContent=`${EUR.format(total(ownYear))} Yoni · ${EUR.format(total(parentYear))} parents`;

  const today=todayISO(), wk=keyWeek(today), curMonth=monthKey(today);
  const own=expenses.filter(x=>x.payer==='yoni');
  $('#studentToday').textContent=EUR.format(total(own.filter(x=>x.date===today)));
  $('#studentWeek').textContent=EUR.format(total(own.filter(x=>keyWeek(x.date)===wk)));
  $('#studentMonthOwn').textContent=EUR.format(total(own.filter(x=>monthKey(x.date)===curMonth)));
  const monthAll=expenses.filter(x=>monthKey(x.date)===curMonth);
  $('#studentMonthGlobal').textContent=EUR.format(total(monthAll));
  $('#studentMonthParents').textContent=`dont ${EUR.format(total(monthAll.filter(x=>x.payer==='parents')))} pris en charge par les parents`;

  const weeks=[...new Set(own.map(x=>keyWeek(x.date)))].sort().reverse(); if(!weeks.includes(wk))weeks.unshift(wk);
  const ws=$('#studentWeekSelect'); const keepW=ws.value||wk;
  ws.innerHTML=weeks.map(w=>`<option value="${w}" ${w===keepW?'selected':''}>Sem. du ${new Date(`${w}T12:00:00`).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}</option>`).join('');
  renderStudentWeek(ws.value||wk);

  const months=[...new Set(expenses.map(x=>monthKey(x.date)))].sort().reverse(); if(!months.includes(curMonth))months.unshift(curMonth);
  const ms=$('#studentMonthSelect'); const keepM=ms.value||curMonth;
  ms.innerHTML=months.map(m=>`<option value="${m}" ${m===keepM?'selected':''}>${monthLabel(m)}</option>`).join('');
  renderStudentMonth(ms.value||curMonth);
  renderYearBars('#studentYearBars',year);
}
function renderParent(){
  const year=$('#parentYearSelect').value || academicYearForDate(todayISO());
  const yearList=expenses.filter(x=>inAcademicYear(x,year));
  const ownYear=yearList.filter(x=>x.payer==='yoni'), parentYear=yearList.filter(x=>x.payer==='parents');
  $('#parentYearLabel').textContent=year; $('#parentAnnualRange').textContent=academicRangeLabel(year);
  $('#parentAnnualGlobal').textContent=EUR.format(total(yearList));
  $('#parentAnnualSplit').textContent=`${EUR.format(total(ownYear))} Yoni · ${EUR.format(total(parentYear))} parents`;
  const curMonth=monthKey(todayISO());
  const cur=expenses.filter(x=>monthKey(x.date)===curMonth);
  $('#parentMonthGlobal').textContent=EUR.format(total(cur));
  $('#parentMonthYoni').textContent=EUR.format(total(cur.filter(x=>x.payer==='yoni')));
  $('#parentMonthParents').textContent=EUR.format(total(cur.filter(x=>x.payer==='parents')));

  const months=[...new Set(expenses.map(x=>monthKey(x.date)))].sort().reverse(); if(!months.includes(curMonth))months.unshift(curMonth);
  const sel=$('#parentMonthSelect'); const keep=sel.value||curMonth;
  sel.innerHTML=months.map(m=>`<option value="${m}" ${m===keep?'selected':''}>${monthLabel(m)}</option>`).join('');
  renderParentMonth(sel.value||curMonth);
  renderYearBars('#parentYearBars',year);
}
function expenseHTML(x){
  const payer=x.payer==='parents'?'Parents':'Yoni';
  const nature=x.nature==='exceptionnelle'?'<span class="badge">Exceptionnelle</span>':'';
  return `<div class="expense" data-expense-id="${escapeHtml(x.id)}"><div class="ico">${catIcon(x.category)}</div><div class="meta"><strong>${escapeHtml(x.merchant)}</strong><span>${escapeHtml(x.category)} · ${fmtDate(x.date)} · ${payer} ${nature}</span>${x.note?`<span>${escapeHtml(x.note)}</span>`:''}</div><div class="amt">${EUR.format(x.amount)}<small>${x.payer==='parents'?'pris en charge':'dépense Yoni'}</small></div></div>`;
}
function bindExpenseClicks(){
  $$('.expense[data-expense-id]').forEach(el=>el.onclick=()=>openExpense(el.dataset.expenseId));
}
function renderStudentWeek(w){
  const list=expenses.filter(x=>x.payer==='yoni'&&keyWeek(x.date)===w).sort((a,b)=>a.date.localeCompare(b.date));
  let html='',last='';
  list.forEach(x=>{if(x.date!==last){html+=`<div class="day-label">${fmtDate(x.date)} · ${EUR.format(total(list.filter(e=>e.date===x.date)))}</div>`;last=x.date}html+=expenseHTML(x)});
  $('#studentExpenseList').innerHTML=html||'<p class="empty">Aucune dépense personnelle cette semaine.</p>'; bindExpenseClicks();
}
function renderStudentMonth(m){
  const list=expenses.filter(x=>monthKey(x.date)===m).sort((a,b)=>b.date.localeCompare(a.date));
  $('#studentGlobalMonthList').innerHTML=list.map(expenseHTML).join('')||'<p class="empty">Aucune dépense ce mois.</p>'; bindExpenseClicks();
}
function renderParentMonth(m){
  let list=expenses.filter(x=>monthKey(x.date)===m).sort((a,b)=>b.date.localeCompare(a.date));
  const grand=total(list), sums={}; list.forEach(x=>sums[x.category]=(sums[x.category]||0)+Number(x.amount));
  $('#categoryBars').innerHTML=Object.keys(CATEGORIES).map(k=>{
    const v=sums[k]||0,p=grand?Math.round(v/grand*100):0;
    return `<div class="bar-row"><span>${catIcon(k)} ${k}</span><div class="track"><div class="fill" style="width:${p}%"></div></div><strong>${EUR.format(v)}</strong></div>`;
  }).join('');
  const fp=$('#filterPayer').value,fc=$('#filterCategory').value;
  if(fp!=='all')list=list.filter(x=>x.payer===fp); if(fc!=='all')list=list.filter(x=>x.category===fc);
  $('#parentExpenseList').innerHTML=list.map(expenseHTML).join('')||'<p class="empty">Aucune dépense avec ces filtres.</p>'; bindExpenseClicks();
}
function renderYearBars(target,year){
  const y=Number(year.split('/')[0]);
  const months=[]; for(let i=0;i<12;i++){const d=new Date(y,8+i,1);months.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`)}
  const vals=months.map(m=>{const l=expenses.filter(x=>monthKey(x.date)===m);return {m,yoni:total(l.filter(x=>x.payer==='yoni')),parents:total(l.filter(x=>x.payer==='parents')),total:total(l)}});
  const max=Math.max(1,...vals.map(v=>v.total));
  $(target).innerHTML=vals.map(v=>{
    const yp=(v.yoni/max)*100, pp=(v.parents/max)*100;
    const label=MONTHS_FR[Number(v.m.slice(5))-1];
    return `<div class="month-row"><span>${label}</span><div class="month-stack"><div class="yoni" style="width:${yp}%"></div><div class="parents" style="width:${pp}%"></div></div><strong>${EUR.format(v.total)}</strong></div>`;
  }).join('');
}
function renderRecurring(){
  $('#recurringList').innerHTML=recurring.length?recurring.map(r=>`<div class="recurring"><div><strong>${escapeHtml(r.merchant)} · ${EUR.format(r.amount)}</strong><span>${catIcon(r.category)} ${r.category} · depuis ${monthLabel(r.start)}${r.end?` · jusqu'à ${monthLabel(r.end)}`:''}</span></div><button class="danger" type="button" data-rec-del="${r.id}">Supprimer</button></div>`).join(''):'<p class="empty">Aucune dépense récurrente.</p>';
  $$('[data-rec-del]').forEach(b=>b.onclick=()=>{if(confirm('Supprimer cette récurrence ? Les écritures déjà créées restent dans l’historique.')){recurring=recurring.filter(r=>r.id!==b.dataset.recDel);saveAll()}});
}

function openExpense(id){
  const x=expenses.find(e=>String(e.id)===String(id)); if(!x)return;
  $('#editId').value=x.id; $('#editDate').value=x.date; $('#editAmount').value=x.amount; $('#editMerchant').value=x.merchant; $('#editCategory').value=x.category; $('#editPayer').value=x.payer; $('#editNature').value=x.nature; $('#editNote').value=x.note||'';
  $('#expenseDialog').showModal();
}

function openManual(payer='parents'){
  $('#manualWho').textContent=payer==='yoni'?'Yoni':'Parents';$('#manualDate').value=todayISO();$('#manualAmount').value='';$('#manualMerchant').value='';$('#manualCategory').value='Hébergement';$('#manualPayer').value=payer;$('#manualNature').value='courante';$('#manualNote').value='';$('#manualDialog').showModal();
}
function openRecurring(){
  $('#recurringMerchant').value='Loyer + charges';$('#recurringAmount').value='';$('#recurringCategory').value='Hébergement';$('#recurringStart').value=monthKey(todayISO());$('#recurringDay').value=1;$('#recurringEnd').value='';$('#recurringDialog').showModal();
}

async function startBatch(files,payer){
  if(!files?.length)return;
  batchDefaultPayer=payer;
  batch=[...files].map(file=>({id:uid(),file,url:URL.createObjectURL(file),receipt:'',selected:true,status:'En attente',date:todayISO(),merchant:'',amount:'',category:'Frais courants',payer,nature:'courante',note:'',duplicate:false}));
  $('#batchItems').innerHTML=''; $('#batchStatus').textContent=`0 / ${batch.length} ticket analysé`;
  $('#batchTitle').textContent=batch.length===1?'Vérifier le ticket':`Vérifier ${batch.length} tickets`;
  $('#batchDialog').showModal(); renderBatch();
  for(let i=0;i<batch.length;i++){
    batch[i].status='Analyse en cours…'; renderBatch();
    await analyzeBatchItem(batch[i]);
    $('#batchStatus').textContent=`${i+1} / ${batch.length} ticket${i?'s':''} analysé${i?'s':''}`;
    renderBatch();
  }
  const uncertain=batch.filter(x=>!Number(x.amount)||!x.merchant).length;
  $('#batchStatus').textContent=uncertain?`Analyse terminée · ${uncertain} ticket(s) à vérifier attentivement`:'Analyse terminée · vérifie les propositions avant validation';
}
async function analyzeBatchItem(item){
  try{
    item.receipt=await compressImage(item.file);
    if(typeof Tesseract==='undefined'){item.status='Saisie à vérifier';return}
    const {data:{text}}=await Tesseract.recognize(item.file,'fra');
    const p=parseReceiptText(text);
    Object.assign(item,p); item.payer=batchDefaultPayer;
    item.duplicate=expenses.some(e=>sameExpense(e,item));
    if(item.duplicate)item.selected=false;
    item.status=item.duplicate?'Doublon probable':(!item.amount||!item.merchant?'À vérifier':'Proposition prête');
  }catch(e){item.status='Lecture incomplète';}
}
function parseReceiptText(text=''){
  const lines=text.split(/\n/).map(x=>x.trim()).filter(Boolean); const joined=lines.join(' '); const low=joined.toLowerCase();
  let date=todayISO(); const dm=joined.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20\d{2})\b/); if(dm)date=`${dm[3]}-${dm[2].padStart(2,'0')}-${dm[1].padStart(2,'0')}`;
  const amounts=[...joined.matchAll(/(?:EUR|€)?\s*(\d{1,4}[,.]\d{2})\s*(?:€|EUR)?/gi)].map(m=>Number(m[1].replace(',','.'))).filter(n=>n>0&&n<10000);
  let amount=amounts.length?Math.max(...amounts):'';
  let merchant=lines.find(l=>l.length>2 && l.length<55 && !/ticket|merci|total|tva|date|heure|carte|cb|eur|€|siret|facture/i.test(l))||'';
  merchant=merchant.replace(/[^A-Za-zÀ-ÿ0-9 '&.-]/g,' ').replace(/\s+/g,' ').trim().slice(0,50);
  let category='Frais courants';
  if(/sncf|ratp|navigo|bus|metro|métro|uber|bolt|train|tgv|ouigo|taxi/.test(low)) category='Transport';
  else if(/ikea|loyer|agence|immobilier|edf|engie|électricité|electricite|eau|internet|orange|freebox|bouygues telecom/.test(low)) category='Hébergement';
  else if(/dauphine|universit|librairie|livre|fnac|papeterie|scolaire|cours|imprimerie/.test(low)) category='Études';
  else if(/carrefour|monoprix|auchan|leclerc|super u|intermarch|casino|franprix|lidl|aldi|restaurant|crous|sandwich|pizza|burger|boulangerie|café|cafe/.test(low)) category='Alimentation';
  let nature=/ikea|meuble|matelas|bureau|chaise|installation/.test(low)?'exceptionnelle':'courante';
  return {date,merchant,amount,category,nature,note:''};
}
async function compressImage(file){
  return new Promise(resolve=>{const img=new Image(); const url=URL.createObjectURL(file); img.onload=()=>{const scale=Math.min(1,700/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',.58))};img.onerror=()=>resolve('');img.src=url});
}
function renderBatch(){
  $('#batchItems').innerHTML=batch.map((x,i)=>`<div class="batch-card ${x.duplicate||!x.amount?'warn':''}" data-batch="${i}">
    <div class="check"><input type="checkbox" class="b-select" ${x.selected?'checked':''}></div>
    <img src="${x.url}" alt="Ticket ${i+1}">
    <div class="batch-fields">
      <label class="wide">Commerce<input class="b-merchant" value="${escapeHtml(x.merchant)}" placeholder="À vérifier"></label>
      <label>Montant €<input class="b-amount" type="number" step="0.01" min="0" value="${x.amount}"></label>
      <label>Date<input class="b-date" type="date" value="${x.date}"></label>
      <label>Catégorie<select class="b-category">${Object.keys(CATEGORIES).map(c=>`<option ${c===x.category?'selected':''}>${c}</option>`).join('')}</select></label>
      <label>Payé par<select class="b-payer"><option value="yoni" ${x.payer==='yoni'?'selected':''}>Yoni</option><option value="parents" ${x.payer==='parents'?'selected':''}>Parents</option></select></label>
      <label>Nature<select class="b-nature"><option value="courante" ${x.nature==='courante'?'selected':''}>Courante</option><option value="exceptionnelle" ${x.nature==='exceptionnelle'?'selected':''}>Exceptionnelle</option></select></label>
      <label class="wide">Commentaire<input class="b-note" value="${escapeHtml(x.note||'')}" placeholder="Optionnel"></label>
      <div class="batch-note">${escapeHtml(x.status||'')}</div>
    </div>
  </div>`).join('');
  $$('.batch-card').forEach((card,i)=>{
    const sync=()=>{const q=s=>card.querySelector(s);Object.assign(batch[i],{selected:q('.b-select').checked,merchant:q('.b-merchant').value.trim(),amount:q('.b-amount').value,date:q('.b-date').value,category:q('.b-category').value,payer:q('.b-payer').value,nature:q('.b-nature').value,note:q('.b-note').value.trim()})};
    card.querySelectorAll('input,select').forEach(el=>el.addEventListener('change',sync));
  });
  const selected=batch.filter(x=>x.selected).length; $('#validateBatch').textContent=`Valider ${selected} dépense${selected>1?'s':''}`;
}
function closeBatch(){batch.forEach(x=>{try{URL.revokeObjectURL(x.url)}catch(e){}});batch=[];$('#batchDialog').close()}

$('#roleSwitch').addEventListener('click',()=>{const isStudent=$('#studentView').classList.contains('active');$('#studentView').classList.toggle('active',!isStudent);$('#parentView').classList.toggle('active',isStudent);$('#roleLabel').textContent=isStudent?'Espace parents':'Espace étudiant';$('#roleSwitch').textContent=isStudent?'Espace Yoni':'Espace parents';render()});
$('#studentYearSelect').addEventListener('change',renderStudent); $('#parentYearSelect').addEventListener('change',renderParent);
$('#studentWeekSelect').addEventListener('change',e=>renderStudentWeek(e.target.value)); $('#studentMonthSelect').addEventListener('change',e=>renderStudentMonth(e.target.value));
$('#parentMonthSelect').addEventListener('change',e=>renderParentMonth(e.target.value)); $('#filterPayer').addEventListener('change',()=>renderParentMonth($('#parentMonthSelect').value)); $('#filterCategory').addEventListener('change',()=>renderParentMonth($('#parentMonthSelect').value));
$('#studentSingleBtn').onclick=()=>$('#studentSingleInput').click(); $('#studentMultiBtn').onclick=()=>$('#studentMultiInput').click(); $('#parentMultiBtn').onclick=()=>$('#parentMultiInput').click();
$('#studentSingleInput').addEventListener('change',e=>startBatch(e.target.files,'yoni').finally(()=>e.target.value=''));
$('#studentMultiInput').addEventListener('change',e=>startBatch(e.target.files,'yoni').finally(()=>e.target.value=''));
$('#parentMultiInput').addEventListener('change',e=>startBatch(e.target.files,'parents').finally(()=>e.target.value=''));
$('#parentManualBtn').onclick=()=>openManual('parents'); $('#studentManualBtn').onclick=()=>openManual('yoni'); $('#parentRecurringBtn').onclick=openRecurring;
$('#yoniPhotoBtn').onclick=()=>$('#yoniPhotoInput').click(); $('#parentPhotoBtn').onclick=()=>$('#parentPhotoInput').click();
$('#yoniPhotoInput').addEventListener('change',async e=>{const f=e.target.files?.[0];if(f){await putDailyPhoto('yoni',f);renderSocial()}e.target.value=''});
$('#parentPhotoInput').addEventListener('change',async e=>{const f=e.target.files?.[0],p=$('#parentProfileSelect').value;if(f){await putDailyPhoto(p,f);renderSocial()}e.target.value=''});
$('#parentProfileSelect').addEventListener('change',renderSocial);
$('#studentMessageForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#studentMessageInput');if(v.value.trim()){addMessage('yoni',v.value);v.value=''}});
$('#parentMessageForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#parentMessageInput');if(v.value.trim()){addMessage($('#parentProfileSelect').value,v.value);v.value=''}});
$$('.close-dialog').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.dialog).close());
$('#manualForm').addEventListener('submit',e=>{e.preventDefault();expenses.push({id:uid(),date:$('#manualDate').value,merchant:$('#manualMerchant').value.trim(),amount:Number($('#manualAmount').value),category:$('#manualCategory').value,payer:$('#manualPayer').value,nature:$('#manualNature').value,note:$('#manualNote').value.trim(),source:'manual'});$('#manualDialog').close();saveAll()});
$('#recurringForm').addEventListener('submit',e=>{e.preventDefault();recurring.push({id:uid(),merchant:$('#recurringMerchant').value.trim(),amount:Number($('#recurringAmount').value),category:$('#recurringCategory').value,start:$('#recurringStart').value,end:$('#recurringEnd').value,day:Number($('#recurringDay').value||1),active:true});$('#recurringDialog').close();ensureRecurringEntries();saveAll()});
$('#batchForm').addEventListener('submit',e=>{e.preventDefault();const chosen=batch.filter(x=>x.selected);const invalid=chosen.find(x=>!x.date||!x.merchant||!Number(x.amount));if(invalid){alert('Un ticket sélectionné a encore une date, un commerce ou un montant manquant.');return}chosen.forEach(x=>expenses.push({id:uid(),date:x.date,merchant:x.merchant,amount:Number(x.amount),category:x.category,payer:x.payer,nature:x.nature,note:x.note,source:'ticket',receipt:x.receipt}));closeBatch();saveAll()});
$('#closeBatch').onclick=closeBatch; $('#cancelBatch').onclick=closeBatch;
$('#expenseEditForm').addEventListener('submit',e=>{e.preventDefault();const id=$('#editId').value,x=expenses.find(v=>String(v.id)===String(id));if(!x)return;Object.assign(x,{date:$('#editDate').value,amount:Number($('#editAmount').value),merchant:$('#editMerchant').value.trim(),category:$('#editCategory').value,payer:$('#editPayer').value,nature:$('#editNature').value,note:$('#editNote').value.trim()});$('#expenseDialog').close();saveAll()});
$('#deleteExpense').onclick=()=>{const id=$('#editId').value;if(confirm('Supprimer cette dépense ?')){expenses=expenses.filter(x=>String(x.id)!==String(id));$('#expenseDialog').close();saveAll()}};

if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
renderSocial();
