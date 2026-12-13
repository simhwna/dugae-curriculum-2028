from pathlib import Path


def edit(name, *changes):
    path = Path(name)
    data = path.read_bytes()
    for before, after in changes:
        before, after = before.encode(), after.encode()
        assert data.count(before) == 1, (name, before[:100], data.count(before))
        data = data.replace(before, after, 1)
    path.write_bytes(data)


privacy = ('href="./privacy.html">개인정보 안내', 'href="./privacy.html" target="_blank" rel="noopener noreferrer" aria-label="개인정보 안내 (새 탭)">개인정보 안내')
edit('index.template.html', privacy)
edit('account.js', privacy)
edit('passes.js',
    ('function purchasePrice(course){', r'''// Format UI text only; leave input values and cost calculations untouched.
function formatPriceText(value){
 return value.trim().replace(/[₩￦]\s*(\d[\d,]*)|(\d[\d,]*)\s*원/gu,(_,prefix,suffix)=>{
  const amount=wholeWon(prefix||suffix);
  return amount===null?(prefix||suffix)+'원':amount.toLocaleString('ko-KR')+'원';
 }).replace(/(?:개별\s*)?(?:가격\s*)?미정/gu,'가격 미정')||'가격 미정';
}

function purchasePrice(course){'''),
    ('new Set(bookPrices(course.price))', 'new Set(bookPrices(course.price).map(formatPriceText))'),
    ('(?=\\s|[:₩￦]|$))/iu);', '(?=\\s|[:₩￦]|$))/iu).map(formatPriceText);'),
    ('''if(book)return '<span class="pass-zero">교재 ₩0</span>';''', '''if(book)return '<span class="pass-zero">교재 0원</span>';'''),
    ('''return `<span class="pass-zero">강좌 ₩0</span>''', '''return `<span class="pass-zero">강좌 0원</span>'''),
    ('''if(book)return `<p class="price-with-pass"><span class="pass-zero">교재 ₩0</span></p>`;''', '''if(book)return `<p class="price-with-pass"><span class="pass-zero">교재 0원</span></p>`;'''),
    ('''if(pricing)return `<p class="price-with-pass"><span class="pass-zero">강좌 ₩0</span></p>''', '''if(pricing)return `<p class="price-with-pass"><span class="pass-zero">강좌 0원</span></p>'''),
    ("p.unknown?'미정'", "p.unknown?'가격 미정'"),
    ('미정 가격 제외','가격 미정 항목 제외'),
    ('선택 시점 가격 원<input', '선택 시점 가격 (원)<input'))

