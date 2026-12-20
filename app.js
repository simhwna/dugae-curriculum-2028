(async () => {
'use strict';
/* DUGAE_CATALOG */
const CATALOG=await loadCatalog();
if(!CATALOG){
 document.getElementById('catalog-loading').textContent='강좌 목록을 불러오지 못했습니다. 연결을 확인한 뒤 새로고침해 주세요.';
 document.querySelector('.loading-preview')?.remove();
 return;
}
const SEED=CATALOG.items.map(item=>({...item,selected:false,months:[]}));
const SUBJECTS = [{id:'ko',name:'국어'},{id:'ma',name:'수학'},{id:'en',name:'영어'},{id:'so',name:'통합사회'},{id:'sc',name:'통합과학'}];
const NAV = [{id:'catalog',name:'강좌·교재 탐색',short:'강좌 탐색',icon:'library'},{id:'plan',name:'내 커리큘럼',short:'내 계획',icon:'checklist'},{id:'annual',name:'연간 로드맵',short:'연간',icon:'timeline'},{id:'monthly',name:'월별 계획',short:'월별',icon:'calendar'}];
const FEEDBACK_URL='https://simhwna.notion.site/e97baff9c52f8378aea2816f53fa208d?pvs=105';
const STORE_KEY='dugae.curriculum.v2', EDITION='2028-20261125-458';
const MONTHS=Array.from({length:12},(_,index)=>index);
const SUBJECT_COLORS={ko:'#b07d24',ma:'#417b65',en:'#bd4d47',so:'#805b96',sc:'#347d99'};
const iconPaths={
 more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 ticket:'<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 8v2m0 4v2"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 refresh:'<path d="M20 11a8 8 0 1 0-2 6m2-13v7h-7"/>',
 logout:'<path d="M10 4H5v16h5m3-8h8m-3-3 3 3-3 3"/>',
 account:'<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m3 17 6-6 5 5 3-3 4 4"/><circle cx="15" cy="8" r="1"/>',
 library:'<path d="M4 4h5v16H4zM10 4h5v16h-5zM17 4l4 1-2 15-4-1z"/>',
 checklist:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m7 9 1 1 2-2m3 1h4m-10 6 1 1 2-2m3 1h4"/>',
 timeline:'<path d="M5 4v16M4 7h15M9 12h11M7 17h9"/><path d="M9 5v4m6 1v4m-3 1v4"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h1m6 0h1m-8 3h1m6 0h1"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
 filter:'<path d="M4 7h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="var(--surface)"/><circle cx="16" cy="17" r="2" fill="var(--surface)"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', close:'<path d="m6 6 12 12M6 18 18 6"/>',
 check:'<path d="m5 12 4 4L19 6"/>', right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',external:'<path d="M13 4h7v7m0-7-10 10M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1 .6-1.7 1.2-1.7 2.7m0 3v.1"/>',
 settings:'<path d="m9 3 6 0 .7 3 2.8 1 2.5 2-1 3 1 3-2.5 2-2.8 1-.7 3H9l-.7-3-2.8-1L3 15l1-3-1-3 2.5-2 2.8-1z"/><circle cx="12" cy="12" r="3"/>',
 download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',upload:'<path d="M12 15V3m-4 4 4-4 4 4M4 16v4h16v-4"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 moon:'<path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', printer:'<path d="M6 9V3h12v6M6 17H4V9h16v8h-2M6 14h12v7H6zM16 12h1"/>',
 edit:'<path d="m15 4 5 5M4 20l5-1L20 8a2 2 0 0 0-5-5L4 14z"/>',trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
 reset:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',book:'<path d="M4 4h13a2 2 0 0 1 2 2v15H6a2 2 0 0 1-2-2zm0 13h15M8 4v9"/>',
 message:'<path d="M4 4h16v12H9l-5 4zM8 8h8M8 12h5"/>',shield:'<path d="m12 3 8 3v6c0 4-5 8-8 9-3-1-8-5-8-9V6zM8 12l3 3 5-6"/>',
 device:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>'};
const icon=(name,cls='')=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}">${iconPaths[name]||iconPaths.book}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const subjectName=id=>SUBJECTS.find(s=>s.id===id)?.name||'기타';
const unique=a=>[...new Set(a)].filter(Boolean);
/* DUGAE_CATALOG_VIEW */
/* DUGAE_PASSES */
const blankState=()=>({overrides:{},custom:[],passes:[],passCosts:{}});
const FIELDS=['name','subject','teacher','store','lecture','category','areas','price','priceLinks','selected','months'];
let state=blankState(),pendingConfirm=null,detailId=null,detailBrowse=false,formEditId=null,toastTimer,toastUndo=null;
const dialogFocus=new Map();
let catalogObserver;
const routes=[...NAV.map(n=>n.id),'help'];
const mobileLayout=matchMedia('(max-width:720px)');
const initialRoute=routes.includes(location.hash.slice(1))?location.hash.slice(1):'catalog';
const ui={route:initialRoute,subject:initialRoute==='catalog'?'ko':'all',query:'',category:SUBJECT_CATEGORIES.ko[0],teacher:'all',store:'all',lecture:'all',area:'all',advanced:false,limit:CATALOG_PAGE_SIZE,openGroups:new Set(),month:0,passControlsOpen:false,otherPassesOpen:false,railOpen:false};
function validateState(v){
 if(!v||typeof v!=='object'||Array.isArray(v)||!v.overrides||typeof v.overrides!=='object'||Array.isArray(v.overrides)||!Array.isArray(v.custom)||v.custom.length>1000)throw Error('백업의 데이터 구조가 올바르지 않습니다.');
 const out=blankState();
 if(Array.isArray(v.passes))out.passes=PASSES.filter(pass=>v.passes.includes(pass.id)).map(pass=>pass.id);
 for(const id of out.passes){
  const entry=v.passCosts?.[id];
  if(!entry||!Number.isSafeInteger(entry.amount)||entry.amount<0||typeof entry.savedAt!=='string'||!Number.isFinite(Date.parse(entry.savedAt)))continue;
  out.passCosts[id]={amount:entry.amount,savedAt:new Date(entry.savedAt).toISOString()};
 }
 const safeString=(x,n=2000)=>typeof x==='string'&&x.length<=n;
 const validateRecord=(r,isCustom)=>{
  if(!r||typeof r!=='object'||Array.isArray(r))throw Error('항목 데이터가 올바르지 않습니다.');
  const x={};
  for(const k of FIELDS){if(!(k in r)){if(isCustom)throw Error('직접 추가 항목에 필요한 값이 없습니다.');continue;}const value=r[k];
   if(['name','teacher','store','category','price'].includes(k)){if(!safeString(value,k==='name'?250:2000)||(k==='name'&&!value.trim()))throw Error('이름 또는 텍스트 값을 확인해 주세요.');}
   else if(k==='subject'&&!SUBJECTS.some(s=>s.id===value))throw Error('지원하지 않는 과목입니다.');
   else if(['selected','lecture'].includes(k)&&typeof value!=='boolean')throw Error('선택 값이 올바르지 않습니다.');
   else if(k==='months'&&(!Array.isArray(value)||value.length>12||value.some(m=>!MONTHS.includes(m))))throw Error('학습 월은 2026년 12월부터 2027년 11월까지 지정할 수 있습니다.');
   else if(k==='areas'&&(!Array.isArray(value)||value.length>20||value.some(s=>!safeString(s,120))))throw Error('영역이 올바르지 않습니다.');
   else if(k==='priceLinks'&&(!Array.isArray(value)||value.length>10||value.some(s=>!safeString(s)||!safeURL(s))))throw Error('가격 출처는 http 또는 https 주소만 사용할 수 있습니다.');
   x[k]=k==='months'?[...new Set(value)]:Array.isArray(value)?unique(value):value;
  }
  if(x.months)x.months.sort((a,b)=>a-b);return x;
 };
 for(const [id,r]of Object.entries(v.overrides)){
  if(!/^[a-z0-9][a-z0-9-]{0,89}$/i.test(id)||id==='constructor'||id==='prototype')throw Error('강좌 식별자를 확인할 수 없습니다.');
  out.overrides[id]=validateRecord(r,false);
  if(r.bookSelectionSeparate===true)out.overrides[id].bookSelectionSeparate=true;
 }
 for(const [courseId,bookId] of separateCourseBooks){
  const previous=(catalogItemIds.get(courseId)||[courseId]).map(id=>out.overrides[id]).filter(Boolean);
  if(!previous.length||previous.some(record=>record.bookSelectionSeparate))continue;
  if(previous.some(record=>record.selected)&&!previous.some(record=>record.price!==undefined)
     &&out.overrides[bookId]?.selected===undefined){
   const months=uniqueMonths(previous.filter(record=>record.selected).flatMap(record=>record.months||[]));
   out.overrides[bookId]={...out.overrides[bookId],selected:true,months};
  }
  for(const record of previous)record.bookSelectionSeparate=true;
 }
 const customIds=new Set();for(const c of v.custom){if(!c||!safeString(c.id,90)||!/^custom-[a-zA-Z0-9-]+$/.test(c.id)||customIds.has(c.id))throw Error('직접 추가 항목의 ID가 중복되거나 잘못되었습니다.');customIds.add(c.id);out.custom.push({id:c.id,...validateRecord(c,true)});}
 return out;
}
function safeURL(url){try{const u=new URL(url);return ['http:','https:'].includes(u.protocol);}catch{return false;}}
function catalogOverride(id){
 const ids=catalogItemIds.get(id)||[id];
 if(ids.length===1)return state.overrides[id];
 const aliases=ids.filter(sourceId=>sourceId!==id);
 const overrides=[...aliases,id].map(sourceId=>state.overrides[sourceId]).filter(Boolean);
 if(!overrides.length)return undefined;
 const patch=Object.assign({},...overrides);
 const selections=overrides.filter(row=>row.selected!==undefined);
 if(selections.length)patch.selected=selections.some(row=>row.selected);
 const months=overrides.filter(row=>row.months!==undefined);
 if(months.length)patch.months=uniqueMonths(months.flatMap(row=>row.months));
 return patch;
}
function all(forBrowse=false){
 const catalog=catalogItems.map(c=>{
  const override=catalogOverride(c.id);
  const item={...c,...override,editedAreas:Boolean(override?.areas)};
  if(!c.bundledBookId||!override?.bookSelectionSeparate)return item;
  // Older plans could select the lecture and book independently.
  if(forBrowse)return {...item,selected:false,price:c.price};
  return {...item,bundledBookId:undefined,courseOnly:true,bookScheduled:false,price:override.price??c.standaloneCoursePrice};
 });
 return catalog.concat(state.custom).map(c=>({...c,name:cleanTitle(c.name),teacher:displayTeacher(c.teacher),category:catalogCategory(c),price:cleanCatalogPrice(c.price),months:c.selected?c.months:[]}));
}
function get(id,forBrowse=false){return all(forBrowse).find(c=>c.id===id);}
function browsable(){return all(true).filter(c=>c.status!=='archived'&&!c.catalogExcluded&&!splitItemIds.has(c.id)&&!c.hiddenSeries&&!/시중\s*서점/.test(c.store));}
function selected(){return all().filter(c=>c.selected);}
function subjectScope(records=all()){return records.filter(c=>ui.subject==='all'||c.subject===ui.subject);}
function sorted(records,byCategory=true){return sortRecords(records,byCategory);}
function filtered(){
 const q=ui.query.trim().toLocaleLowerCase();
 const available=subjectScope(browsable()).filter(c=>
  (ui.teacher==='all'||c.teacher===ui.teacher)&&(ui.store==='all'||c.store===ui.store)
  &&(ui.lecture==='all'||String(isCourse(c))===ui.lecture)&&(ui.area==='all'||displayAreas(c).includes(ui.area)));
 const matches=c=>catalogCategories(c).includes(ui.category)&&
  (!q||[c.name,c.seriesName,...(c.searchNames||[]),c.teacher,c.store,...catalogCategories(c),...c.areas,...displayAreas(c)]
    .join(' ').toLocaleLowerCase().includes(q));
 const matched=available.filter(matches);
 const related=new Set(matched.map(c=>c.componentGroup).filter(Boolean));
 const matchingIds=new Set(matched.map(c=>c.id));
 return sortRecords(available.filter(c=>matchingIds.has(c.id)||related.has(c.componentGroup)),false,ui.category);
}
function persist(){
 if(accountSession)queueAccountSave();
 else updateSaveBadge();
}
function updateSaveBadge(){
 const el=document.getElementById('save-status');
 const status=accountSession?accountStatus:'비로그인 · 임시 계획';
 el.textContent=status;
 el.title=accountSession?status:'다시 접속하면 비로그인 계획이 초기화됩니다.';
 const button=document.getElementById('account-button');
 button.innerHTML=icon('account')+`<span>${accountSession?'계정':'로그인'}</span>`;
}
function change(id,patch,save=true){
 if(id.startsWith('custom-'))state.custom=state.custom.map(c=>c.id===id?{...c,...patch}:c);
 else{
  state.overrides[id]={...catalogOverride(id),...patch};
  if(coursesWithSeparateBooks.has(id))state.overrides[id].bookSelectionSeparate=true;
  for(const sourceId of catalogItemIds.get(id)||[])if(sourceId!==id)delete state.overrides[sourceId];
 }
 if(save)persist();
}
function monthLabel(month,year=false){
 return month===0?(year?'2026년 12월':'12월'):(year?`2027년 ${month}월`:`${month}월`);
}
function monthsText(months){
 if(!months.length)return '학습 월 미지정';
 const ordered=[...months].sort((a,b)=>a-b);
 const continuous=ordered.length>1&&ordered.every((month,index)=>index===0||month===ordered[index-1]+1);
 if(continuous)return `${monthLabel(ordered[0],ordered[0]===0)}–${monthLabel(ordered.at(-1),ordered[0]===0)}`;
 return ordered.map(month=>monthLabel(month,month===0)).join(' · ');
}
function planMonthsBadge(months){
 if(!months.length)return '월 미지정';
 const ordered=[...months].sort((a,b)=>a-b);
 const short=m=>m===0?'26.12':`27.${String(m).padStart(2,'0')}`;
 if(ordered.length===1)return short(ordered[0]);
 if(ordered.every((m,i)=>i===0||m===ordered[i-1]+1))return `${short(ordered[0])}–${short(ordered.at(-1))}`;
 return `${ordered.length}개월 배정`;
}
function range(months){
 if(!months.length)return null;
 const first=Math.min(...months),last=Math.max(...months);
 const prefix=month=>month===0?'2026-12':`2027-${String(month).padStart(2,'0')}`;
 const lastDay=last===0?31:new Date(2027,last,0).getDate();
 return {start:`${prefix(first)}-01`,end:`${prefix(last)}-${lastDay}`,first,last};
}
function rangeText(months){const r=range(months);return r?`${r.start.replaceAll('-','.')} — ${r.end.replaceAll('-','.')}`:'학습 월을 지정하면 기간이 표시됩니다.';}
function knownPrice(c){return /[₩￦]|\d원/.test(c.price);}
function priceDisplay(c){
 return `<span class="price-preview ${knownPrice(c)?'known':''}">${catalogPrice(c)}</span>`;
}

// Keep the live region when a dialog replaces its content after an edit.
const toastElement=document.getElementById('toast');
function placeToast(){const el=toastElement;const d=[...document.querySelectorAll('dialog[open]')].at(-1),foot=d?.querySelector('.dialog-foot');if(foot){if(el.nextElementSibling!==foot)foot.before(el);}else if(el.parentNode!==document.body)document.body.appendChild(el);}
function dismissToast(){clearTimeout(toastTimer);toastUndo=null;toastElement.classList.remove('show');}
function toast(text,undo){placeToast();clearTimeout(toastTimer);toastUndo=undo||null;const el=toastElement;el.innerHTML=`<span>${esc(text)}</span>${undo?'<button data-action="undo">되돌리기</button>':''}`;el.classList.add('show');toastTimer=setTimeout(()=>{el.classList.remove('show');toastUndo=null;},undo?10000:3800);}
function rememberFocus(){const e=document.activeElement;return e&&e.id?{id:e.id,start:e.selectionStart,end:e.selectionEnd}:e?.dataset?.focusKey?{key:e.dataset.focusKey}:null;}
function restoreFocus(f){if(!f)return;let e=f.id?document.getElementById(f.id):document.querySelector(`[data-focus-key="${CSS.escape(f.key)}"]`);if(e){e.focus({preventScroll:true});if(typeof f.start==='number'&&e.setSelectionRange)try{e.setSelectionRange(f.start,f.end);}catch{}}}

function navButton(n,mobile=false){const active=ui.route===n.id;return `<button class="${mobile?'':'nav-item '}${active?'active':''}" data-action="navigate" data-route="${n.id}" ${n.id!=='catalog'?'data-all-subjects="true"':''} ${active?'aria-current="page"':''}>${icon(n.icon)}<span>${mobile?n.short:n.name}</span>${n.id==='plan'&&!mobile?`<span class="nav-count">${selected().length}</span>`:''}</button>`;}
function updateNav(){document.getElementById('desktop-nav').innerHTML=NAV.map(n=>navButton(n)).join('');document.getElementById('mobile-nav').innerHTML=NAV.map(n=>navButton(n,true)).join('');document.getElementById('utility-nav').innerHTML=navButton({id:'help',name:'사용 가이드',icon:'help'});document.getElementById('breadcrumb-title').textContent=NAV.find(n=>n.id===ui.route)?.name||'사용 가이드';}
function scrollRoot(){return matchMedia('(max-width:720px)').matches?document.querySelector('.main-shell'):window;}
function openRoute(route){dismissToast();ui.route=route;if(route==='catalog'&&ui.subject==='all'){ui.subject='ko';resetFilters();}closeMenu();render();scrollRoot().scrollTo({top:0,behavior:'instant'});document.getElementById('main-content').focus({preventScroll:true});}
function navigate(route){if(!routes.includes(route))return;if(location.hash!==`#${route}`)history.pushState({},'',`#${route}`);openRoute(route);}
function subjectTabs(){
 const records=ui.route==='catalog'?browsable()
  :ui.route==='monthly'?selected().filter(c=>c.months.includes(ui.month)):selected();
 return `<div class="subject-tabs" role="group" aria-label="과목 필터">${SUBJECTS.map(s=>{
  const active=ui.subject===s.id;
  const count=records.filter(c=>c.subject===s.id).length;
  return `<button class="subject-tab ${active?'active':''}" aria-pressed="${active}" data-action="subject" data-focus-key="subject-${s.id}" data-subject="${s.id}" data-subject-color="${s.id}"><span class="subject-dot"></span>${s.name}<span class="subject-count"${ui.route==='catalog'?` title="등록된 강좌·교재 ${count}개"`:''}>${count}</span></button>`;
 }).join('')}</div>`;
}
function heading(title,action=''){return `<div class="page-head"><h1><span class="title-mark">${title}</span></h1>${action}</div>`;}
function options(values,current,label){return `<option value="all">${label}</option>${values.map(v=>`<option value="${esc(v)}" ${current===v?'selected':''}>${esc(v)}</option>`).join('')}`;}
function teacherOptions(){
 return unique(subjectScope(browsable()).filter(c=>ui.store==='all'||c.store===ui.store).map(c=>c.teacher))
  .sort((a,b)=>a.localeCompare(b,'ko'));
}
function advancedFilters(){
 const cs=subjectScope(browsable());
 const areas=FILTER_AREAS[ui.subject]||unique(Object.values(FILTER_AREAS).flat());
 return `<div class="advanced-filters">
 <label>영역<select id="filter-area" data-filter="area">${options(areas,ui.area,'전체 영역')}</select></label>
 <label>구매처<select id="filter-store" data-filter="store">${options(unique(cs.map(c=>c.store)).sort((a,b)=>a.localeCompare(b,'ko')),ui.store,'모든 구매처')}</select></label>
 <label>강사·저자<select id="filter-teacher" data-filter="teacher">${options(teacherOptions(),ui.teacher,'모든 강사·저자')}</select></label>
 <label>강의 유무<select id="filter-lecture" data-filter="lecture"><option value="all">전체</option><option value="true" ${ui.lecture==='true'?'selected':''}>강의 있음</option><option value="false" ${ui.lecture==='false'?'selected':''}>강의 없음</option></select></label>
 </div>`;
}
function rail(){
 const selectedItems=selected();
 const items=sorted(subjectScope(selectedItems));
 return `<aside class="selection-rail" aria-label="선택한 교재와 전체 비용">
  <details class="panel" id="catalog-selection" ${!mobileLayout.matches||ui.railOpen?'open':''}><summary class="rail-mobile-summary"><span>선택한 교재 ${items.length}개 · 전체 비용</span>${icon('down')}</summary>
  <section><div class="panel-head between"><h2>${ui.subject==='all'?'선택한 교재':'선택한 '+subjectName(ui.subject)+' 교재'} <span class="selection-count">${items.length}</span></h2>
  <button class="text-btn" data-action="navigate" data-route="plan" data-all-subjects="true">전체 계획</button></div>
  ${items.length?`<div class="rail-list">${items.map(c=>`<div class="rail-item" data-subject-color="${c.subject}">
  <div class="rail-item-top">${selectionBox(c,'rail')}<div class="rail-title-block"><button class="rail-name" data-action="detail" data-id="${esc(c.id)}">${esc(offerTitle(c))}</button></div></div>
  <div class="rail-item-meta small muted">${esc(c.teacher)}</div></div>`).join('')}</div>`:'<p class="rail-empty">교재를 선택하면 여기에 표시됩니다.</p>'}</section>
  ${costSummary(selectedItems)}</details>
 </aside>`;
}
function emptyBlock(title,description,button,cls=''){return `<div class="empty ${cls}"><div class="empty-icon">${icon('book')}</div><h3>${title}</h3><p>${description}</p>${button||''}</div>`;}
function categoryTabs(){
 const categories=SUBJECT_CATEGORIES[ui.subject];
 return `<div class="category-tabs" style="--category-count:${categories.length}" role="group" aria-label="분류">${categories.map(category=>
  `<button type="button" class="category-tab" data-action="category" data-value="${esc(category)}" data-focus-key="category-${esc(category)}" aria-pressed="${ui.category===category}">${esc(category)}</button>`).join('')}</div>`;
}
function catalogResults(groups){
 const visible=groups.slice(0,ui.limit);
 return `<div class="catalog-list">${visible.length?`<div id="catalog-scroll">${visible.map(catalogGroup).join('')}</div>
   ${groups.length>visible.length?'<div id="catalog-end" class="catalog-end" aria-hidden="true"></div>':''}
  `:emptyBlock('일치하는 강좌·교재가 없습니다','다른 분류를 선택하거나 필요한 항목을 직접 추가해 보세요.',`<div class="empty-actions">
   ${ui.query||[ui.teacher,ui.store,ui.lecture,ui.area].some(value=>value!=='all')?'<button type="button" class="btn" data-action="search-reset-all">검색어·필터 초기화</button>':''}
   <button type="button" class="btn primary" data-action="add" data-focus-key="empty-add">${icon('plus')}강좌·교재 직접 추가</button>
  </div>`)}</div>`;
}

function observeCatalogEnd(){
 catalogObserver?.disconnect();
 const end=document.getElementById('catalog-end');
 if(!end)return;
 const list=document.getElementById('catalog-scroll');
 const root=scrollRoot();
 catalogObserver=new IntersectionObserver(([entry],observer)=>{
  if(!entry.isIntersecting||!end.isConnected)return;
  const groups=catalogGroups(filtered());
  const next=groups.slice(ui.limit,ui.limit+CATALOG_PAGE_SIZE);
  list.insertAdjacentHTML('beforeend',next.map(catalogGroup).join(''));
  ui.limit+=next.length;
  observer.unobserve(end);
  if(ui.limit<groups.length)observer.observe(end);
  else end.remove();
 },{root:root===window?null:root,rootMargin:'0px 0px 320px 0px'});
 catalogObserver.observe(end);
}

function catalogView(){
 const groups=catalogGroups(filtered());
 const activeFilters=[ui.teacher,ui.store,ui.lecture,ui.area].filter(x=>x!=='all').length;
 return heading('2028 수능 커리큘럼 플래너')+subjectTabs()+`<div class="library-grid catalog-layout">
 <section class="catalog-pane" aria-label="강좌·교재 목록">
  <div class="search-row">
   <form class="search-field" id="catalog-search-form" role="search">${icon('search')}<label class="sr-only" for="catalog-search">강좌, 교재, 강사 검색</label><input type="search" id="catalog-search" name="query" autocomplete="off" placeholder="강좌, 교재, 강사 검색" value="${esc(ui.query)}"><button type="button" id="catalog-search-clear" class="icon-btn search-clear" data-action="search-clear" aria-label="검색어 지우기" ${ui.query?'':'hidden'}>${icon('close')}</button></form>
   <button class="btn filter-btn ${ui.advanced?'soft':''}" data-action="filters" data-focus-key="filter-panel" aria-expanded="${ui.advanced}" aria-controls="advanced-filters">${icon('filter')}필터${activeFilters?' '+activeFilters:''}</button>
   <button class="btn catalog-add" type="button" data-action="add" data-focus-key="catalog-add" aria-label="교재 직접 추가" title="교재 직접 추가">${icon('plus')}</button>
  </div>
  <div id="advanced-filters" ${ui.advanced?'':'hidden'}>${ui.advanced?advancedFilters()+'<div class="filter-actions"><button class="text-btn" data-action="filters-reset" data-focus-key="filter-reset"'+(activeFilters?'':' disabled')+'>필터 해제</button></div>':''}</div>
  ${passControls()}
  <div class="results-meta"><span id="catalog-result-count" role="status">${groups.length}개 항목</span></div>
  ${categoryTabs()}
  <div id="catalog-results">${catalogResults(groups)}</div>
  <div class="catalog-footer"><p class="source-note"><a href="./data/verified-courses.csv" target="_blank" rel="noopener noreferrer" title="공식 출처 목록">업데이트: ${esc(CATALOG.reviewedOn)}</a></p><div class="catalog-footer-actions">${document.querySelector('.site-footer .profile-links')?.outerHTML||''}${feedbackButton()}</div></div>
 </section>${rail()}</div>`;
}
function planCard(c){return `<article class="plan-card" data-subject-color="${c.subject}"><div><h3><button class="course-title" data-action="detail" data-id="${esc(c.id)}">${esc(offerTitle(c))}</button></h3><div class="course-meta"><span class="catalog-vendor">${vendorMark(c.store)}</span><span>${esc(c.teacher||'저자 미정')}</span><span class="divider-dot">${esc(c.category)}</span><span class="divider-dot">${isCourse(c)?'강의 있음':'강의 없음'}</span></div>${priceDisplay(c)}</div><div class="plan-period"><button class="month-pill ${c.months.length?'':'unset'}" data-action="detail" data-id="${esc(c.id)}" title="${esc(monthsText(c.months))}" aria-label="${esc(offerTitle(c)+' 학습 월: '+monthsText(c.months))}"><span>${esc(planMonthsBadge(c.months))}</span></button></div><button class="icon-btn" data-action="remove" data-id="${esc(c.id)}" aria-label="${esc(offerTitle(c))} 선택 해제">${icon('close')}</button></article>`;}
function scopeEmpty(){return emptyBlock('아직 선택한 강좌가 없어요',ui.subject==='all'?'필요한 강좌·교재를 고르고 학습 계획을 시작하세요.':`${subjectName(ui.subject)}에서 필요한 강좌·교재를 골라보세요.`,`<button class="btn primary" data-action="navigate" data-route="catalog">강좌·교재 탐색 ${icon('arrow')}</button>`,'wide-empty');}
function planView(){
 const items=selected(),records=subjectScope(items);
 const groups=SUBJECTS.filter(subject=>records.some(c=>c.subject===subject.id)).map(subject=>{
  const courses=sorted(records.filter(c=>c.subject===subject.id));
  return `<section class="plan-group" data-subject-color="${subject.id}">
   <div class="plan-group-heading"><h2><span class="subject-marker" aria-hidden="true"></span>${subject.name}<span class="muted small">${courses.length}개</span></h2></div>
   <div class="panel">${courses.map(planCard).join('')}</div>
  </section>`;
 });
 return heading('내 커리큘럼')+subjectTabs()+`<div class="library-grid">
  <section class="plan-pane" aria-label="선택한 강좌·교재">${passControls()}
   <div class="toolbar"><div class="stat-line"><span><strong>${records.length}</strong>개 선택</span><span><strong>${records.filter(c=>c.months.length).length}</strong>개 월 배정</span><span><strong>${records.filter(c=>!c.months.length).length}</strong>개 미배정</span></div><button class="text-btn" data-action="clear-scope" ${records.length?'':'disabled'}>${ui.subject==='all'?'전체 선택 해제':'현재 과목 선택 해제'}</button></div>
   ${groups.length?groups.join(''):scopeEmpty()}
  </section>
  <aside class="selection-rail" aria-label="전체 비용"><div class="panel">${costSummary(items)}</div></aside>
 </div>`;
}
function annualMonthButton(course,month,compact=false){
 const on=course.months.includes(month);
 const label=monthLabel(month,month===0);
 return `<button class="timeline-cell ${on?'chosen':''}" data-roadmap-month data-action="toggle-month" data-id="${esc(course.id)}" data-month="${month}" data-focus-key="annual-${compact?'mobile-':''}${esc(course.id)}-${month}" aria-pressed="${on}" aria-label="${esc(offerTitle(course))} ${label} ${on?'배정 해제':'배정'}">${compact?monthLabel(month):`<span class="month-mark">${on?icon('check'):icon('plus')}</span>`}</button>`;
}
function annualCourseTitle(course){
 return `<button class="timeline-title" data-action="detail" data-id="${esc(course.id)}">${esc(offerTitle(course))}</button><span class="muted">${subjectName(course.subject)} · ${esc(course.teacher)}</span>`;
}
function annualView(){
 const records=sorted(subjectScope(selected()));
 const noMonth=records.filter(c=>!c.months.length);
 const toolbar=`<div class="toolbar"><div class="stat-line"><span><strong>${records.length}</strong>개 선택</span><span><strong>${records.length-noMonth.length}</strong>개 월 배정</span></div><button class="btn" data-action="navigate" data-route="monthly">${icon('calendar')}월별로 보기</button></div>`;
 return heading('연간 로드맵')+subjectTabs()+toolbar+(records.length?`
 <div class="timeline-note"><span><i class="legend-key chosen" aria-hidden="true"></i>선택한 학습 월</span><span>월 칸을 드래그해 여러 달을 한 번에 배정하세요.</span></div>
 <p class="timeline-scroll-hint">다른 월은 표의 가로 스크롤로 볼 수 있어요.</p>
 <div class="panel table-scroll annual-table" tabindex="0" role="region" aria-label="연간 학습 계획표. 가로로 스크롤할 수 있습니다.">
  <table class="timeline-table"><caption class="sr-only">2026년 12월부터 2027년 11월까지 선택한 강좌의 학습 월. 각 월을 눌러 배정하거나 해제할 수 있습니다. 같은 항목에서 여러 달을 드래그해 한 번에 배정할 수도 있습니다.</caption>
  <thead><tr><th scope="col">강좌·교재</th>${MONTHS.map(m=>`<th scope="col">${monthLabel(m,m===0)}</th>`).join('')}</tr></thead>
  <tbody>${records.map(c=>`<tr data-roadmap-row data-subject-color="${c.subject}"><th scope="row">${annualCourseTitle(c)}</th>${MONTHS.map(m=>`<td>${annualMonthButton(c,m)}</td>`).join('')}</tr>`).join('')}</tbody></table>
 </div>
 <div class="annual-cards">${records.map(c=>`<article class="panel annual-card" data-subject-color="${c.subject}">
  <header>${annualCourseTitle(c)}</header><div class="annual-months" data-roadmap-row role="group" aria-label="${esc(offerTitle(c))} 학습 월">${MONTHS.map(m=>annualMonthButton(c,m,true)).join('')}</div>
 </article>`).join('')}</div>
 ${noMonth.length?`<section class="unscheduled-box"><h3>학습 월 미지정 · ${noMonth.length}개</h3><div class="row">${noMonth.map(c=>`<button class="btn soft" data-action="detail" data-id="${esc(c.id)}">${esc(offerTitle(c))} ${icon('plus')}</button>`).join('')}</div></section>`:''}`:scopeEmpty());
}
function monthlyCourse(c){
 const title=offerTitle(c);
 const meta=[c.teacher,c.category].filter(Boolean).join(' · ');
 return `<li class="month-course"><button type="button" class="month-course-trigger" data-action="detail" data-id="${esc(c.id)}" data-focus-key="month-course-${esc(c.id)}">
  <span class="month-course-copy"><span class="month-course-title">${esc(title)}</span><span class="month-course-meta">${esc(meta)}</span></span>${icon('right','month-course-arrow')}
 </button></li>`;
}
function monthlyView(){
 const items=selected();
 const first=MONTHS.findIndex(m=>items.some(c=>c.months.includes(m)));
 const months=first<0?MONTHS:MONTHS.slice(first);
 if(!months.includes(ui.month))ui.month=months[0];
 const month=ui.month,label=monthLabel(month,month!==0);
 const records=subjectScope(items),inMonth=records.filter(c=>c.months.includes(month));
 const allSubjects=ui.subject==='all';
 const groups=SUBJECTS.filter(s=>allSubjects||s.id===ui.subject).map(s=>{
  const courses=sorted(inMonth.filter(c=>c.subject===s.id));
  return `<section class="panel month-subject" data-subject-color="${s.id}">
   <header><h3><span class="subject-marker" aria-hidden="true"></span>${s.name}</h3><span class="month-subject-count">${courses.length}개</span></header>
   ${courses.length?`<ul class="month-course-list">${courses.map(monthlyCourse).join('')}</ul>`:'<p class="month-subject-empty">배정 없음</p>'}
  </section>`;
 });
 return heading('월별 계획')+subjectTabs()+`
 <div class="month-selector" role="group" aria-label="학습 월 선택">${months.map(m=>`<button class="month-select-btn ${month===m?'active':''}" data-action="month" data-month="${m}" aria-pressed="${month===m}">${monthLabel(m)}<span class="small">${records.filter(c=>c.months.includes(m)).length}개</span></button>`).join('')}</div>
 <div class="month-heading"><div><h2>${label} 커리큘럼</h2><p>${rangeText([month])} · <span class="month-heading-count">${inMonth.length}개 항목</span></p></div><button class="text-btn" data-action="navigate" data-route="annual">연간 보기 ${icon('arrow')}</button></div>
 ${inMonth.length?`<div class="monthly-grid" data-subject-scope="${allSubjects?'all':'one'}">${groups.join('')}</div>`:`<div class="panel">${emptyBlock(`${label}에 배정한 교재가 없습니다`,'선택한 강좌의 학습 월을 지정하면 이곳에 모입니다.','<button class="btn primary" data-action="navigate" data-route="plan">내 커리큘럼에서 배정하기</button>','wide-empty')}</div>`}`;
}

function feedbackButton(){
 return `<a class="btn" href="${FEEDBACK_URL}" target="_blank" rel="noopener noreferrer" aria-label="오류 제보·피드백 (새 탭)">${icon('message')}오류 제보·피드백</a>`;
}
function helpView(){
 return heading('사용 가이드')+`<article class="help-article">
 <section class="help-section"><h2>교재 선택 및 월 배정</h2><ol><li>과목과 검색어로 강좌 또는 교재를 찾습니다.</li><li>체크박스로 교재를 선택하고, 내 커리큘럼의 상세 정보에서 학습할 월을 지정합니다.</li><li>연간 로드맵에서는 월 칸을 눌러 배정·해제하거나, 같은 항목에서 여러 달을 드래그해 한 번에 배정할 수 있습니다.</li></ol><p>선택을 해제하면 배정한 학습 월도 함께 지워집니다.</p></section>
 <section class="help-section"><h2>계획 저장 및 이미지</h2><p>비로그인 계획은 페이지를 다시 열거나 새로고침하면 초기화됩니다. Google로 로그인하면 계정에 계획이 저장됩니다.</p><p>이미지로 저장을 누르면 모든 과목의 연간 로드맵을 PNG 한 장으로 내려받습니다. 배정한 월이 없으면 선택한 교재 목록을 저장합니다.</p></section>
 <section class="help-section"><h2>오류 제보 및 건의사항</h2>${feedbackButton()}</section>
 </article>`;
}
function rememberOpenGroups(){
 for(const group of document.querySelectorAll('details[data-catalog-family]')){
  if(group.open)ui.openGroups.add(group.dataset.catalogFamily);
  else ui.openGroups.delete(group.dataset.catalogFamily);
 }
}
function updateCatalogQuery(query){
 if(ui.query===query)return;
 ui.query=query;
 ui.limit=CATALOG_PAGE_SIZE;
 rememberOpenGroups();
 const records=filtered(),groups=catalogGroups(records);
 document.getElementById('catalog-results').innerHTML=catalogResults(groups);
 observeCatalogEnd();
 document.getElementById('catalog-result-count').textContent=groups.length+'개 항목';
 document.getElementById('catalog-search-clear').hidden=!query;
}
function render(){
 cancelRoadmapDrag();
 rememberOpenGroups();
 const focus=rememberFocus(),listScroll=document.getElementById('catalog-scroll')?.scrollTop||0;
 const annualScroll=document.querySelector('.annual-table')?.scrollLeft||0;
 updateNav();
 updateSaveBadge();
 document.getElementById('main-content').innerHTML={catalog:catalogView,plan:planView,annual:annualView,monthly:monthlyView,help:helpView}[ui.route]();
 const list=document.getElementById('catalog-scroll');
 if(list)list.scrollTop=listScroll;
 const timeline=document.querySelector('.annual-table');
 if(timeline)timeline.scrollLeft=annualScroll;
 observeCatalogEnd();
 restoreFocus(focus);
 syncSidebar();
}
function setSelected(id,on,announce=true,forBrowse=false){
 const c=get(id);if(!c)return;
 const bookId=on&&forBrowse?bundledCourseBooks.get(id):undefined;
 const book=bookId?get(bookId):undefined;
 const affected=[...(catalogItemIds.get(id)||[id]),...(book?(catalogItemIds.get(book.id)||[book.id]):[])];
 const before=new Map(affected.map(key=>[key,state.overrides[key]]));
 const patch=on?{selected:true}:{selected:false,months:[]};
 if(book){
  patch.bookSelectionSeparate=false;
  if(book.selected)patch.months=uniqueMonths([...c.months,...book.months]);
 }
 change(id,patch,false);
 if(book&&c.bookSelectionSeparate)delete state.overrides[id].price;
 if(book?.selected)change(book.id,{selected:false,months:[]},false);
 persist();render();
 if(detailId===id&&document.getElementById('detail-dialog').open){if(ui.route==='catalog')updateDetail();else openDetail(id);}
 if(announce)toast(on?'내 커리큘럼에 추가했습니다.':ui.route==='catalog'?'선택을 해제했습니다.':'선택과 학습 월을 해제했습니다.',()=>{
  if(id.startsWith('custom-'))change(id,{selected:c.selected,months:c.months},false);
  else for(const [key,override] of before){
   if(override)state.overrides[key]=override;
   else delete state.overrides[key];
  }
  persist();render();
  if(detailId===id&&document.getElementById('detail-dialog').open){if(ui.route==='catalog')updateDetail();else openDetail(id);}
  toast('선택을 되돌렸습니다.');
 });
}
function toggleMonth(id,m){const c=get(id);if(!c?.selected||ui.route==='catalog'||!MONTHS.includes(m))return;const months=c.months.includes(m)?c.months.filter(n=>n!==m):[...c.months,m].sort((a,b)=>a-b);change(id,{months});render();if(detailId===id&&document.getElementById('detail-dialog').open)updateDetail(true);}
const ROADMAP_MONTH='[data-roadmap-month]';
let roadmapDrag=null,skipRoadmapClick=false;

function clearRoadmapDrag(){
 const drag=roadmapDrag;
 if(!drag)return;
 roadmapDrag=null;
 for(const cell of drag.cells)cell.removeAttribute('data-roadmap-preview');
 if(drag.anchor.hasPointerCapture(drag.pointerId))drag.anchor.releasePointerCapture(drag.pointerId);
}

function startRoadmapDrag(e){
 if(!e.isPrimary||e.button!==0)return;
 clearRoadmapDrag();
 skipRoadmapClick=false;
 const anchor=e.target.closest(ROADMAP_MONTH);
 if(ui.route!=='annual'||!anchor)return;
 const row=anchor.closest('[data-roadmap-row]');
 const month=Number(anchor.dataset.month);
 roadmapDrag={anchor,row,cells:[...row.querySelectorAll(ROADMAP_MONTH)],pointerId:e.pointerId,id:anchor.dataset.id,
  start:month,end:month,x:e.clientX,y:e.clientY,active:false,leftAnchor:false};
 anchor.setPointerCapture(e.pointerId);
}

function trackRoadmapDrag(e){
 const drag=roadmapDrag;
 if(!drag||e.pointerId!==drag.pointerId)return;
 // Pointer capture keeps the gesture on the original button; hit-test the physical position.
 const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest(ROADMAP_MONTH);
 const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y);
 if(!drag.active&&(Math.max(dx,dy)<6||(e.pointerType==='touch'&&dy>dx)))return hit;
 if(hit!==drag.anchor)drag.leftAnchor=true;
 if(!hit||!drag.row.contains(hit))return hit;
 const month=Number(hit.dataset.month);
 if(month===drag.end)return hit;
 drag.active=true;
 drag.end=month;
 const first=Math.min(drag.start,month),last=Math.max(drag.start,month);
 for(const cell of drag.cells){
  const m=Number(cell.dataset.month);
  cell.toggleAttribute('data-roadmap-preview',m>=first&&m<=last);
 }
 return hit;
}

function endRoadmapDrag(e){
 const drag=roadmapDrag;
 if(!drag||e.pointerId!==drag.pointerId)return;
 const hit=trackRoadmapDrag(e);
 clearRoadmapDrag();
 if(!drag.active&&!drag.leftAnchor&&hit===drag.anchor)return; // A regular click still toggles one month.
 skipRoadmapClick=true;
 if(!drag.active||ui.route!=='annual'||!drag.row.isConnected)return;
 const c=get(drag.id);
 if(!c?.selected)return;
 const first=Math.min(drag.start,drag.end),last=Math.max(drag.start,drag.end);
 const months=uniqueMonths([...c.months,...MONTHS.slice(first,last+1)]);
 if(months.length===c.months.length)return;
 change(c.id,{months});
 render();
}

function cancelRoadmapDrag(e){
 if(!roadmapDrag||e?.pointerId!==undefined&&e.pointerId!==roadmapDrag.pointerId)return;
 clearRoadmapDrag();
 skipRoadmapClick=true;
}

function showDialog(id){const d=document.getElementById(id);if(!d.open){dismissToast();const el=document.activeElement;const attrs=el?.dataset||{};dialogFocus.set(id,{el,id:el?.id,key:attrs.focusKey,action:attrs.action,item:attrs.id});d.showModal();}document.body.style.overflow='hidden';placeToast();}
function closeDialog(id){const d=document.getElementById(id);if(!d.open)return;const a=dialogFocus.get(id);dialogFocus.delete(id);d.close();placeToast();const openDialogs=[...document.querySelectorAll('dialog[open]')];if(!openDialogs.length)document.body.style.overflow='';const main=document.getElementById('main-content'),current=openDialogs.at(-1)||document;let target=a?.el?.isConnected&&current.contains(a.el)?a.el:null;if(!target&&a?.id)target=current.querySelector('#'+CSS.escape(a.id));if(!target&&a?.key)target=current.querySelector('[data-focus-key="'+CSS.escape(a.key)+'"]');if(!target&&a?.action){const q='[data-action="'+CSS.escape(a.action)+'"]'+(a.item?'[data-id="'+CSS.escape(a.item)+'"]':'');target=current.querySelector(q);}if(!target||target===document.body)target=current===document?main:current.querySelector('button:not([disabled])');target?.focus({preventScroll:true});}
function orientationLink(c){
 if(!c.otUrl||!safeURL(c.otUrl))return '';
 return `<a class="price-source" href="${esc(c.otUrl)}" target="_blank" rel="noopener noreferrer">공개 OT 보기 ${icon('external')}</a>`;
}
function openDetail(id,forBrowse=false){detailId=id;detailBrowse=forBrowse;const c=get(id,detailBrowse);if(!c)return;document.getElementById('detail-dialog').innerHTML=`<div class="dialog-layout"><header class="dialog-head"><h2 id="detail-dialog-title">강좌·교재 상세</h2><button class="icon-btn" data-action="close-dialog" data-dialog="detail-dialog" aria-label="상세 닫기">${icon('close')}</button></header><div class="dialog-body"><div class="row wrap"><span class="badge orange">${subjectName(c.subject)}</span>${catalogCategories(c).map(label=>`<span class="badge">${esc(label)}</span>`).join('')}${releaseText(c)?'<span class="badge orange">'+esc(releaseText(c))+'</span>':''}${c.id.startsWith('custom-')?'<span class="badge">직접 추가</span>':''}</div>${c.status==='archived'?'<p class="detail-subnote">판매처에서 종료를 확인한 항목입니다.</p>':''}<h3 class="detail-title">${esc([offerTitle(c),c.bundledBookId&&c.componentLabel].filter(Boolean).join(' · '))}</h3><div class="detail-meta"><span>${esc(c.teacher||'저자 미정')}</span><span class="catalog-vendor">${vendorMark(c.store)}</span><span class="divider-dot">${isCourse(c)?'강의 있음':'강의 없음'}</span></div><section class="detail-section"><h3 >영역</h3><div class="areas">${displayAreas(c).length?displayAreas(c).map(a=>`<span class="badge">${esc(a)}</span>`).join(''):'<span class="muted small">미지정</span>'}</div></section>${ui.route!=='catalog'&&c.selected?`<section class="detail-section"><div class="between"><h3>학습 월 <span class="muted small">2026–2027년</span></h3><button class="text-btn" data-action="clear-months" data-id="${esc(c.id)}" id="clear-months-button">월 지우기</button></div><div class="month-picker" role="group" aria-label="학습 월 선택">${MONTHS.map(m=>`<button data-action="toggle-month" data-id="${esc(c.id)}" data-month="${m}" aria-pressed="${c.months.includes(m)}" aria-label="${monthLabel(m,m===0)} 학습" data-detail-month="${m}">${monthLabel(m)}</button>`).join('')}</div><p class="period-preview" id="period-preview" role="status" aria-atomic="true">${esc(monthsText(c.months))}</p></section>`:''}${lectureDetails(c)}${c.sessions?.length?`<section class="detail-section"><h3>개강 일정</h3>${c.sessions.map(session=>`<p>${esc(session)}</p>`).join('')}</section>`:''}<section class="detail-section"><h3>가격</h3><div class="price-full">${fullPrices(c)}</div>${c.store==='EBS'&&c.status==='scheduled'?'<p class="detail-subnote">권별 구성과 가격은 공개 후 반영합니다.</p>':''}<div class="detail-links">${orientationLink(c)}${(c.priceLinks||[]).filter(safeURL).map((url,i)=>`<a class="price-source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">바로가기 링크${c.priceLinks.length>1?' '+(i+1):''} ${icon('external')}</a>`).join('')}</div></section>${c.id.startsWith('custom-')?`<button class="text-btn" style="color:var(--danger)" data-action="delete-custom" data-id="${esc(c.id)}">${icon('trash')}직접 추가 항목 삭제</button>`:''}</div><footer class="dialog-foot"><button class="btn" data-action="edit" data-id="${esc(c.id)}">${icon('edit')}정보 수정</button>${ui.route==='catalog'?detailSelectionBox(c):`<button class="btn primary" data-action="toggle-selection" data-id="${esc(c.id)}" id="detail-selection-button"></button>`}${ui.route!=='catalog'&&c.selected?'<button type="button" class="btn" data-action="close-dialog" data-dialog="detail-dialog">완료</button>':''}</footer></div>`;updateDetail();showDialog('detail-dialog');}
function detailSelectionBox(c){
 return `<label class="detail-select-label" data-subject-color="${c.subject}"><input type="checkbox" id="detail-select-checkbox" data-select="${esc(c.id)}" ${detailBrowse?'data-browse':''} ${c.selected?'checked':''}>내 커리큘럼에 담기</label>`;
}
function updateDetail(monthsChanged=false){const c=get(detailId,detailBrowse);if(!c)return;const d=document.getElementById('detail-dialog');d.querySelectorAll('[data-detail-month]').forEach(b=>b.setAttribute('aria-pressed',String(c.months.includes(Number(b.dataset.detailMonth)))));const period=d.querySelector('#period-preview');if(period)period.textContent=(monthsChanged?'반영됨 · ':'')+monthsText(c.months);const clear=d.querySelector('#clear-months-button');if(clear)clear.disabled=!c.months.length;const checkbox=d.querySelector('#detail-select-checkbox');if(checkbox)checkbox.checked=c.selected;const btn=d.querySelector('#detail-selection-button');if(btn){btn.innerHTML=icon(c.selected?'check':'plus')+(c.selected?'선택됨 · 해제':'내 커리큘럼에 추가');btn.classList.toggle('soft',c.selected);btn.classList.toggle('primary',!c.selected);btn.setAttribute('aria-pressed',String(c.selected));}}
function categoryChoices(subject,selected=''){
 return '<option value="">선택 안 함</option>'+(SUBJECT_CATEGORIES[subject]||[]).map(value=>`<option value="${esc(value)}"${value===selected?' selected':''}>${esc(value)}</option>`).join('');
}
function itemChoiceField(name,label,items,current){
 const values=unique(items.map(c=>c[name]?.trim())).sort((a,b)=>a.localeCompare(b,'ko-KR'));
 const value=current?.trim()||'',direct=Boolean(value&&!values.includes(value));
 return `<div class="form-field">
  <label for="item-${name}">${label}</label>
  <select id="item-${name}" name="${name}" data-direct-field="${name}Custom">
   <option value="">선택 안 함</option><option value="" data-direct${direct?' selected':''}>직접 입력</option>
   ${values.map(option=>`<option value="${esc(option)}"${option===value?' selected':''}>${esc(option)}</option>`).join('')}
  </select>
  <input type="text" name="${name}Custom" maxlength="120" aria-label="${label} 직접 입력" placeholder="${label} 입력" value="${direct?esc(value):''}"${direct?'':' hidden disabled'}>
 </div>`;
}
function openForm(id){
 formEditId=id||null;
 const c=id?get(id):{name:'',subject:ui.subject==='all'?'ko':ui.subject,teacher:'',store:'',category:'',lecture:false,areas:[],price:'',priceLinks:[]};
 const options=all().filter(item=>item.status!=='archived'&&!item.catalogExcluded);
 const costs=itemCosts(c,false);
 const exact=cost=>cost?.min!==undefined&&!cost.unknown&&cost.min===cost.max?String(cost.min):'';
 const tuition=exact(costs.tuition),book=exact(costs.books);
 const previousPrice=c.price&&(c.lecture&&!tuition||!book)?c.price:'';
 document.getElementById('form-dialog').innerHTML=`<form id="item-form" class="dialog-layout">
  <header class="dialog-head">
   <h2 id="form-dialog-title">${id?'항목 정보 수정':'강좌·교재 직접 추가'}</h2>
   <button type="button" class="icon-btn" data-action="close-dialog" data-dialog="form-dialog" aria-label="입력 창 닫기">${icon('close')}</button>
  </header>
  <div class="dialog-body">
   <div class="form-error" id="item-error" role="alert"></div>
   <div class="form-grid">
    <label class="form-field full"><span>이름 <span class="required-mark" aria-hidden="true">*</span></span><input name="name" type="text" required maxlength="250" value="${esc(c.name)}" placeholder="강좌 또는 교재 이름" autofocus></label>
    <label class="form-field"><span>과목 <span class="required-mark" aria-hidden="true">*</span></span><select name="subject" required>${SUBJECTS.map(s=>`<option value="${s.id}" ${c.subject===s.id?'selected':''}>${s.name}</option>`).join('')}</select></label>
    <label class="form-field">분류<select name="category">${categoryChoices(c.subject,c.category)}</select></label>
    ${itemChoiceField('teacher','강사·저자',options,c.teacher)}
    ${itemChoiceField('store','구매처',options,c.store)}
    <fieldset class="form-field form-areas full"><legend>영역</legend><div class="area-choices" data-area-choices>${areaChoices(c.subject,id?displayAreas(c):[])}</div></fieldset>
    <div class="item-lecture-row">
     <label class="item-lecture"><input type="checkbox" name="lecture" value="true" ${c.lecture?'checked':''}>강의 있음</label>
     <label class="form-field" data-tuition-field><span>강좌비 <span class="muted">(원)</span></span><input name="tuition" type="number" min="0" step="1" inputmode="numeric" placeholder="가격 미정" value="${tuition}"></label>
    </div>
    <label class="form-field full"><span>교재비 <span class="muted">(원)</span></span><input name="bookCost" type="number" min="0" step="1" inputmode="numeric" placeholder="가격 미정" value="${book}"></label>
    ${previousPrice?'<p class="form-price-original">현재 가격 · '+esc(formatPriceText(previousPrice))+'</p>':''}
    <label class="form-field full">판매처 URL<input name="priceLink" type="url" value="${esc(c.priceLinks?.[0]||'')}" maxlength="2000" placeholder="https://… (선택 사항)"></label>
   </div>
   ${id?'<p class="detail-subnote">수정 사항이 내 계획에 반영됩니다.</p>':''}
  </div>
  <footer class="dialog-foot">
   <button type="button" class="btn" data-action="close-dialog" data-dialog="form-dialog">취소</button>
   <button type="submit" class="btn primary">${id?'수정 저장':'추가'}</button>
  </footer>
 </form>`;
 updateItemForm(document.getElementById('item-form'));
 showDialog('form-dialog');
}
function areaChoices(subject,selected=[]){
 return FILTER_AREAS[subject].map(area=>`<label><input type="checkbox" name="areas" value="${esc(area)}" ${selected.includes(area)?'checked':''}><span>${esc(area)}</span></label>`).join('');
}
function updateItemForm(form){
 const hideTuition=!form.elements.lecture.checked;
 form.querySelector('[data-tuition-field]').hidden=form.elements.tuition.disabled=hideTuition;
 for(const choice of form.querySelectorAll('[data-direct-field]')){
  const manual=choice.selectedOptions[0]?.hasAttribute('data-direct');
  const input=form.elements[choice.dataset.directField];
  input.hidden=input.disabled=!manual;
 }
 form.querySelector('button[type="submit"]').disabled=!form.elements.name.value.trim();
}

function showFormError(field,message){const e=document.getElementById('item-error');e.textContent=message;e.classList.add('visible');field.setAttribute('aria-invalid','true');field.focus();e.scrollIntoView({block:'nearest'});}
function submitItem(form){
 const d=new FormData(form),id=formEditId,name=String(d.get('name')).trim(),url=String(d.get('priceLink')).trim();
 form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
 if(!name)return showFormError(form.elements.name,'이름을 입력해 주세요.');
 if(url&&!safeURL(url))return showFormError(form.elements.priceLink,'가격 출처는 http 또는 https 주소로 입력해 주세요.');
 const subject=String(d.get('subject')),category=String(d.get('category'));
 if(category&&!SUBJECT_CATEGORIES[subject]?.includes(category))return showFormError(form.elements.category,'선택한 과목의 분류를 골라 주세요.');
 const chosenAreas=new Set(d.getAll('areas'));
 const areas=FILTER_AREAS[subject].filter(area=>chosenAreas.has(area));
 if(!id&&state.custom.length>=1000)return showFormError(form.elements.name,'직접 추가 항목은 이 기기에서 1,000개까지 저장할 수 있습니다.');
 const existing=id?get(id):null,firstLink=existing?.priceLinks?.[0]||'',priceLinks=url===firstLink?(existing?.priceLinks||[]):url?[url]:[];
 const lecture=d.get('lecture')==='true';
 const amounts=[];
 const priceFields=[['tuition','강좌'],['bookCost','교재']];
 const updatePrice=!existing||lecture!==existing.lecture||priceFields.some(([field])=>!form.elements[field].disabled&&form.elements[field].value!==form.elements[field].defaultValue);
 for(const [field,label] of priceFields){
  if(!d.has(field)||d.get(field)==='')continue;
  const amount=Number(d.get(field));
  if(!Number.isSafeInteger(amount)||amount<0)return showFormError(form.elements[field],'0 이상의 정수 금액을 입력해 주세요.');
  amounts.push(label+' '+amount.toLocaleString('ko-KR')+'원');
 }
 const price=updatePrice?amounts.join(' / '):existing.price;
 const itemChoice=name=>String(d.get(name+'Custom')??d.get(name)??'').trim();
 const patch={name,subject,teacher:itemChoice('teacher'),store:itemChoice('store'),category,lecture,areas,price,priceLinks};
 let newId=id;if(id){change(id,patch);}else{newId='custom-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);state.custom.push({id:newId,...patch,selected:true,months:[]});persist();}
 const returningToDetail=Boolean(id&&detailId===id&&document.getElementById('detail-dialog').open);
 closeDialog('form-dialog');render();openDetail(newId,returningToDetail&&detailBrowse);
 if(returningToDetail)document.querySelector('#detail-dialog [data-action="edit"]')?.focus({preventScroll:true});
 toast(id?'내 계획의 항목 정보를 수정했습니다.':'새 항목을 추가했습니다.');
}
function confirmAction(title,body,label,fn,danger=false){pendingConfirm=fn;document.getElementById('confirm-dialog').innerHTML=`<div class="dialog-layout"><header class="dialog-head"><h2 id="confirm-dialog-title">${title}</h2><button class="icon-btn" data-action="close-dialog" data-dialog="confirm-dialog" aria-label="확인 창 닫기">${icon('close')}</button></header><div class="dialog-body confirm-body">${body}</div><footer class="dialog-foot"><button class="btn" data-action="close-dialog" data-dialog="confirm-dialog">취소</button><button class="btn ${danger?'danger':'primary'}" data-action="confirm" id="confirm-action">${label}</button></footer></div>`;showDialog('confirm-dialog');}
function clearScope(){
 const records=subjectScope(selected());
 if(!records.length)return;
 confirmAction('선택을 해제할까요?',`선택한 ${records.length}개 항목과 배정한 학습 월을 지웁니다.`,'선택 해제',()=>{
  records.forEach(c=>change(c.id,{selected:false,months:[]},false));persist();render();
  toast(`${records.length}개 항목의 선택을 해제했습니다.`,()=>{
   records.forEach(c=>change(c.id,{selected:true,months:c.months},false));persist();render();toast('선택을 되돌렸습니다.');
  });
 });
}
function download(filename,data,type='application/json'){try{const blob=data instanceof Blob?data:new Blob([data],{type}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);toast(blob.type.startsWith('image/')?'이미지를 다운로드했습니다':'파일 다운로드를 요청했습니다.');}catch{toast('브라우저에서 다운로드를 허용해 주세요.');}}


function decodeBackup(text){const b=JSON.parse(text);if(!['formed.curriculum','dugae.curriculum'].includes(b.format)||b.version!==1||b.edition!==EDITION)throw Error('이 플래너의 백업 파일을 선택해 주세요.');return validateState(b.state);}
function closeMenu(){const s=document.getElementById('sidebar');s.classList.remove('open');document.getElementById('menu-backdrop').classList.remove('open');document.getElementById('menu-button').setAttribute('aria-expanded','false');syncSidebar();}
function syncSidebar(){const mobile=matchMedia('(max-width:720px)').matches,open=document.getElementById('sidebar').classList.contains('open');document.getElementById('sidebar').inert=mobile&&!open;for(const el of document.querySelectorAll('.main-shell,.mobile-nav,.skip'))el.inert=mobile&&open;}
function resetFilters(){Object.assign(ui,{query:'',category:SUBJECT_CATEGORIES[ui.subject]?.[0]||SUBJECT_CATEGORIES.ko[0],teacher:'all',store:'all',lecture:'all',area:'all',limit:CATALOG_PAGE_SIZE});}
// All visible controls use this delegated event layer; nothing calls Notion or a server.
document.addEventListener('pointerdown',startRoadmapDrag);
document.addEventListener('pointermove',trackRoadmapDrag,{passive:true});
document.addEventListener('pointerup',endRoadmapDrag);
document.addEventListener('pointercancel',cancelRoadmapDrag);
document.addEventListener('lostpointercapture',cancelRoadmapDrag);
window.addEventListener('blur',()=>cancelRoadmapDrag());
document.addEventListener('click',e=>{
 if(skipRoadmapClick&&e.detail){skipRoadmapClick=false;e.preventDefault();return;}
 const helpLink=e.target.closest('[data-help-link]');if(helpLink){e.preventDefault();document.querySelector(helpLink.getAttribute('href'))?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});return;}
 const b=e.target.closest('[data-action]');if(!b||b.disabled)return;const a=b.dataset.action,id=b.dataset.id,m=Number(b.dataset.month);
 if(a==='navigate'){if(b.dataset.allSubjects==='true'){ui.subject='all';resetFilters();}navigate(b.dataset.route);}
 else if(a==='subject'){
  const subject=ui.route!=='catalog'&&ui.subject===b.dataset.subject?'all':b.dataset.subject;
  if(subject!==ui.subject)Object.assign(ui,{advanced:false,passControlsOpen:false,otherPassesOpen:false});
  ui.subject=subject;resetFilters();render();
 }
 else if(a==='category'){ui.category=b.dataset.value;ui.limit=CATALOG_PAGE_SIZE;render();}
 else if(a==='filters'){ui.advanced=!ui.advanced;render();}
 else if(a==='filters-reset'){Object.assign(ui,{teacher:'all',store:'all',lecture:'all',area:'all',limit:CATALOG_PAGE_SIZE});render();}
 else if(a==='search-reset-all'){
  Object.assign(ui,{query:'',teacher:'all',store:'all',lecture:'all',area:'all',limit:CATALOG_PAGE_SIZE});
  render();document.getElementById('catalog-search')?.focus({preventScroll:true});
 }
 else if(a==='search-clear'){
  const input=document.getElementById('catalog-search');
  input.value='';input.focus();updateCatalogQuery('');
 }
 else if(a==='detail')openDetail(id,Object.hasOwn(b.dataset,'browse'));
 else if(a==='add')openForm();
 else if(a==='edit')openForm(id);
 else if(a==='close-dialog')closeDialog(b.dataset.dialog);
 else if(a==='remove')setSelected(id,false);
 else if(a==='toggle-selection')setSelected(id,!get(id).selected);
 else if(a==='toggle-month')toggleMonth(id,m);
 else if(a==='clear-months'){const old=[...get(id).months];change(id,{months:[]});render();updateDetail();toast('학습 월을 지웠습니다.',()=>{change(id,{months:old});render();updateDetail();toast('학습 월을 복원했습니다.');});}
 else if(a==='clear-scope')clearScope();
 else if(a==='other-passes'){ui.otherPassesOpen=!ui.otherPassesOpen;ui.passControlsOpen=true;render();}
 else if(a==='pass-price')openPassPrice(id);
 else if(a==='month'){ui.month=m;render();}
 else if(a==='image-save')savePlanImage(b);
 else if(a==='account')toggleAccountPanel();
 else if(a==='account-close')hideAccountPanel();
 else if(a==='google-sign-in')startGoogleSignIn();
 else if(a==='google-sign-out')signOutPlan();
 else if(a==='account-use-cloud')resolveAccountConflict(false);
 else if(a==='account-keep-local')resolveAccountConflict(true);
 else if(a==='confirm'){const fn=pendingConfirm;pendingConfirm=null;closeDialog('confirm-dialog');fn?.();}
 else if(a==='delete-custom'){const c=get(id);confirmAction('직접 추가 항목을 삭제할까요?',`<strong>${esc(c.name)}</strong>의 선택과 학습 월을 포함해 이 기기에서 삭제합니다.`,'항목 삭제',()=>{state.custom=state.custom.filter(x=>x.id!==id);persist();closeDialog('detail-dialog');render();toast('직접 추가 항목을 삭제했습니다.',()=>{state.custom.push(c);persist();render();toast('항목을 복원했습니다.');});},true);}
 else if(a==='undo'&&toastUndo){const fn=toastUndo;toastUndo=null;fn();}
 else if(a==='menu'){document.getElementById('sidebar').classList.add('open');document.getElementById('menu-backdrop').classList.add('open');b.setAttribute('aria-expanded','true');syncSidebar();document.querySelector('#desktop-nav button')?.focus();}
 else if(a==='close-menu'){closeMenu();document.getElementById('menu-button').focus({preventScroll:true});}
});
document.addEventListener('input',e=>{
 const input=e.target;
 if(input.id==='catalog-search'&&!e.isComposing)updateCatalogQuery(input.value);
 if(input.form?.id==='item-form')updateItemForm(input.form);
});
document.addEventListener('compositionend',e=>{if(e.target.id==='catalog-search')updateCatalogQuery(e.target.value);});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.select)setSelected(t.dataset.select,t.checked,true,Object.hasOwn(t.dataset,'browse'));else if(t.dataset.pass)changePass(t);else if(t.matches('[data-pass-quote]')&&t.value!=='')t.form.elements.amount.value=t.value;else if(t.dataset.filter){ui[t.dataset.filter]=t.value;if(t.dataset.filter==='store'&&ui.teacher!=='all'&&!teacherOptions().includes(ui.teacher))ui.teacher='all';ui.limit=CATALOG_PAGE_SIZE;render();}else if(t.form?.id==='item-form'){
 if(t.name==='subject'){
  const category=t.form.elements.category;
  category.innerHTML=categoryChoices(t.value,category.value);
  t.form.querySelector('[data-area-choices]').innerHTML=areaChoices(t.value);
 }
 updateItemForm(t.form);
}});
document.addEventListener('toggle',e=>{
 const node=e.target;
 if(!node.isConnected)return;
 if(node.id==='pass-settings')ui.passControlsOpen=node.open;
 if(node.id==='catalog-selection'&&mobileLayout.matches)ui.railOpen=node.open;
 const family=node.dataset.catalogFamily;
 if(family){if(node.open)ui.openGroups.add(family);else ui.openGroups.delete(family);}
},true);
document.addEventListener('submit',e=>{
 if(e.target.id==='catalog-search-form'){e.preventDefault();updateCatalogQuery(e.target.elements.query.value);}
 else if(e.target.id==='item-form'){e.preventDefault();submitItem(e.target);}
 else if(e.target.id==='pass-price-form'){e.preventDefault();savePassPrice(e.target);}
});
document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d)closeDialog(d.id);});d.addEventListener('cancel',e=>{e.preventDefault();closeDialog(d.id);});d.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.style.overflow='';});});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(roadmapDrag){e.preventDefault();cancelRoadmapDrag();return;}
 if(document.getElementById('sidebar').classList.contains('open')){closeMenu();document.getElementById('menu-button').focus();}
});
window.addEventListener('popstate',()=>{const r=location.hash.slice(1);if(routes.includes(r))openRoute(r);else if(!r)openRoute('catalog');});
mobileLayout.addEventListener('change',()=>{
 closeMenu();
 const rail=document.getElementById('catalog-selection');
 if(rail)rail.open=!mobileLayout.matches||ui.railOpen;
 observeCatalogEnd();
});
document.getElementById('menu-button').innerHTML=icon('menu');document.getElementById('close-menu-button').innerHTML=icon('close');document.getElementById('image-save-top').innerHTML=icon('image')+'<span>이미지로 저장</span>';
document.querySelector('.site-footer')?.insertAdjacentHTML('beforeend',feedbackButton());
/* DUGAE_ACCOUNT */
/* DUGAE_IMAGE */
window.Dugae=Object.freeze({version:'2.1',getSnapshot:()=>JSON.parse(JSON.stringify({items:all(),ui,state})),getPeriod:months=>range(months),validateBackup:text=>decodeBackup(text)});
window.addEventListener('pageshow',event=>{
 if(!event.persisted||accountSession||accountBusy)return;
 state=blankState();
 detailId=null;
 formEditId=null;
 pendingConfirm=null;
 hideAccountPanel();
 document.querySelectorAll('dialog[open]').forEach(dialog=>closeDialog(dialog.id));
 dismissToast();
 render();
});
render();
restoreAccount();
})();
