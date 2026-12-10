const SUBJECT_CATEGORIES=CATALOG.categories||{
 ko:['개념/기초','기출','EBS','N제/주간지','파이널'],
 ma:['개념/기초','실전 개념/스킬','기출','N제'],
 en:['기출','EBS','듣기','단어','문법','독해'],
 so:['개념/기초','실전개념/스킬','기출','N제'],
 sc:['개념/기초','실전개념/스킬','기출','N제']
};
const VENDOR_ICONS={
 '메가스터디':'./vendor-megastudy.png',
 '대성마이맥':'https://cdnimg.mimacstudy.com/FRONT/icon/favicon.ico',
 '대성인라이브':'https://cdnimg.mimacstudy.com/FRONT/icon/favicon.ico',
 '이투스':'https://img.etoos.com/enp/front/main/icons/favicon.ico',
 '시대인재북스':'https://img.sdij.com/common/favicon.png',
 '시대인재 라이브':'https://www.sdijon.com/assets/images/shortcut-180.png'
};
const CATALOG_PAGE_SIZE=50;
const FILTER_AREAS=CATALOG.filterAreas||{
 ko:['독서와 작문','문학','화법과 언어'],ma:['대수','미적분1','확률과 통계'],
 en:['듣기','독해','어휘'],so:['윤리','지리','경제','법/사회'],sc:['물리','화학','생명과학','지구과학']
};
const PROVIDER_ORDER={
 '메가스터디':{weight:1,teachers:{
  ko:['강민철','김동욱','이원준','김상훈','박석준'],ma:['현우진','양승진','김기현','김성은','이승효','엄소연','강영찬'],
  en:['조정식','김지영','김기철','또선생','김동영','김선덕','고수현'],
  so:['이다지','이기상','윤성훈','김종익','김용택','NEXtUS'],
  sc:['장풍','배기범','J&B','고석용','한종철','강민웅','정우정']
 }},
 '대성마이맥':{weight:.90,teachers:{
  ko:['김승리','유대종','정석민','김상훈','김젬마'],ma:['한석원','이미지','정병호','김범준','이창무','주예지','손승연'],
  en:['이명학','이영수','션티','하지웅'],so:['임정환','손고운','최성주','최여름'],sc:['정석준','신영철']
 }},
 '이투스':{weight:.80,teachers:{
  ko:['박광일','김민정','신영균','김민경','방동진','심찬우','유현주'],ma:['정승제','강윤구','김동환','양지용','최하나','김성호','오르새','권혁진'],
  en:['김동하','주혜연','그레이스','정연','최서아'],so:['이지영','양호승','김현수','반주원'],
  sc:['이규철','이승후','안성진','조윤호','양서현','엄영대','홍인왕','박현우']
 }},
 '시대인재 라이브':{weight:.76,teachers:{ko:['강은양','서준혁','유신'],ma:['강기원','김현우','박종민','장재원'],sc:['강준호','김강민','박선']}},
 '시대인재북스':{weight:.72,teachers:{ko:['강은양'],ma:['이해원','이해원·인터그레이트']}}
};
const OFFER_AREAS={
 ko:['화법·작문·언어','독서와 작문','화법과 언어','화법과 작문','언어와 매체','독서','비문학','문학','화법','작문','언어','문법','어휘'],
 ma:['공통수학1','공통수학2','확률과 통계','확통','미적분Ⅰ','미적분I','미적분1','미적분l','대수'],
 en:['듣기','영어 듣기','단어','어휘','문법','어법','독해','구문'],
 so:['통합사회Ⅰ','통합사회Ⅱ','통합사회1','통합사회2'],
 sc:['통합과학Ⅰ','통합과학Ⅱ','통합과학1','통합과학2']
};

