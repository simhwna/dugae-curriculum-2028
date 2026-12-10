const IMAGE_WIDTH=1200;
const IMAGE_MARGIN=52;
const IMAGE_PAGE_LIMIT=4300;
const IMAGE_FONT='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
const IMAGE_INK='#292724';
const IMAGE_MUTED='#655f58';
const IMAGE_LINE='#e7e4e0';

function imageText(ctx,text,x,y,{size=20,color=IMAGE_INK,weight=400}={}){
 ctx.font=`${weight} ${size}px ${IMAGE_FONT}`;
 ctx.fillStyle=color;
 ctx.fillText(text,x,y);
}
function wrappedLines(ctx,text,width,size,weight=400){
 ctx.font=`${weight} ${size}px ${IMAGE_FONT}`;
 const lines=[];
 let line='';
 for(const char of String(text).trim()){
  if(line&&ctx.measureText(line+char).width>width){
   lines.push(line.trimEnd());
   line='';
  }
  if(char!==' '||line)line+=char;
 }
 if(line)lines.push(line);
 return lines.length?lines:[''];
}
function planImagePages(records,measure){
 const pages=[];
 const fullWidth=IMAGE_WIDTH-IMAGE_MARGIN*2;
 let blocks=[],y=166,section='';
 function nextPage(){
  if(blocks.length)pages.push({blocks,height:y+64});
  blocks=[];
  y=166;
 }
 function add(height,draw){
  if(y+height>IMAGE_PAGE_LIMIT){
   nextPage();
   if(section){
    const label=section;
    blocks.push({y,draw:(ctx,top)=>imageText(ctx,label,IMAGE_MARGIN,top+29,{size:27,weight:700})});
    y+=49;
    if(label==='연간 로드맵'){blocks.push({y,draw:roadmapHeader});y+=48;}
   }
  }
  blocks.push({y,draw});
  y+=height;
 }
 function heading(label){
  if(y+114>IMAGE_PAGE_LIMIT)nextPage();
  section=label;
  add(58,(ctx,top)=>{
   ctx.fillStyle='#fcebdd';
   ctx.fillRect(IMAGE_MARGIN,top+5,fullWidth,39);
   imageText(ctx,label,IMAGE_MARGIN+13,top+32,{size:23,weight:700});
  });
 }
 function rule(ctx,top){
  ctx.fillStyle=IMAGE_LINE;
  ctx.fillRect(IMAGE_MARGIN,top,fullWidth,1);
 }
 const firstCol=415;
 const columnWidth=(fullWidth-firstCol)/MONTHS.length;
 function roadmapHeader(ctx,top){
  imageText(ctx,'강좌·교재',IMAGE_MARGIN+12,top+31,{size:18,weight:700});
  MONTHS.forEach((m,index)=>{
   const x=IMAGE_MARGIN+firstCol+index*columnWidth;
   imageText(ctx,monthLabel(m),x+9,top+31,{size:17,weight:700});
  });
  rule(ctx,top+47);
 }
 function courseLine(c,includeMonths){
  const lines=wrappedLines(measure,offerTitle(c),includeMonths?630:930,19,600);
  const period=includeMonths?wrappedLines(measure,monthsText(c.months),393,18):[];
  const height=16+Math.max(lines.length,period.length)*25;
  add(height,(ctx,top)=>{
   const color=SUBJECT_COLORS[c.subject]||IMAGE_MUTED;
   ctx.fillStyle=color;
   ctx.beginPath();ctx.arc(IMAGE_MARGIN+7,top+20,4,0,2*Math.PI);ctx.fill();
   lines.forEach((line,i)=>imageText(ctx,line,IMAGE_MARGIN+20,top+25+i*25,{size:19,weight:600}));
   period.forEach((line,i)=>imageText(ctx,line,IMAGE_MARGIN+674,top+25+i*25,{size:18,color:IMAGE_MUTED}));
   rule(ctx,top+height-1);
  });
 }

 heading(`선택한 교재 · ${records.length}개`);
 if(records.length)records.forEach(c=>courseLine(c,true));
 else add(44,(ctx,top)=>imageText(ctx,'선택한 교재가 없습니다.',IMAGE_MARGIN+10,top+27,{color:IMAGE_MUTED}));

 heading('연간 로드맵');
 add(39,(ctx,top)=>imageText(ctx,'색이 표시된 칸은 학습할 월입니다. 12월은 2026년, 1월부터 11월까지는 2027년입니다.',IMAGE_MARGIN,top+24,{size:17,color:IMAGE_MUTED}));
 add(48,roadmapHeader);
 records.forEach(c=>{
  const lines=wrappedLines(measure,offerTitle(c),firstCol-30,18,600);
  const height=Math.max(40,17+lines.length*24);
  add(height,(ctx,top)=>{
   lines.forEach((line,i)=>imageText(ctx,line,IMAGE_MARGIN+12,top+24+i*24,{size:18,weight:600}));
   MONTHS.forEach((m,index)=>{
    const x=IMAGE_MARGIN+firstCol+index*columnWidth;
    ctx.fillStyle=IMAGE_LINE;ctx.fillRect(x,top,1,height);
    if(c.months.includes(m)){
     ctx.fillStyle=SUBJECT_COLORS[c.subject]||IMAGE_MUTED;
     ctx.beginPath();ctx.arc(x+columnWidth/2,top+height/2,7,0,Math.PI*2);ctx.fill();
    }
   });
   rule(ctx,top+height-1);
  });
 });
 if(!records.length)add(40,(ctx,top)=>imageText(ctx,'선택한 교재가 없습니다.',IMAGE_MARGIN+12,top+28,{color:IMAGE_MUTED}));

 heading('월별 계획');
 MONTHS.forEach(month=>{
  const scheduled=records.filter(c=>c.months.includes(month));
  if(y+100>IMAGE_PAGE_LIMIT){
   section='';
   nextPage();
   heading('월별 계획');
  }
  add(48,(ctx,top)=>imageText(ctx,`${monthLabel(month,true)} · ${scheduled.length}개`,IMAGE_MARGIN,top+33,{size:22,weight:700}));
  if(scheduled.length)scheduled.forEach(c=>courseLine(c,false));
  else add(34,(ctx,top)=>imageText(ctx,'배정된 교재가 없습니다.',IMAGE_MARGIN,top+22,{size:17,color:IMAGE_MUTED}));
 });
 nextPage();
 return pages;
}
function canvasBlob(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG 오류')),'image/png'));
}

