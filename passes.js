const PASSES=[
 {id:'mega',label:'메가패스',store:'메가스터디'},
 {id:'daesung',label:'대성패스',store:'대성마이맥'},
 {id:'etoos',label:'이투스패스',store:'이투스'},
 {id:'yigam',label:'이감 연간 패스',books:true,source:'https://www.yigam.co.kr/shop/item.php?it_id=1795420344'},
 {id:'sangsang',label:'상상 연간 패스',books:true,source:'https://imaginecne.com/store/'},
 {id:'hansu',label:'한수 연간 패스',books:true,source:'https://www.ihansu.com/'},
 {id:'batang',label:'바탕 연간 패스',books:true,source:'https://www.megastudy.net/event/2020/1218_test/main.asp'},
 ...[
  ['premium','프리미엄'],['signature','시그니처'],['standard','스탠다드']
 ].map(([id,label])=>({id:'haewon-'+id,label:'이해원 교재패스 · '+label,books:true,
  family:'haewon',source:'https://www.sdijbooks.com/event/2028/pass'})),
 ...(CATALOG.bookPasses||[]).map(pass=>({...pass,books:true}))
];

function activePass(course,owned=state.passes){
 if(!isCourse(course))return null;
 const pass=PASSES.find(option=>!option.books&&option.store===course.store.trim()&&owned.includes(option.id));
 if(!pass)return null;
 const exclusion=/(?:패스\s*(?:적용\s*)?(?:제외|미포함|불가)|강좌\s*별도\s*결제)/u;
 return exclusion.test(`${course.name} ${course.price}`)?null:pass;
}

function activeBookPass(course,owned=state.passes){
 if(course.lecture&&course.store!=='시대인재북스')return null;
 return PASSES.find(pass=>{
  if(!pass.books||!owned.includes(pass.id))return false;
  if(course.coveredPasses?.includes(pass.id))return true;
  if(pass.family!=='haewon'||pass.id.endsWith('-plus'))return false;
  if(course.store!=='시대인재북스'||!/이해원|한완수|한완기/.test(course.name+' '+course.teacher))return false;
  if(course.coveredPasses?.includes('haewon')||/이해원 N제.*시즌\s*[12]/.test(course.name))return true;
  if(pass.id!=='haewon-standard'&&/한완수/.test(course.name))return true;
  return pass.id!=='haewon-signature'&&/한완기/.test(course.name)
   &&(/평수능|평가원/.test(course.name)||pass.id==='haewon-premium'&&/교사경|교육청/.test(course.name));
 });
}

function bookPrices(price){
 return price.split(/\s+\/\s+/u).flatMap(group=>{
  const scope=group.match(/^(.+?)\s+강좌(?=\s|·)/u)?.[1]||'';
  return group.split(/\s+·\s+/u).flatMap(part=>{
   if(/강좌·교재/u.test(part))return ['교재 가격 미정'];
   if(!/^(?:교재|전자책|e[ -]?book|워크북)(?:\s|$)/iu.test(part.trim()))return [];
   return [scope?`${scope} ${part.trim()}`:part.trim()];
  });
 });
}

function selectedBookCost(item){
 if(activeBookPass(item))return {min:0,max:0};
 const listed=item.price.trim();
 const parts=isCourse(item)?bookPrices(listed):listed.split(/\s+[·/]\s+/u);
 const known=parts.filter(part=>/판매가|할인가/u.test(part));
 const candidates=known.length?known:parts;
 const amounts=[];
 let unknown=false;
 for(const part of candidates){
  if(/교재\s*(?:없음|제공\s*없음|불필요)|(?:교재\s*)?무료\s*$/u.test(part)){amounts.push({min:0,max:0});continue;}
  const values=[...part.matchAll(/₩\s*([\d,]+)|([\d,]+)\s*원/g)].map(m=>Number((m[1]||m[2]).replaceAll(',','')));
  if(!values.length||/이전|2027\s*기준|과목별\s*각|제작\s*중/u.test(part)){unknown=true;continue;}
  if(values.length>1&&!/[–~∼〜]|원\s*-\s*₩?|[\d,]\s*-\s*₩/u.test(part)){unknown=true;continue;}
  if(values.length>2){unknown=true;continue;}
  amounts.push({min:Math.min(...values),max:Math.max(...values)});
 }
 if(amounts.length>1&&candidates.some(part=>/전자책|e[ -]?book/iu.test(part)))return {unknown:true};
 return amounts.length?{
  min:amounts.reduce((sum,p)=>sum+p.min,0),max:amounts.reduce((sum,p)=>sum+p.max,0),unknown
 }:{unknown:true};
}

