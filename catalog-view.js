const SUBJECT_CATEGORIES=Object.fromEntries(Object.entries(CATALOG.categories||{
 ko:['개념/기초','기출','EBS','N제/주간지','파이널'],
 ma:['개념/기초','실전 개념/스킬','기출','N제'],
 en:['기출','EBS','듣기','단어','문법','독해'],
 so:['개념/기초','실전 개념/스킬','기출','EBS','N제'],
 sc:['개념/기초','실전 개념/스킬','기출','EBS','N제']
}).map(([subject,categories])=>{
 const ordered=categories.map(categoryLabel);
 // Older cached snapshots did not have an EBS tab for the integrated subjects.
 if(integratedSubject(subject)&&!ordered.includes('EBS')){
  const practice=ordered.indexOf('N제');
  ordered.splice(practice<0?ordered.length:practice,0,'EBS');
 }
 return [subject,ordered];
}));
const VENDOR_ICONS={
 '메가스터디':'./vendor-megastudy.png',
 '대성마이맥':'https://cdnimg.mimacstudy.com/FRONT/icon/favicon.ico',
 '대성인라이브':'https://cdnimg.mimacstudy.com/FRONT/icon/favicon.ico',
 '이투스':'https://img.etoos.com/enp/front/main/icons/favicon.ico',
 '시대인재북스':'https://img.sdij.com/common/favicon.png',
 '시대인재C':'https://img.sdij.com/common/favicon.png',
 '이감':'https://www.yigam.co.kr/favicon-152.png',
 '바탕':'https://www.battant.net/img/common/favicon.ico',
 '한수':'https://ihansu.co.kr/web/upload/favicon-8b4cc673ad9fe0e667c7d52b61b68549.ico',
 '상상':'https://imaginecne.com/upload/conf/imaginecne3.ico',
 'EBS':'https://static.ebs.co.kr/www/favicon/favicon.ico',
 '시대인재 라이브':'https://www.sdijon.com/assets/images/shortcut-180.png'
};
const CATALOG_PAGE_SIZE=50;
const FILTER_AREAS=CATALOG.filterAreas||{
 ko:['독서와 작문','문학','화법과 언어'],ma:['대수','미적분1','확률과 통계','공통수학','중학수학'],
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
 ma:['대수','미적분Ⅰ','미적분I','미적분1','미적분l','확률과 통계','확률과통계','확통','공통수학1','공통수학2','공통수학','중학수학'],
 en:['듣기','영어 듣기','단어','어휘','문법','어법','독해','구문'],
 so:['통합사회Ⅰ','통합사회Ⅱ','통합사회1','통합사회2'],
 sc:['통합과학Ⅰ','통합과학Ⅱ','통합과학1','통합과학2']
};

