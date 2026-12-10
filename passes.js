const PASSES=[
 {id:'mega',label:'메가패스',store:'메가스터디',logo:'https://img.megastudy.net/main/common/img_switchBreand01.png'},
 {id:'daesung',label:'대성패스',store:'대성마이맥',logo:'https://cdnimg.mimacstudy.com/FRONT/common/ds_Logo.svg'},
 {id:'etoos',label:'이투스패스',store:'이투스',logo:'https://about.etoos.com/images/etoos-logo.svg'}
];

function activePass(course,owned=state.passes){
 if(!course.lecture)return null;
 const pass=PASSES.find(option=>option.store===course.store.trim()&&owned.includes(option.id));
 if(!pass)return null;
 const exclusion=/(?:패스\s*(?:적용\s*)?(?:제외|미포함|불가)|강좌\s*별도\s*결제)/u;
 return exclusion.test(`${course.name} ${course.price}`)?null:pass;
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

function purchasePrice(course){
 const pass=activePass(course);
 if(!pass)return null;
 const books=[...new Set(bookPrices(course.price))];
 const bookSummary=books.length===1?books[0]:books.length>1?'교재 가격 상세':'';
 return {pass,books,bookSummary};
}

function catalogPrice(course){
 const pricing=purchasePrice(course);
 if(!pricing)return esc(priceBrief(course));
 return `<span class="pass-zero">강좌 ₩0</span>${pricing.bookSummary?`<span class="pass-book">${esc(pricing.bookSummary)}</span>`:''}`;
}

function fullPrices(course){
 const price=course.price.trim()||'가격 미정';
 const original=price.split(/\s+\/\s+/u).map(part=>`<p>${esc(part)}</p>`).join('');
 const pricing=purchasePrice(course);
 if(!pricing)return original;
 return `<p class="price-with-pass"><span class="pass-zero">강좌 ₩0</span><span class="badge orange">${pricing.pass.label} 적용</span></p>
  ${pricing.books.length?pricing.books.map(book=>`<p>${esc(book)}</p>`).join(''):'<p class="muted small">교재 가격은 판매처에서 확인하세요.</p>'}
  <details class="original-price"><summary>패스 적용 전 가격</summary>${original}</details>`;
}

function passControls(){
 const count=state.passes.length;
 return `<details class="pass-settings" id="pass-settings" ${ui.passControlsOpen?'open':''}>
  <summary>${icon('ticket')}<span>수강 패스</span><span class="pass-setting-count">${count?`${count}개 적용`:'선택 없음'}</span>${icon('down','pass-chevron')}</summary>
  <div class="pass-settings-fields">
   <div class="pass-choices" role="group" aria-label="보유한 수강 패스">${PASSES.map(pass=>`<label><input type="checkbox" data-pass="${pass.id}" data-focus-key="pass-${pass.id}" ${state.passes.includes(pass.id)?'checked':''}><img class="pass-brand" src="${pass.logo}" width="64" height="18" alt="" referrerpolicy="no-referrer"><span>${pass.label}</span></label>`).join('')}</div>
   <p>패스가 적용되는 강좌의 추가 수강료를 0원으로 표시합니다. 교재비는 그대로 표시됩니다.</p>
  </div>
 </details>`;
}

function changePass(id,enabled){
 if(!PASSES.some(pass=>pass.id===id))return;
 const owned=new Set(state.passes);
 if(enabled)owned.add(id);
 else owned.delete(id);
 state.passes=PASSES.filter(pass=>owned.has(pass.id)).map(pass=>pass.id);
 ui.passControlsOpen=true;
 persist();
 render();
}