function cleanTitle(value){
 return value.replace(/(?<!\d)20(?:27|28)(?!\d)\s*(?:학년도)?\s*(?:수능\s*대비|대비)?/gi,'')
  .replace(/\[\s*\]|\(\s*\)/g,'').replace(/^\s*(?:\[\s*NEW\s*\]|NEW\b)[\s:·-]*/i,'')
  .replace(/\s+/g,' ').trim().replace(/^[-_:· ]+|[-_:· ]+$/g,'')||value;
}
function displayTeacher(value){
 return /^강은양(?:\s*[（(]?\s*KEY\s*국어\s*연구소\s*[）)]?)?$/i.test(value.trim())?'강은양':value;
}
function catalogCategory(c){
 const order=SUBJECT_CATEGORIES[c.subject];
 return order.includes(c.category)?c.category:c.subject==='en'?'독해':order[0];
}
function displayAreas(c){
 return c.filterAreas?.length?c.filterAreas:FILTER_AREAS[c.subject];
}
function isCourse(c){return c.hasLectures??c.lecture;}
function releaseLabel(c){
 if(c.status!=='scheduled')return '';
 return c.releaseMonth?c.releaseMonth+'월 출시 예정':'미출시';
}
function vendorMark(store){
 const source=Object.hasOwn(VENDOR_ICONS,store)?VENDOR_ICONS[store]:null;
 return source?`<img class="vendor-icon" src="${source}" alt="${esc(store)}" title="${esc(store)}" width="18" height="18" referrerpolicy="no-referrer">`:esc(store);
}
function normalizeArea(s){
 return s.normalize('NFKC').toLowerCase().replace(/\s+/g,'').replace(/^확통$/,'확률과통계')
  .replace(/(통합사회|통합과학)ii$/,'$12').replace(/(미적분|통합사회|통합과학)[il]$/,'$11');
}
function variantInfo(c){
 const areas=OFFER_AREAS[c.subject]||[];
 const matchArea=s=>areas.find(a=>normalizeArea(a)===normalizeArea(s));
 let name=c.name;
 let area=c.offerArea||'';
 const tagged=name.replace(/[\[(]([^\])]+)[\])]/g,(whole,tag)=>{
  const match=matchArea(tag);
  if(!match||area&&normalizeArea(area)!==normalizeArea(match))return whole;
  area=match;
  return '';
 });
 if(tagged!==name)name=tagged;
 if(!area){
  for(const v of [...areas].sort((a,b)=>b.length-a.length)){
   if(name.endsWith(' '+v)){area=v;name=name.slice(0,-v.length);break;}
   if(!name.startsWith(v+'의 ')&&!name.startsWith(v+' '))continue;
   area=v;
   name=name.slice(v.length).replace(/^의\s+/,'');
   break;
  }
 }
 return {name:name.replace(/\s+/g,' ').trim().replace(/[-·: ]+$/,'')||c.name,area};
}
function offersFor(item){
 if(item.areas.length<2||!item.price.includes(' / '))return [];
 const prices=item.price.split(/\s+\/\s+/);
 const offers=item.areas.flatMap(area=>{
  const price=prices.find(part=>part.startsWith(area+' '));
  if(!price)return [];
  const key=[...normalizeArea(area)].reduce((n,ch)=>Math.imul(n,31)+ch.codePointAt(0)|0,0)>>>0;
  return [{...item,id:'offer-'+item.id+'-'+key,offerArea:area,parentId:item.id,areas:[area],
   price:price.slice(area.length).trim(),selected:false,months:[]}];
 });
 return offers.length>1?offers:[];
}
const splitOffers=SEED.flatMap(offersFor);
const splitItemIds=new Set(splitOffers.map(c=>c.parentId));

function catalogGroups(records){
 const families=new Map();
 for(const c of records){
  const variant=variantInfo(c);
  const key=variant.area?JSON.stringify([c.subject,c.category,c.store,c.teacher,c.lecture,c.academicYear||2028,variant.name.toLowerCase()]):c.id;
  if(!families.has(key))families.set(key,{key,name:variant.name,offers:[]});
  const group=families.get(key);
  const existing=variant.area?group.offers.findIndex(o=>normalizeArea(o.area)===normalizeArea(variant.area)):-1;
  if(existing<0)group.offers.push({course:c,area:variant.area});
  else if(c.selected||!group.offers[existing].course.selected&&Boolean(c.verifiedOn)>Boolean(group.offers[existing].course.verifiedOn)){
   group.offers[existing]={course:c,area:variant.area};
  }
 }
 return [...families.values()];
}