const AREA_TITLE_TAG=/^(?:국어|수학|영어|통합사회[12ⅠⅡ]?|통합과학[12ⅠⅡ]?|독서와작문|독서|비문학|문학|화법과언어|화법과작문|언어와매체|화작|언매|화법|작문|언어|문법|대수|미적분[1ⅠI]?|확률과통계|확통|공통수학[12ⅠⅡ]?|중학수학|듣기|독해|어휘|단어|윤리|지리|경제|법과사회|법|사회|물리|화학|생명과학|지구과학)$/iu;
function cleanTitle(value){
 let title=value.replace(/(?<!\d)20(?:27|28)(?!\d)\s*(?:학년도)?\s*(?:수능\s*대비|대비)?/gi,'')
  .replace(/\[\s*\]|\(\s*\)/g,'').replace(/\s+/g,' ').trim();
 const leadingTag=/^(?:\[([^\]]+)\]|［([^］]+)］|\(([^)]+)\)|<([^>]+)>)/u;
 const edge=/^[\s,;:·_–—-]+|[\s,;:·_–—-]+$/gu;
 while(title){
  title=title.replace(edge,'');
  const tag=title.match(leadingTag);
  if(tag){
   const parts=tag.slice(1).find(Boolean).split(/[+&·/,|]/u).map(part=>part.replace(/\s+/g,''));
   if(parts.every(part=>/^(?:NEW|(?:28)?수능대비)$/iu.test(part)||AREA_TITLE_TAG.test(part))){
    title=title.slice(tag[0].length);
    continue;
   }
  }
  if(/^NEW\b/i.test(title)){title=title.slice(3);continue;}
  break;
 }
 return title||value;
}
function displayTeacher(value){
 return /^강은양(?:\s*[（(]?\s*KEY\s*국어\s*연구소\s*[）)]?)?$/i.test(value.trim())?'강은양':value;
}
function categoryLabel(label){
 return label==='실전개념/스킬'?'실전 개념/스킬':label;
}
const EBS_MATERIAL_TITLE=/\bEBS\b|연계교재|수능\s*(?:특강|완성)|수특|수완|RE\s*:\s*BS/iu;
function integratedSubject(subject){return subject==='so'||subject==='sc';}
function catalogCategory(c){
 if(integratedSubject(c.subject)&&officialLinkedBookRank(c)<2)return 'EBS';
 const order=SUBJECT_CATEGORIES[c.subject];
 const category=categoryLabel(c.category);
 return order.includes(category)?category:c.subject==='en'?'독해':order[0];
}
function catalogCategories(c){
 const labels=[c.category,...(c.categories||[])].map(categoryLabel);
 if(integratedSubject(c.subject)){
  if(officialLinkedBookRank(c)<2)return ['EBS'];
  if(EBS_MATERIAL_TITLE.test(c.name))labels.push('EBS');
 }
 return unique(labels);
}
function displayAreas(c){
 const options=FILTER_AREAS[c.subject];
 if(c.editedAreas||c.id.startsWith('custom-'))return c.areas.filter(area=>options.includes(area));
 const explicit=(c.filterAreas||[]).filter(area=>options.includes(area));
 if(explicit.length)return explicit;
 return c.subject==='ma'?options.filter(area=>!['공통수학','중학수학'].includes(area)):options;
}
function cleanCatalogPrice(price){
 const clean=price.replace(/(?:^|\s+[·/]\s+)(?:메가|대성|이투스)\s*패스\s*(?:포함|적용)(?=$|\s+[·/]\s+)/gu,'');
 return clean===price?price:clean.replace(/^\s*[·/]\s*/u,'').trim()||'개별 가격 미정';
}
function isCourse(c){return c.hasLectures??c.lecture;}
function plannedDate(date,month){
 if(!month)return '';
 const day=date?.length===10?Number(date.slice(8))+'일':'';
 return [month+'월',day].filter(Boolean).join(' ');
}
function releaseLabel(c){
 if(c.status!=='scheduled')return '';
 const date=plannedDate(c.releaseOn,c.releaseMonth);
 return date?date+(c.lecture?' 개강 예정':' 출시 예정'):'미출시';
}
function releaseText(c){
 const main=releaseLabel(c);
 if(!c.bookScheduled)return main;
 const bookDate=plannedDate(c.bookReleaseOn,c.bookReleaseMonth);
 if(c.status==='scheduled'&&bookDate===plannedDate(c.releaseOn,c.releaseMonth))return main;
 return [main,bookDate?'교재 '+bookDate+' 출시 예정':'교재 미출시'].filter(Boolean).join(' · ');
}
function vendorMark(store,announce=true){
 const source=Object.hasOwn(VENDOR_ICONS,store)?VENDOR_ICONS[store]:null;
 return source?`<img class="vendor-icon" src="${source}" alt="${announce?esc(store):''}"${announce?'':' aria-hidden="true"'} title="${esc(store)}" width="18" height="18" referrerpolicy="no-referrer">`:esc(store);
}
function normalizeArea(s){
 return s.normalize('NFKC').toLowerCase().replace(/\s+/g,'').replace(/^확통$/,'확률과통계')
  .replace(/(통합사회|통합과학)ii$/,'$12').replace(/(미적분|통합사회|통합과학)[il]$/,'$11');
}
function variantInfo(c,inferArea=true){
 const areas=unique([...(OFFER_AREAS[c.subject]||[]),c.offerArea]);
 const matchArea=s=>areas.find(a=>normalizeArea(a)===normalizeArea(s));
 const packageNote=c.name.match(/\s*(\[(?:본교재|교재)\s*\+\s*해설지\])$/u);
 let name=packageNote?c.name.slice(0,packageNote.index):c.name;
 let area=c.offerArea||'';
 const tagged=name.replace(/[\[(]([^\])]+)[\])]/g,(whole,tag)=>{
  const match=matchArea(tag);
  if(!match||area&&normalizeArea(area)!==normalizeArea(match))return whole;
  area=match;
  return '';
 });
 if(tagged!==name)name=tagged;
 const separator=/[\s·_:/–—-]/u;
 for(const value of [...areas].sort((a,b)=>b.length-a.length)){
  if(area&&normalizeArea(area)!==normalizeArea(value))continue;
  const suffixAt=name.length-value.length;
  if(suffixAt>0&&name.endsWith(value)&&separator.test(name[suffixAt-1])){
   area=value;name=name.slice(0,suffixAt);break;
  }
  if(!name.startsWith(value+'의 ')&&!(name.startsWith(value)&&separator.test(name[value.length]||'')))continue;
  area=value;
  name=name.slice(value.length).replace(/^의(?=\s)/u,'').replace(/^[\s·_:/–—-]+/u,'');
  break;
 }
 if(inferArea&&!area&&c.areas.length===1)area=matchArea(c.areas[0])||'';
 const title=name.replace(/\s+/g,' ').trim().replace(/[\s·_:/–—-]+$/u,'');
 return {name:title?[title,packageNote?.[1]].filter(Boolean).join(' '):c.name,area};
}
function offersFor(item){
 if(item.status==='archived'||item.catalogExcluded||item.areas.length<2||!item.price.includes(' / '))return [];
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

function compactTitle(value){
 return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
}

function familyKey(c, name){
 const prefix=c.teacher+'의 ';
 const title=c.teacher&&name.startsWith(prefix)?name.slice(prefix.length):name;
 return JSON.stringify([c.subject,c.store,c.teacher,c.academicYear||2028,compactTitle(cleanTitle(title).replace(/\s+수능\s*개념(?=\s)/gu,'').replace(/\s+편$/u,''))]);
}

function officialProduct(c){
 if(!c.sourceUrl)return '';
 const params=new Map([...new URL(c.sourceUrl).searchParams].map(([key,value])=>[key.toLowerCase(),value]));
 if(c.store==='메가스터디')return params.get('chr_cd')||'';
 if(c.store==='이투스')return params.get(c.lecture?'lecture_id':'book_id')||'';
 return '';
}

function offerKey(c){
 const variant=variantInfo(c);
 const areas=unique((variant.area?[variant.area]:c.areas).map(normalizeArea)).sort();
 const integrated={so:['통합사회1','통합사회2'],sc:['통합과학1','통합과학2']}[c.subject];
 const wholeSubject=integrated&&areas.length===2&&integrated.every(area=>areas.includes(area));
 return JSON.stringify([familyKey(c,variant.name),wholeSubject?[]:areas]);
}

function groupBy(items,keyFor){
 const groups=new Map();
 for(const item of items){
  const key=keyFor(item);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(item);
 }
 return [...groups.values()];
}

function joinOffers(records){
 const course=records.find(c=>c.lecture);
 const book=records.find(c=>!c.lecture);
 const primary=course||book;
 const bookPrice=book?.price.trim();
 const addedBook=course&&bookPrice&&!bookPrices(course.price).some(part=>/[₩￦]|\d\s*원/.test(part));
 const lecturePrice=addedBook?course.price.split(/\s+[·/]\s+/u).filter(part=>!bookPrices(part).length&&!/강좌·교재/.test(part)).join(' / '):'';
 const price=addedBook?[lecturePrice,/^(?:교재|워크북)/u.test(bookPrice)?bookPrice:'교재 '+bookPrice].filter(Boolean).join(' / '):primary.price;
 const common={
  ...primary,price,sourceIds:unique(records.flatMap(c=>c.sourceIds||[c.id])),
  categories:unique(records.flatMap(catalogCategories)),
  searchNames:unique(records.flatMap(c=>[c.name,...(c.searchNames||[])])),
  seriesName:records.find(c=>c.seriesName)?.seriesName,
  seriesPart:records.find(c=>c.seriesPart)?.seriesPart,
  componentGroup:records.find(c=>c.componentGroup)?.componentGroup,
  seriesOrder:records.find(c=>c.seriesOrder!==undefined)?.seriesOrder,
  componentLabel:records.find(c=>c.componentLabel)?.componentLabel,
  priceLinks:unique(records.flatMap(c=>c.priceLinks||[])),
  coveredPasses:unique(records.flatMap(c=>c.coveredPasses||[])),
  otUrl:records.find(c=>c.otUrl)?.otUrl,
  selected:records.some(c=>c.selected),months:uniqueMonths(records.flatMap(c=>c.months))
 };
 if(!course||!book)return common;
 const scope=course.areas.length<2?variantInfo(book,false).area:'';
 return {
  ...common,areas:course.areas.length?course.areas:book.areas,
  offerArea:variantInfo(course,false).area||scope,
  bookScheduled:book.status==='scheduled',bookReleaseMonth:book.releaseMonth,bookReleaseOn:book.releaseOn,
 };
}

function uniqueMonths(months){return [...new Set(months)].sort((a,b)=>a-b);}

function mergeAvailableOffers(list){
 const sorted=[...list].sort((a,b)=>Number(Boolean(b.verifiedOn))-Number(Boolean(a.verifiedOn))
  ||Number(Boolean(b.price))-Number(Boolean(a.price))||a.id.localeCompare(b.id));
 for(const lecture of [true,false]){
  const ids=new Set(sorted.filter(c=>c.lecture===lecture).map(officialProduct).filter(Boolean));
  if(ids.size>1)return list;
 }
 return sorted.length>1?[joinOffers(sorted)]:sorted;
}

function mergeOfficialProduct(records){
 const courses=records.filter(c=>c.lecture);
 const books=groupBy(records.filter(c=>!c.lecture),offerKey).flatMap(mergeAvailableOffers);
 if(!courses.length)return books;
 const supplement=book=>book.componentLabel||/워크북|연필통|SYNAPSE|\bstep\s*[23]\b/iu.test(book.name);
 if(!books.length||books.length===1&&!supplement(books[0]))return mergeAvailableOffers([...courses,...books]);
 const course=courses[0];
 const mainBook=books.find(book=>offerKey(book)===offerKey(course));
 const main=mergeAvailableOffers(mainBook?[...courses,mainBook]:courses);
 const seriesName=course.seriesName||variantInfo(course).name;
 return [
  ...main.map(item=>({...item,seriesName,componentLabel:item.componentLabel||'강좌 · 본교재'})),
  ...books.filter(book=>book!==mainBook).map(book=>({
   ...book,seriesName,componentLabel:book.componentLabel||variantInfo(book).name
  }))
 ];
}

function catalogOffers(){
 const unavailable=c=>c.status==='archived'||Boolean(c.catalogExcluded)||/시중\s*서점/.test(c.store);
 const unsplit=new Map(SEED.filter(c=>!splitItemIds.has(c.id)).map(c=>[c.id,c]));
 const aliases=new Map();
 for(const item of unsplit.values()){
  if(!unsplit.has(item.duplicateOf))continue;
  const group=aliases.get(item.duplicateOf)||[];
  group.push(item);
  aliases.set(item.duplicateOf,group);
 }
 const reviewed=[...unsplit.values()].filter(c=>!unsplit.has(c.duplicateOf)).map(c=>{
  const duplicates=aliases.get(c.id);
  if(!duplicates)return c;
  return {...c,sourceIds:[c.id,...duplicates.map(item=>item.id)],
   searchNames:unique([...(c.searchNames||[]),...duplicates.flatMap(item=>[item.name,...(item.searchNames||[])])])};
 });
 const records=[...reviewed,...splitOffers].filter(c=>!unavailable(c));
 const byProduct=groupBy(records,c=>{
  const id=c.componentGroup?'':officialProduct(c);
  return id?JSON.stringify([c.store,c.subject,c.teacher,c.academicYear||2028,id]):c.id;
 }).flatMap(mergeOfficialProduct);
 const separatedCourses=groupBy(byProduct.filter(c=>c.componentGroup&&c.lecture),offerKey);
 const canonicalByOffer=new Map(separatedCourses.filter(group=>group.length===1).map(([course])=>[offerKey(course),course.id]));
 const combined=groupBy(byProduct,c=>{
  if(c.componentGroup)return c.id;
  const key=offerKey(c);
  return c.status==='legacy'&&c.lecture&&!officialProduct(c)?canonicalByOffer.get(key)||key:key;
 }).flatMap(mergeAvailableOffers);
 const byId=new Map(combined.map(c=>[c.id,c]));
 const bundledBooks=new Set();
 const merged=combined.map(c=>{
  const book=byId.get(c.mainBookId);
  if(!c.lecture||!c.componentGroup||!book||book.lecture||book.componentGroup!==c.componentGroup)return c;
  const coursePrice=priceParts(c).filter(part=>!bookPrices(part).length&&!/^(?:주교재|부교재)(?=\s|$)/u.test(part)).join(' / ');
  if(!/^본교재(?:$|·)/u.test(book.componentLabel||''))return {...c,price:coursePrice,courseOnly:true};
  bundledBooks.add(book.id);
  const lecturePrice=coursePrice||'가격 미정';
  const tuition=/^(?:강좌|수강료)(?=\s|$)/u.test(lecturePrice)?lecturePrice:'강좌 '+lecturePrice;
  const bookPrice=book.price.trim()||bookPrices(c.price).join(' / ')||'가격 미정';
  const textbook=bookPrices(bookPrice).length?bookPrice:'교재 '+bookPrice;
  const edition=c.componentLabel?.replace(/^강좌(?: · )?/u,'');
  return {...joinOffers([c,book]),price:tuition+' / '+textbook,sourceIds:c.sourceIds||[c.id],
   bundledBookId:book.id,standaloneCoursePrice:coursePrice,
   componentLabel:['강좌',book.componentLabel,edition].filter(Boolean).join(' · ')};
 });
 const hiddenSeries=new Set(bundledBooks);
 for(const group of groupBy(merged,c=>familyKey(c,variantInfo(c).name))){
  const courses=group.filter(c=>c.verifiedOn&&c.lecture);
  const verifiedAreas=new Set(courses.map(c=>normalizeArea(variantInfo(c).area)));
  const samePrice=(a,b)=>/[\d]/u.test(a)&&a.replace(/[₩￦\s원]/g,'')===b.replace(/[₩￦\s원]/g,'');
  for(const c of group){
   if(c.status!=='legacy'||!c.lecture||c.areas.length<2)continue;
   if(c.areas.every(a=>verifiedAreas.has(normalizeArea(a)))||
    courses.some(official=>!official.areas.length&&samePrice(c.price,official.price)))hiddenSeries.add(c.id);
  }
 }
 return [...merged.map(c=>hiddenSeries.has(c.id)?{...c,hiddenSeries:true}:c),
  ...reviewed.filter(unavailable),...SEED.filter(c=>splitItemIds.has(c.id))];
}
const SERIES_STAGES=[
 ['PREVIEW','프리뷰'],['PRE','프리'],['ZERO','제로'],['START','STARTER','스타트','시작','입문'],
 ['BASIC','베이직','기초','기본'],['CORE','코어'],['ORIGINAL','오리지널'],['ALPHA','알파'],
 ['반등'],['실전','응용'],['심화','ADVANCED','PRO','프로'],['완성','정점'],
 ['프리파이널','PRE-FINAL'],['파이널','FINAL','마무리']
];
const STAGE_ORDER=new Map(SERIES_STAGES.flatMap((names,index)=>names.map(name=>[name,index])));
const NAMED_PART=new RegExp(
 '(?:\\s+|[-·_:–—]|(?=[\\[(]))[\\s\\[(]*('+[...STAGE_ORDER.keys()].join('|')+')(?:\\s*편)?[\\s\\])]*$','iu'
);
const NUMBERED_PART=/(?:\s+|[-·_:–—]|(?=[①-⑳\[(]))[\s\[(]*((?:시즌|시리즈|시기|권|편|STEP|PART|Vol\.?)\s*(?:\d+|[IVX]{1,4})(?:\s+\d+\s*호)?|\d{1,2}\s*(?:호|편|권|단계)|[①-⑳]|[상중하]\s*권|Ⅰ|Ⅱ|Ⅲ|\d{1,2})[\s\])]*$/iu;
const DISPLAY_AREA_ORDER={
 ko:['독서','독서와 작문','비문학','작문','문학','화법과 언어','화법·작문·언어'],
 ma:['대수','미적분Ⅰ','확률과 통계','공통수학1','공통수학2','공통수학','중학수학']
};

function catalogVariant(course){
 const initial=variantInfo(course);
 const suffix=initial.name.match(NUMBERED_PART)||initial.name.match(NAMED_PART);
 const variant=suffix?variantInfo({...course,name:initial.name.slice(0,suffix.index).trim(),offerArea:initial.area}):initial;
 const token=suffix?.[1]||'';
 const inferredPart=/^\d{1,2}$/u.test(token)&&/월간/u.test(variant.name)?Number(token)+'호':token;
 const edition=course.seriesPart||inferredPart;
 const stageOrder=STAGE_ORDER.get(edition.replace(/\s*편$/u,'').toUpperCase());
 const component=course.componentLabel;
 const area=course.subject==='ma'&&normalizeArea(variant.area)==='미적분1'?'미적분Ⅰ':variant.area;
 return {...variant,area,name:course.seriesName||variant.name,edition,order:course.seriesOrder??stageOrder??1000,
  label:[edition,area,component].filter(Boolean).join(' · ')};
}

function areaOrder(subject,area){
 const order=DISPLAY_AREA_ORDER[subject]||OFFER_AREAS[subject]||[];
 if(!area)return -1;
 const linkedBook=['수능특강','수능완성'].indexOf(area);
 if(linkedBook!==-1)return order.length+linkedBook;
 const index=order.findIndex(value=>normalizeArea(value)===normalizeArea(area));
 return index===-1?order.length:index;
}

function catalogGroups(records){
 const offers=records.map(course=>({course,...catalogVariant(course)}));
 const families=groupBy(offers,offer=>{
  const course=offer.course;
  const nameIsAuthor=compactTitle(offer.name)===compactTitle(course.teacher);
  return course.id.startsWith('custom-')||nameIsAuthor&&!course.seriesName
   ?course.id:familyKey(course,offer.name);
 });
 return families.flatMap(family=>{
  if(family.length===1||!family.some(offer=>offer.label||offer.course.seriesName)){
   return family.map(offer=>({key:offer.course.id,name:offer.name,offers:[offer]}));
  }
  family.sort((a,b)=>a.order-b.order
   ||a.edition.normalize('NFKC').localeCompare(b.edition.normalize('NFKC'),'ko',{numeric:true})
   ||areaOrder(a.course.subject,a.area)-areaOrder(b.course.subject,b.area)
   ||Number(b.course.lecture)-Number(a.course.lecture)
   ||Number(b.course.componentLabel==='본교재')-Number(a.course.componentLabel==='본교재')
   ||a.course.name.localeCompare(b.course.name,'ko',{numeric:true}));
  const first=family.find(offer=>offer.course.seriesName)||family[0];
  for(const offer of family){
   if(!offer.label)offer.label=offer.course.lecture?'강좌':'교재';
  }
  return [{key:familyKey(first.course,first.name),name:first.name,offers:family}];
 });
}

function hideCoveredSeriesOverviews(records){
 const visible=records.filter(c=>!c.hiddenSeries&&!c.catalogExcluded&&c.status!=='archived'&&!splitItemIds.has(c.id));
 const families=groupBy(visible,c=>{
  const variant=catalogVariant(c);
  return JSON.stringify([familyKey(c,variant.name),compactTitle(variant.edition)]);
 });
 const hidden=new Set();
 for(const family of families){
  const areas=new Set(family.filter(c=>c.verifiedOn&&c.areas.length===1)
    .map(c=>normalizeArea(c.areas[0])));
  for(const c of family){
   if(c.status!=='scheduled'||!c.lecture||c.componentGroup||c.areas.length<2||officialProduct(c)||/\d/u.test(c.price))continue;
   if(!/커리큘럼|로드맵|편성|예고/u.test(c.sourceNote||''))continue;
   if(c.areas.every(area=>areas.has(normalizeArea(area))))hidden.add(c.id);
  }
 }
 return records.map(c=>hidden.has(c.id)?{...c,hiddenSeries:true}:c);
}

const catalogItems=hideCoveredSeriesOverviews(catalogOffers());
const catalogItemIds=new Map(catalogItems.map(c=>[c.id,c.sourceIds||[c.id]]));
const bundledCourseBooks=new Map(catalogItems.filter(c=>c.bundledBookId).map(c=>[c.id,c.bundledBookId]));
const separateCourseBooks=catalogItems.filter(c=>c.courseOnly).map(c=>[c.id,c.mainBookId]);
const coursesWithSeparateBooks=new Set(separateCourseBooks.map(([id])=>id));

function durationText(seconds){
 const minutes=Math.round(seconds/60),hours=Math.floor(minutes/60);
 if(minutes<1)return seconds+'초';
 return [hours?hours+'시간':'',minutes%60?minutes%60+'분':''].filter(Boolean).join(' ');
}

function lectureRuntime(course){
 if(!isCourse(course))return '';
 const info=course.lectureInfo;
 const count=info?.runtimeKind==='partial'?info.measuredLessons:course.lessonCount;
 const label=count?(info?.runtimeKind==='partial'?'공개 '+count:count)+'강':'';
 if(!info?.durationSeconds)return label;
 const time=(info.runtimeKind==='estimate'?'약 ':'')+durationText(info.durationSeconds);
 return [label|| (info.runtimeKind==='partial'?'공개분':''),time].filter(Boolean).join(' · ');
}

function lectureDetails(course){
 if(!isCourse(course))return '';
 const info=course.lectureInfo;
 const runtime=lectureRuntime(course);
 if(!info?.summary&&!runtime)return '';
 const count=info?.runtimeKind==='partial'?info.measuredLessons:course.lessonCount;
 const average=info?.durationSeconds&&count?durationText(Math.round(info.durationSeconds/count)):'';
 return `<section class="detail-section lecture-info"><h3>강의 특징과 시간</h3>${info?.summary?`<p>${esc(info.summary)}</p>`:''}${runtime?`<p class="lecture-runtime">${esc(runtime)}${average?` · 회당 약 ${esc(average)}`:''}${info?.completed?' · 완강':''}</p>`:''}${info?.sourceUrl&&safeURL(info.sourceUrl)?`<a class="price-source" href="${esc(info.sourceUrl)}" target="_blank" rel="noopener noreferrer">강의 정보 출처 ${icon('external')}</a>`:''}</section>`;
}

function officialLinkedBookRank(course){
 if(course.store!=='EBS'||course.lecture)return 2;
 const name=cleanTitle(course.name);
 if(/^(?:EBS\s+)?수능\s*특강(?:\s|$)/i.test(name))return 0;
 if(/^(?:EBS\s+)?수능\s*완성(?:\s|$)/i.test(name))return 1;
 return 2;
}

function linkedBookRank(course,category){
 const linkedCategory=course.subject==='ma'?'N제':'EBS';
 return category===linkedCategory?officialLinkedBookRank(course):2;
}

function sortRecords(records,byCategory=true,activeCategory=''){
 const subjectIndex=id=>SUBJECTS.findIndex(s=>s.id===id);
 const catIndex=c=>SUBJECT_CATEGORIES[c.subject].indexOf(c.category);
 return [...records].sort((a,b)=>subjectIndex(a.subject)-subjectIndex(b.subject)
  ||(byCategory?catIndex(a)-catIndex(b):0)||linkedBookRank(a,activeCategory)-linkedBookRank(b,activeCategory)
  ||Number(a.teacher==='박광일')-Number(b.teacher==='박광일')
  ||popularity(b)-popularity(a)||a.teacher.localeCompare(b.teacher,'ko')||a.name.localeCompare(b.name,'ko',{numeric:true}));
}
function popularity(c){
 const profile=PROVIDER_ORDER[c.store];
 const rank=profile?.teachers[c.subject]?.indexOf(c.teacher)??-1;
 return rank<0?0:profile.weight/(rank+1)**.75;
}

function offerTitle(c){
 const {name,area}=variantInfo(c,false);
 return area?name+' · '+area:c.name;
}

function selectionBox(c,context='catalog'){
 const label=offerTitle(c);
 return `<label class="select-check"><input type="checkbox" data-select="${esc(c.id)}" ${c.selected?'checked':''} ${context==='catalog'?'data-browse':''} aria-label="${esc(label)} ${context==='rail'?'선택 해제':'선택'}" data-focus-key="select-${context}-${esc(c.id)}">${icon('check')}</label>`;
}
function listingMeta(c,includeArea=true,includeRelease=true){
 const area=includeArea?displayAreas(c).join(' · '):'';
 const release=includeRelease?releaseText(c):'';
 const runtime=includeArea?lectureRuntime(c):'';
 return `<span class="course-meta"><span class="catalog-vendor">${vendorMark(c.store)}</span>${c.teacher?'<span>'+esc(c.teacher)+'</span>':''}${area?'<span>'+esc(area)+'</span>':''}${runtime?'<span class="lecture-runtime">'+esc(runtime)+'</span>':''}${release?'<span class="release-label">'+esc(release)+'</span>':''}</span>`;
}
function catalogRow(c,area=''){
 const title=area||[offerTitle(c),c.bundledBookId&&c.componentLabel].filter(Boolean).join(' · ');
 return `<article class="course-row ${area?'offer-row':''} ${c.selected?'is-selected':''}" data-subject-color="${c.subject}">
  ${selectionBox(c)}
  <button type="button" class="course-detail-trigger" data-action="detail" data-browse data-id="${esc(c.id)}" data-focus-key="detail-${esc(c.id)}" aria-label="${esc(offerTitle(c))} 상세 정보">
   <span class="course-main"><span class="course-title">${esc(title)}</span>
    ${area?[lectureRuntime(c),releaseText(c)].filter(Boolean).map(value=>'<span class="offer-extra">'+esc(value)+'</span>').join(''):listingMeta(c)}</span>
   <span class="course-price">${catalogPrice(c)}</span>
  </button>
 </article>`;
}
function catalogGroup(group){
 if(group.offers.length===1)return catalogRow(group.offers[0].course);
 const first=group.offers[0].course;
 const checked=group.offers.filter(o=>o.course.selected).length;
 return `<details class="catalog-family" data-catalog-family="${esc(group.key)}" data-subject-color="${first.subject}" ${ui.openGroups.has(group.key)?'open':''}>
  <summary><span class="catalog-family-icon">${icon('down')}</span><span class="catalog-family-body"><span class="catalog-family-title">${esc(group.name)}</span>${listingMeta(first,false,false)}</span>
  <span class="catalog-family-count">${checked?checked+'개 선택':group.offers.length+(group.offers.some(o=>o.edition||o.course.componentLabel)?'개 종류':'개 영역')}</span></summary>
  <div class="catalog-offers">${group.offers.map(o=>catalogRow(o.course,o.label)).join('')}</div>
 </details>`;
}