edit('app.js',
    ('function range(months){', '''function planMonthsBadge(months){
 if(!months.length)return '월 미지정';
 const ordered=[...months].sort((a,b)=>a-b);
 const short=m=>m===0?'26.12':`27.${String(m).padStart(2,'0')}`;
 if(ordered.length===1)return short(ordered[0]);
 if(ordered.every((m,i)=>i===0||m===ordered[i-1]+1))return `${short(ordered[0])}–${short(ordered.at(-1))}`;
 return `${ordered.length}개월 배정`;
}
function range(months){'''),
    ("  `:emptyBlock('일치하는 교재가 없습니다','다른 분류나 검색어를 사용해 보세요.','')}</div>`;", '''  `:emptyBlock('일치하는 강좌·교재가 없습니다','다른 분류를 선택하거나 필요한 항목을 직접 추가해 보세요.',`<div class="empty-actions">
   ${ui.query||[ui.teacher,ui.store,ui.lecture,ui.area].some(value=>value!=='all')?'<button type="button" class="btn" data-action="search-reset-all">검색어·필터 초기화</button>':''}
   <button type="button" class="btn primary" data-action="add" data-focus-key="empty-add">${icon('plus')}강좌·교재 직접 추가</button>
  </div>`)}</div>`;'''),
    ('''data-id="${esc(c.id)}">${icon('calendar')}${esc(monthsText(c.months))}</button></div><button class="icon-btn" data-action="remove"''', '''data-id="${esc(c.id)}" title="${esc(monthsText(c.months))}" aria-label="${esc(offerTitle(c)+' 학습 월: '+monthsText(c.months))}"><span>${esc(planMonthsBadge(c.months))}</span></button></div><button class="icon-btn" data-action="remove"'''),
    ('''rel="noopener noreferrer">${icon('message')}오류 제보·피드백''','''rel="noopener noreferrer" aria-label="오류 제보·피드백 (새 탭)">${icon('message')}오류 제보·피드백'''),
    ('''change(id,{months});render();if(detailId===id&&document.getElementById('detail-dialog').open)updateDetail();}''', '''change(id,{months});render();if(detailId===id&&document.getElementById('detail-dialog').open)updateDetail(true);}'''),
    ('''<p class="period-preview" id="period-preview">${esc(monthsText(c.months))}</p>''', '''<p class="detail-subnote">월을 누르면 현재 계획에 바로 반영됩니다.</p><p class="period-preview" id="period-preview" role="status" aria-atomic="true">${esc(monthsText(c.months))}</p>'''),
    ('''id="detail-selection-button"></button>`}</footer>''', '''id="detail-selection-button"></button>`}${ui.route!=='catalog'&&c.selected?'<button type="button" class="btn" data-action="close-dialog" data-dialog="detail-dialog">완료</button>':''}</footer>'''),
    ('''function updateDetail(){const c=get(detailId,detailBrowse);''', '''function updateDetail(monthsChanged=false){const c=get(detailId,detailBrowse);'''),
    ('''if(period)period.textContent=monthsText(c.months);''', '''if(period)period.textContent=(monthsChanged?'반영됨 · ':'')+monthsText(c.months);'''),
    ('''formEditId=id||null;if(id&&document.getElementById('detail-dialog').open)closeDialog('detail-dialog');''','''formEditId=id||null;'''),
    ('''강좌비 <span class="muted">원</span>''','''강좌비 <span class="muted">(원)</span>'''),
    ('''교재비 <span class="muted">원</span>''','''교재비 <span class="muted">(원)</span>'''),
    ('''placeholder="미정" value="${tuition}"''','''placeholder="가격 미정" value="${tuition}"'''),
    ('''placeholder="미정" value="${book}"''','''placeholder="가격 미정" value="${book}"'''),
    ('''esc(previousPrice)''','''esc(formatPriceText(previousPrice))'''),
    (''' closeDialog('form-dialog');render();openDetail(newId);toast(id?''',''' const returningToDetail=Boolean(id&&detailId===id&&document.getElementById('detail-dialog').open);
 closeDialog('form-dialog');render();openDetail(newId,returningToDetail&&detailBrowse);
 if(returningToDetail)document.querySelector('#detail-dialog [data-action="edit"]')?.focus({preventScroll:true});
 toast(id?'''),
    (" else if(a==='search-clear'){", """ else if(a==='search-reset-all'){
  Object.assign(ui,{query:'',teacher:'all',store:'all',lecture:'all',area:'all',limit:CATALOG_PAGE_SIZE});
  render();document.getElementById('catalog-search')?.focus({preventScroll:true});
 }
 else if(a==='search-clear'){"""))

edit('dugae.css',
    ('''.btn.primary { color:#29221c; background:#f5c6a2; border-color:#e8b890; }
.btn.primary:not(:disabled):hover { background:#f2ba90; }''','''.btn.primary { color:#fff; background:#963c1c; border-color:#963c1c; }
.btn.primary:not(:disabled):hover { background:#7e3116; border-color:#7e3116; }'''),
    ('''.btn.primary svg { color:var(--icon); }''','''.btn.primary svg { color:currentColor; }
.empty-actions { display:flex; flex-wrap:wrap; justify-content:center; gap:8px; }
#detail-dialog .dialog-foot { flex-wrap:wrap; }'''),
    ('''.plan-card .month-pill { margin:0; min-height:32px; font-size:13px; line-height:1.3; }''','''.plan-card .month-pill { margin:0; min-height:32px; font-size:13px; line-height:1.3; white-space:nowrap; font-variant-numeric:tabular-nums; }'''),
    ('''minmax(0,1fr) minmax(65px,92px) 34px''','''minmax(0,1fr) auto 34px'''),
    ('''min-height:30px; max-width:100%; font-size:12px; overflow-wrap:anywhere;''','''min-height:30px; font-size:12px;'''))

root=Path('.')
app=(root/'app.js').read_bytes()
for tag, name in (('CATALOG','catalog-load.js'),('CATALOG_VIEW','catalog-view.js'),('PASSES','passes.js'),('ACCOUNT','account.js'),('IMAGE','plan-image.js')):
    marker=f'/* DUGAE_{tag} */'.encode()
    assert app.count(marker)==1
    app=app.replace(marker,(root/name).read_bytes())
html=(root/'index.template.html').read_bytes().replace(b'__DUGAE_STYLE__',(root/'dugae.css').read_bytes())
assert html.count(b'__APP_CODE__')==1
(root/'index.html').write_bytes(html.replace(b'__APP_CODE__',app))