function sortRecords(records){
 const subjectIndex=id=>SUBJECTS.findIndex(s=>s.id===id);
 const catIndex=c=>SUBJECT_CATEGORIES[c.subject].indexOf(c.category);
 return [...records].sort((a,b)=>subjectIndex(a.subject)-subjectIndex(b.subject)
  ||catIndex(a)-catIndex(b)||popularity(b)-popularity(a)||a.teacher.localeCompare(b.teacher,'ko')||a.name.localeCompare(b.name,'ko',{numeric:true}));
}
function popularity(c){
 const profile=PROVIDER_ORDER[c.store];
 const rank=profile?.teachers[c.subject]?.indexOf(c.teacher)??-1;
 return rank<0?0:profile.weight/(rank+1)**.75;
}

function selectionBox(c,context='catalog'){
 const label=c.offerArea?c.name+' '+c.offerArea:c.name;
 return `<label class="select-check"><input type="checkbox" data-select="${esc(c.id)}" ${c.selected?'checked':''} aria-label="${esc(label)} ${context==='rail'?'선택 해제':'선택'}" data-focus-key="select-${context}-${esc(c.id)}">${icon('check')}</label>`;
}
function infoButton(c){
 return `<button class="icon-btn course-detail-button" data-action="detail" data-id="${esc(c.id)}" data-focus-key="detail-${esc(c.id)}" aria-label="${esc(c.name)} 상세 정보" title="상세 정보">${icon('info')}</button>`;
}
function listingMeta(c,includeArea=true,includeRelease=true){
 const area=includeArea?displayAreas(c).join(' · '):'';
 const release=includeRelease?releaseLabel(c):'';
 return `<div class="course-meta"><span class="catalog-vendor">${vendorMark(c.store)}</span>${c.teacher?'<span>'+esc(c.teacher)+'</span>':''}${area?'<span>'+esc(area)+'</span>':''}${release?'<span class="release-label">'+esc(release)+'</span>':''}</div>`;
}
function catalogRow(c,area=''){
 const title=area||c.name;
 return `<article class="course-row ${area?'offer-row':''} ${c.selected?'is-selected':''}" data-subject-color="${c.subject}">
  ${selectionBox(c)}
  <div class="course-main"><h3><button class="course-title" data-action="toggle-selection" data-id="${esc(c.id)}" data-focus-key="item-${esc(c.id)}" aria-pressed="${c.selected}">${esc(title)}</button></h3>
   ${area?(releaseLabel(c)?'<p class="release-label">'+esc(releaseLabel(c))+'</p>':''):listingMeta(c)}</div>
  <span class="course-price">${catalogPrice(c)}</span>${infoButton(c)}
 </article>`;
}
function catalogGroup(group){
 if(group.offers.length===1)return catalogRow({...group.offers[0].course,name:group.name});
 const first=group.offers[0].course;
 const checked=group.offers.filter(o=>o.course.selected).length;
 return `<details class="catalog-family" data-catalog-family="${esc(group.key)}" data-subject-color="${first.subject}" ${ui.openGroups.has(group.key)?'open':''}>
  <summary><span class="catalog-family-icon">${icon('down')}</span><span class="catalog-family-body"><span class="catalog-family-title">${esc(group.name)}</span>${listingMeta(first,false,false)}</span>
  <span class="catalog-family-count">${checked?checked+'개 선택':group.offers.length+'개 영역'}</span></summary>
  <div class="catalog-offers">${group.offers.map(o=>catalogRow(o.course,o.area)).join('')}</div>
 </details>`;
}
function availableCategories(records){
 const ordered=SUBJECT_CATEGORIES[ui.subject]||[...new Set(Object.values(SUBJECT_CATEGORIES).flat())];
 const inScope=new Set(records.map(c=>c.category));
 return ordered.filter(c=>inScope.has(c));
}
