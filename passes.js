const PASSES=[
 {id:'mega',label:'메가패스',store:'메가스터디',source:'https://www.megastudy.net/tpass/2026/1007_ps35172/main.asp'},
 {id:'daesung',label:'대성패스',store:'대성마이맥',source:'https://m.mimacstudy.com/ex/prod/2026/afp1119/328618_indexfull.ds'},
 {id:'etoos',label:'이투스패스',store:'이투스',source:'https://www8.etoos.com/lecture/promotion/2027/01/2027ets/Default.asp'},
 {id:'yigam',store:'이감',label:'이감 연간 패스',books:true,source:'https://www.yigam.co.kr/shop/item.php?it_id=1795420344'},
 {id:'sangsang',store:'상상',label:'상상 연간 패스',books:true,source:'https://imaginecne.com/store/'},
 {id:'hansu',store:'한수',label:'한수 연간 패스',books:true,source:'https://www.ihansu.com/'},
 {id:'batang',store:'바탕',label:'바탕 연간 패스',books:true,source:'https://www.megastudy.net/event/2020/1218_test/main.asp'},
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

function wholeWon(value){
 if(!/^\d[\d,]*$/u.test(value))return null;
 const amount=Number(value.replaceAll(',',''));
 return Number.isSafeInteger(amount)&&amount>=0?amount:null;
}

function quotedCost(parts){
 const sale=parts.filter(part=>/판매가|할인가/u.test(part));
 const options=sale.length?sale:parts;
 let min=0,max=0,known=0,unknown=false;
 for(const part of options){
  if(/이전|2027\s*기준|과목별\s*각|제작\s*중|가격\s*미정|개별\s*미정/u.test(part)){unknown=true;continue;}
  if(/(?:교재|강좌)\s*(?:없음|제공\s*없음|불필요)|무료\s*$/u.test(part)){known++;continue;}
  const range=part.match(/(?:[₩￦]\s*)?(\d[\d,]*)\s*원?\s*[–~∼〜-]\s*(?:[₩￦]\s*)?(\d[\d,]*)\s*원?(?!\d)/u);
  const values=range?range.slice(1):[...part.matchAll(/[₩￦]\s*([\d,]+)|([\d,]+)\s*원/g)].map(m=>m[1]||m[2]);
  if(!values.length&&wholeWon(part.trim())!==null)values.push(part.trim());
  const amounts=values.map(wholeWon);
  if(!amounts.length||amounts.includes(null)||!range&&amounts.length!==1){unknown=true;continue;}
  min+=Math.min(...amounts);max+=Math.max(...amounts);known++;
 }
 if(known>1&&options.some(part=>/전자책|e[ -]?book/iu.test(part)))return {unknown:true};
 return known?{min,max,unknown}:{unknown:true};
}

function itemCosts(item,applyPasses=true){
 const price=item.price.trim();
 const parts=price?price.split(/\s+[·/]\s+/u):[];
 const lectureParts=parts.filter(part=>/(?:^|\s)(?:강좌|수강료)(?:\s|$)/u.test(part));
 const bookParts=bookPrices(price);
 const course=isCourse(item);
 const free={min:0,max:0};
 const tuition=course?(applyPasses&&activePass(item)?free:quotedCost(
  lectureParts.length?lectureParts:bookParts.length?[]:parts
 )):null;
 const books=(course&&item.courseOnly&&!bookParts.length)||(applyPasses&&activeBookPass(item))
  ?free:quotedCost(course?bookParts:parts);
 return {tuition,books};
}

function costChart(subjectAmounts,passTotal,sum,totalText){
 const slices=SUBJECTS.map(({id,name})=>({name,amount:subjectAmounts[id],color:'var(--subject-'+id+')'}));
 if(passTotal.known||passTotal.unknown)slices.push({name:'수강 패스',amount:passTotal.min,color:'var(--chart-pass)'});
 let start=0;
 const stops=slices.filter(slice=>slice.amount>0).map(({color,amount})=>{
  const end=start+amount;
  const stop=`${color} ${start/sum.min*100}% ${end/sum.min*100}%`;
  start=end;
  return stop;
 });
 const background=stops.length?`conic-gradient(${stops.join(',')})`:'var(--line)';
 const formatter=new Intl.NumberFormat('ko-KR',{style:'percent',maximumFractionDigits:1});
 const legend=slices.map(({name,amount,color})=>{
  const percent=sum.min?formatter.format(amount/sum.min):'–';
  return `<li><span class="cost-chart-dot" style="--slice:${color}"></span><span>${name}</span><span>${percent}</span></li>`;
 }).join('');
 const notes=[sum.max>sum.min?'확인된 최저가 기준':'',sum.unknown?'가격 미정 항목 제외':''].filter(Boolean);
 return `<figure class="rail-cost-section cost-chart">
  <figcaption>과목별 비용 비율</figcaption>
  <div class="cost-donut" aria-hidden="true" style="--slices:${background}"><span>총 비용<strong>${totalText}</strong></span></div>
  <ul class="cost-chart-legend">${legend}</ul>
  ${notes.length?`<p>${notes.join(' · ')}</p>`:''}
 </figure>`;
}

function costSummary(items){
 const tuition={min:0,max:0,known:0,unknown:0};
 const books={min:0,max:0,known:0,unknown:0};
 const subjectAmounts=Object.fromEntries(SUBJECTS.map(subject=>[subject.id,0]));
 let unpriced=0;
 const countedBooks=new Set();
 const standaloneBooks=new Set(items.filter(item=>!isCourse(item)).map(item=>item.id));
 for(const item of items){
  const costs=itemCosts(item);
  const bookId=item.bundledBookId;
  if(bookId&&!item.courseOnly){
   if(standaloneBooks.has(bookId)||countedBooks.has(bookId))costs.books=null;
   countedBooks.add(bookId);
  }
  if(costs.tuition?.unknown||costs.books?.unknown)unpriced++;
  for(const [total,part] of [[tuition,costs.tuition],[books,costs.books]]){
   if(!part)continue;
   if(part.min!==undefined){
    total.min+=part.min;
    total.max+=part.max;
    total.known++;
    subjectAmounts[item.subject]+=part.min;
   }
   if(part.unknown)total.unknown++;
  }
 }
 const selectedPasses=PASSES.filter(pass=>state.passes.includes(pass.id));
 const passTotal={min:0,max:0,known:0,unknown:0};
 for(const pass of selectedPasses){
  const cost=state.passCosts[pass.id];
  if(cost){passTotal.min+=cost.amount;passTotal.max+=cost.amount;passTotal.known++;}
  else passTotal.unknown++;
 }
 const sum={min:tuition.min+books.min+passTotal.min,max:tuition.max+books.max+passTotal.max,
  known:tuition.known+books.known+passTotal.known,unknown:unpriced+passTotal.unknown};
 const won=n=>n.toLocaleString('ko-KR')+'원';
 const price=p=>!p.known&&p.unknown?'가격 미정':p.min===p.max?won(p.min):won(p.min)+'–'+won(p.max);
 const rows=selectedPasses.map(pass=>{
  const cost=state.passCosts[pass.id];
  return `<div><span class="pass-cost-label">${passLabel(pass)}</span><span class="pass-cost-value">${cost?won(cost.amount):'가격 미정'}${passPriceEdit(pass,'cost')}</span></div>`;
 }).join('');
 const stats=`<dl aria-label="예상 비용"><div><dt>강좌비</dt><dd>${price(tuition)}</dd></div><div><dt>교재비</dt><dd>${price(books)}</dd></div><div><dt>패스 비용</dt><dd>${price(passTotal)}</dd></div><div class="cost-estimate"><dt>예상 합계</dt><dd>${price(sum)}</dd></div></dl>`;
 const unknown=sum.unknown?`<p>가격 미정 ${sum.unknown}개</p>`:'';
 return `<section class="rail-cost-section"><h2>선택한 패스</h2>${rows?`<div class="pass-cost-breakdown">${rows}</div>`:'<p>선택한 패스 없음</p>'}</section>
  <section class="rail-cost-section cost-summary"><h2>전체 비용</h2>${stats}${unknown}</section>
  ${costChart(subjectAmounts,passTotal,sum,price(sum))}`;
}

// Format UI text only; leave input values and cost calculations untouched.
function formatPriceText(value){
 return value.trim().replace(/[₩￦]\s*(\d[\d,]*)|(\d[\d,]*)\s*원/gu,(_,prefix,suffix)=>{
  const amount=wholeWon(prefix||suffix);
  return amount===null?(prefix||suffix)+'원':amount.toLocaleString('ko-KR')+'원';
 }).replace(/(?:개별\s*)?(?:가격\s*)?미정/gu,'가격 미정')||'가격 미정';
}

function purchasePrice(course){
 const pass=activePass(course);
 if(!pass)return null;
 const books=[...new Set(bookPrices(course.price).map(formatPriceText))];
 const bookSummary=books.length===1?books[0]:books.length>1?'교재 가격 상세':'';
 return {pass,books,bookSummary};
}

function priceParts(course){
 const price=course.price.trim()||'가격 미정';
 return price.split(/\s+\/\s+|\s+·\s+(?=(?:강좌|수강료|주교재|부교재|교재|전자책|e[ -]?book|워크북)(?=\s|[:₩￦]|$))/iu).map(formatPriceText);
}

function catalogPrice(course){
 const book=activeBookPass(course);
 if(book)return '<span class="pass-zero">교재 0원</span>';
 const pricing=purchasePrice(course);
 if(!pricing)return priceParts(course).map(part=>`<span>${esc(part)}</span>`).join('');
 return `<span class="pass-zero">강좌 0원</span>${pricing.bookSummary?`<span class="pass-book">${esc(pricing.bookSummary)}</span>`:''}`;
}

function fullPrices(course){
 const book=activeBookPass(course);
 if(book)return `<p class="price-with-pass"><span class="pass-zero">교재 0원</span></p>`;
 const pricing=purchasePrice(course);
 if(pricing)return `<p class="price-with-pass"><span class="pass-zero">강좌 0원</span></p>
  ${pricing.books.map(book=>`<p>${esc(book)}</p>`).join('')}`;
 return priceParts(course).map(part=>`<p>${esc(part)}</p>`).join('');
}

function defaultPassPrice(quote){
 return quote?.options?.length?Math.min(...quote.options.map(option=>option.amount)):null;
}

function passPriceEdit(pass,scope){
 const label=esc(pass.label)+' 가격 수정';
 return `<button type="button" class="icon-btn pass-price-edit" data-action="pass-price" data-id="${esc(pass.id)}" data-focus-key="price-${scope}-${esc(pass.id)}" aria-label="${label}" title="${label}">${icon('edit')}</button>`;
}

function passLabel(pass){
 const logo=Object.hasOwn(VENDOR_ICONS,pass.store)?vendorMark(pass.store,false):'';
 return `${logo}<span>${esc(pass.label)}</span>`;
}

function passControls(){
 const count=state.passes.length;
 const choices=passes=>passes.map(pass=>{
  const owned=state.passes.includes(pass.id);
  const source=pass.books&&pass.source?`<a class="pass-source" href="${esc(pass.source)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(pass.label)} 구성 보기">${icon('external')}</a>`:'';
  return `<div class="pass-choice"><label><input type="checkbox" data-pass="${esc(pass.id)}" data-focus-key="pass-${esc(pass.id)}" ${owned?'checked':''}>
   ${passLabel(pass)}</label>
   ${owned?passPriceEdit(pass,'control'):source}</div>`;
 }).join('');
 return `<details class="pass-settings" id="pass-settings" ${ui.passControlsOpen?'open':''}>
  <summary>${icon('ticket')}<span>수강 패스</span><span class="pass-setting-count">${count?`${count}개 적용`:'선택 없음'}</span>${icon('down','pass-chevron')}</summary>
  <div class="pass-settings-fields">
   <div class="pass-choices pass-primary" role="group" aria-label="보유한 수강 패스">${choices(PASSES.filter(pass=>!pass.books))}
    <button class="btn other-pass-toggle" type="button" data-action="other-passes" data-focus-key="other-passes" aria-expanded="${ui.otherPassesOpen}" aria-controls="other-pass-choices">기타${icon('down')}</button>
   </div>
   <div id="other-pass-choices" class="pass-choices book-pass-choices" ${ui.otherPassesOpen?'':'hidden'} role="group" aria-label="보유한 기타 패스">${choices(PASSES.filter(pass=>pass.books&&(pass.status!=='archived'||state.passes.includes(pass.id))))}</div>
  </div>
 </details>`;
}

async function openPassPrice(id){
 const pass=PASSES.find(option=>option.id===id);
 if(!pass)return;
 const dialog=document.getElementById('pass-price-dialog');
 dialog.dataset.passId=id;
 const heading=`<header class="dialog-head"><h2 id="pass-price-title">${esc(pass.label)} 가격</h2><button type="button" class="icon-btn" data-action="close-dialog" data-dialog="pass-price-dialog" aria-label="가격 창 닫기">${icon('close')}</button></header>`;
 dialog.innerHTML=`<div class="dialog-layout">${heading}<div class="dialog-body"><p role="status">가격 정보를 확인하는 중입니다.</p></div></div>`;
 showDialog('pass-price-dialog');
 const published=await fetchCatalog('./data/catalog.json');
 if(!dialog.open||dialog.dataset.passId!==id)return;
 const data=published||CATALOG;
 const quote=data.passPrices?.[id];
 const recorded=state.passCosts[id];
 const suggested=defaultPassPrice(quote)??'';
 const link=quote?.source||pass.source;
 dialog.innerHTML=`<form class="dialog-layout" id="pass-price-form" data-pass-id="${esc(id)}">${heading}<div class="dialog-body">
  ${link&&safeURL(link)?`<a class="price-source" href="${esc(link)}" target="_blank" rel="noopener noreferrer">판매처에서 오늘 가격 보기 ${icon('external')}</a>`:''}
  ${quote?`<p class="pass-price-status">공식 가격 확인일 ${esc(quote.checkedOn)}</p>`:''}
  <div class="pass-price-fields">
   ${quote?.options?.length?`<label class="form-field">공식 가격 참고<select data-pass-quote><option value="">가격 선택</option>${quote.options.map(option=>`<option value="${option.amount}">${esc(option.label)} · ${option.amount.toLocaleString('ko-KR')}원</option>`).join('')}</select></label>`:''}
   <label class="form-field">선택 시점 가격 (원)<input type="number" name="amount" min="0" max="100000000" step="1" inputmode="numeric" placeholder="가격 미정" value="${recorded?.amount??suggested}"></label>
  </div>
 </div><footer class="dialog-foot"><button class="btn" type="button" data-action="close-dialog" data-dialog="pass-price-dialog">취소</button><button class="btn primary" type="submit">${state.passes.includes(id)?'가격 저장':'패스 적용'}</button></footer></form>`;
 dialog.querySelector('input[name="amount"]').focus({preventScroll:true});
}

function savePassPrice(form){
 if(!form.reportValidity())return;
 const value=form.elements.amount.value;
 const amount=value===''?null:wholeWon(value);
 if(value!==''&&amount===null)return;
 closeDialog('pass-price-dialog');
 applyPass(form.dataset.passId,amount);
}

function applyPass(id,amount){
 const chosen=PASSES.find(pass=>pass.id===id);
 if(!chosen)return;
 const owned=new Set(state.passes);
 if(chosen.family)for(const pass of PASSES.filter(pass=>pass.family===chosen.family&&pass.id!==id)){
  owned.delete(pass.id);delete state.passCosts[pass.id];
 }
 if(amount===null)delete state.passCosts[id];
 else state.passCosts[id]={amount,savedAt:new Date().toISOString()};
 owned.add(id);
 state.passes=PASSES.filter(pass=>owned.has(pass.id)).map(pass=>pass.id);
 persist();render();
}

function changePass(input){
 const id=input.dataset.pass;
 ui.passControlsOpen=true;
 if(input.checked){applyPass(id,defaultPassPrice(CATALOG.passPrices?.[id]));return;}
 state.passes=state.passes.filter(pass=>pass!==id);
 delete state.passCosts[id];
 persist();render();
}