function bookCostSummary(items){
 const total={min:0,max:0,priced:0,unknown:0};
 for(const item of items){
  const price=selectedBookCost(item);
  if(price.min!==undefined){total.min+=price.min;total.max+=price.max;total.priced++;}
  if(price.unknown)total.unknown++;
 }
 const won=n=>n.toLocaleString('ko-KR')+'원';
 const value=total.priced?(total.min===total.max?won(total.min):won(total.min)+'–'+won(total.max)):'미정';
 return `<div class="rail-total"><span>교재비 합계</span><strong data-book-total>${value}</strong>${total.unknown?'<small>가격 미정 '+total.unknown+'개</small>':''}</div>`;
}

function purchasePrice(course){
 const pass=activePass(course);
 if(!pass)return null;
 const books=[...new Set(bookPrices(course.price))];
 const bookSummary=books.length===1?books[0]:books.length>1?'교재 가격 상세':'';
 return {pass,books,bookSummary};
}

function catalogPrice(course){
 const book=activeBookPass(course);
 if(book)return '<span class="pass-zero">교재 ₩0</span><span class="pass-book">패스 포함</span>';
 const pricing=purchasePrice(course);
 if(!pricing)return esc(priceBrief(course));
 return `<span class="pass-zero">강좌 ₩0</span>${pricing.bookSummary?`<span class="pass-book">${esc(pricing.bookSummary)}</span>`:''}`;
}

function fullPrices(course){
 const price=course.price.trim()||'가격 미정';
 const original=price.split(/\s+\/\s+/u).map(part=>`<p>${esc(part)}</p>`).join('');
 const book=activeBookPass(course);
 if(book)return `<p class="price-with-pass"><span class="pass-zero">교재 ₩0</span><span class="badge orange">${esc(book.label)} 포함</span></p>
  <details class="original-price"><summary>패스 적용 전 가격</summary>${original}</details>`;
 const pricing=purchasePrice(course);
 if(!pricing)return original;
 return `<p class="price-with-pass"><span class="pass-zero">강좌 ₩0</span><span class="badge orange">${pricing.pass.label} 적용</span></p>
  ${pricing.books.map(book=>`<p>${esc(book)}</p>`).join('')}
  <details class="original-price"><summary>패스 적용 전 가격</summary>${original}</details>`;
}

function passControls(){
 const count=state.passes.length;
 const choices=passes=>passes.map(pass=>`
  <div class="pass-choice"><label><input type="checkbox" data-pass="${esc(pass.id)}" data-focus-key="pass-${esc(pass.id)}" ${state.passes.includes(pass.id)?'checked':''}>
   ${pass.store&&VENDOR_ICONS[pass.store]?`<img class="vendor-icon" src="${VENDOR_ICONS[pass.store]}" width="18" height="18" alt="" referrerpolicy="no-referrer">`:''}<span>${esc(pass.label)}</span></label>
   ${pass.source?`<a class="pass-source" href="${esc(pass.source)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(pass.label)} 구성 보기" title="구성 보기">${icon('external')}</a>`:''}</div>`).join('');
 return `<details class="pass-settings" id="pass-settings" ${ui.passControlsOpen?'open':''}>
  <summary>${icon('ticket')}<span>수강 패스</span><span class="pass-setting-count">${count?`${count}개 적용`:'선택 없음'}</span>${icon('down','pass-chevron')}</summary>
  <div class="pass-settings-fields">
   <div class="pass-choices" role="group" aria-label="보유한 수강 패스">${choices(PASSES.filter(pass=>!pass.books))}</div>
   <details id="other-passes" class="other-passes" ${ui.otherPassesOpen?'open':''}>
    <summary data-focus-key="other-passes">기타${icon('down')}</summary>
    <div class="pass-choices book-pass-choices" role="group" aria-label="보유한 기타 패스">${choices(PASSES.filter(pass=>pass.books&&(pass.status!=='archived'||state.passes.includes(pass.id))))}</div>
   </details>
  </div>
 </details>`;
}

function changePass(id,enabled){
 const selectedPass=PASSES.find(pass=>pass.id===id);
 if(!selectedPass)return;
 const owned=new Set(state.passes);
 if(enabled&&selectedPass.family)for(const pass of PASSES.filter(pass=>pass.family===selectedPass.family))owned.delete(pass.id);
 if(enabled)owned.add(id);
 else owned.delete(id);
 state.passes=PASSES.filter(pass=>owned.has(pass.id)).map(pass=>pass.id);
 ui.passControlsOpen=true;
 persist();
 render();
}