function zipImages(files){
 const parts=[],directory=[];
 const encoder=new TextEncoder();
 let offset=0,centralSize=0;
 const table=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
  return n>>>0;
 });
 const block=size=>new DataView(new ArrayBuffer(size));
 for(const {name,bytes} of files){
  const filename=encoder.encode(name);
  let crc=0xffffffff;
  for(const byte of bytes)crc=(crc>>>8)^table[(crc^byte)&255];
  crc=(crc^0xffffffff)>>>0;
  const local=block(30),central=block(46);
  local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint16(12,33,true);
  local.setUint32(14,crc,true);local.setUint32(18,bytes.length,true);local.setUint32(22,bytes.length,true);
  local.setUint16(26,filename.length,true);
  central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);central.setUint16(6,20,true);central.setUint16(14,33,true);
  central.setUint32(16,crc,true);central.setUint32(20,bytes.length,true);central.setUint32(24,bytes.length,true);
  central.setUint16(28,filename.length,true);central.setUint32(42,offset,true);
  parts.push(local.buffer,filename,bytes);
  directory.push(central.buffer,filename);
  offset+=30+filename.length+bytes.length;
  centralSize+=46+filename.length;
 }
 const end=block(22);
 end.setUint32(0,0x06054b50,true);
 end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);
 end.setUint32(12,centralSize,true);end.setUint32(16,offset,true);
 return new Blob([...parts,...directory,end.buffer],{type:'application/zip'});
}

let savingImage=false;
async function savePlanImage(button){
 if(savingImage)return;
 savingImage=true;
 button.disabled=true;
 toast('계획 이미지를 만드는 중입니다.');
 try{
  await document.fonts?.ready;
  const canvas=document.createElement('canvas');
  const records=selected().sort((a,b)=>SUBJECTS.findIndex(s=>s.id===a.subject)-SUBJECTS.findIndex(s=>s.id===b.subject)||a.name.localeCompare(b.name,'ko'));
  const pages=planImagePages(records,canvas.getContext('2d'));
  const files=[];
  for(const [index,page] of pages.entries()){
   canvas.width=IMAGE_WIDTH;canvas.height=page.height;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
   imageText(ctx,'두 개  Dugae',IMAGE_MARGIN,53,{size:27,weight:700});
   imageText(ctx,'2028 수능 커리큘럼 플래너',IMAGE_MARGIN,105,{size:41,weight:700});
   imageText(ctx,PERIOD_LABEL,IMAGE_MARGIN,139,{size:20,color:IMAGE_MUTED});
   for(const item of page.blocks)item.draw(ctx,item.y);
   imageText(ctx,`@du_gae                                       ${index+1} / ${pages.length}`,IMAGE_MARGIN,page.height-24,{size:17,color:IMAGE_MUTED});
   const png=await canvasBlob(canvas);
   if(pages.length===1){download('dugae-2028-plan.png',png);return;}
   files.push({name:`dugae-2028-plan-${String(index+1).padStart(2,'0')}.png`,bytes:new Uint8Array(await png.arrayBuffer())});
  }
  download('dugae-2028-plan.zip',zipImages(files));
 }catch{
  toast('계획 이미지를 만들지 못했습니다. 브라우저에서 다시 시도해 주세요.');
 }finally{button.disabled=false;savingImage=false;}
}
