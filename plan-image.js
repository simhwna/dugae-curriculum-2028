const IMAGE_MARGIN=48;
const IMAGE_GAP=28;
const IMAGE_TABLE_TOP=180;
const IMAGE_HEADER_HEIGHT=52;
const IMAGE_LINE_HEIGHT=24;
const IMAGE_FONT='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
const IMAGE_INK='#292724';
const IMAGE_MUTED='#655f58';
const IMAGE_LINE='#d8d2cb';

function imageText(ctx,text,x,y,{size=18,color=IMAGE_INK,weight=400,align='left'}={}){
 ctx.font=`${weight} ${size}px ${IMAGE_FONT}`;
 ctx.textAlign=align;
 ctx.fillStyle=color;
 ctx.fillText(text,x,y);
}
function imageDot(ctx,x,y,radius,color){
 ctx.fillStyle=color;
 ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
}
function wrappedLines(ctx,text,width,size,weight=400){
 ctx.font=`${weight} ${size}px ${IMAGE_FONT}`;
 const lines=[];
 let line='';
 for(const word of String(text).trim().split(/\s+/u)){
  const next=line?line+' '+word:word;
  if(ctx.measureText(next).width<=width){line=next;continue;}
  if(line){lines.push(line);line='';}
  for(const char of word){
   if(line&&ctx.measureText(line+char).width>width){lines.push(line);line='';}
   line+=char;
  }
 }
 if(line)lines.push(line);
 return lines;
}
function planImageLayout(records,measure){
 const first=MONTHS.findIndex(month=>records.some(c=>c.months.includes(month)));
 const months=first<0?[]:MONTHS.slice(first);
 const roadmap=months.length>0;
 const tableWidth=roadmap?Math.max(584,390+months.length*61):1104;
 const firstCol=roadmap?Math.max(390,tableWidth-months.length*110):518;
 const rows=records.map(course=>{
  const title=wrappedLines(measure,offerTitle(course),firstCol-(roadmap?28:50),18,600);
  const details=roadmap?[]:wrappedLines(measure,[subjectName(course.subject),course.category,course.teacher,course.store,isCourse(course)?'강의 있음':'강의 없음'].filter(Boolean).join(' · '),tableWidth-firstCol-28,17);
  return {course,title,details,height:22+Math.max(1,title.length,details.length)*IMAGE_LINE_HEIGHT};
 });
 if(!rows.length)rows.push({course:null,title:['선택한 교재가 없습니다.'],details:[],height:48});
 const rowsHeight=rows.reduce((height,row)=>height+row.height,0);
 // Very long plans use adjacent table panels with repeated column headings, still in one PNG.
 const panelCount=rowsHeight>4600?Math.max(2,Math.round(Math.sqrt(rowsHeight/(tableWidth+IMAGE_GAP)))):1;
 const panels=[];
 let start=0,used=0,panelHeight=0;
 for(const [index,row] of rows.entries()){
  used+=row.height;panelHeight+=row.height;
  if(index===rows.length-1||(panels.length<panelCount-1&&used>=(panels.length+1)*rowsHeight/panelCount)){
   panels.push({rows:rows.slice(start,index+1),height:panelHeight});
   start=index+1;panelHeight=0;
  }
 }
 return {months,roadmap,tableWidth,firstCol,panels,
  heading:roadmap?'연간 로드맵':`선택한 교재 · ${records.length}개`,
  width:2*IMAGE_MARGIN+panels.length*tableWidth+(panels.length-1)*IMAGE_GAP,
  height:IMAGE_TABLE_TOP+IMAGE_HEADER_HEIGHT+Math.max(...panels.map(p=>p.height))+56};
}
function drawPlanImage(ctx,plan){
 const {width,height,tableWidth,firstCol,months,roadmap}=plan;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
 ctx.textBaseline='middle';
 imageText(ctx,'두 개  Dugae',IMAGE_MARGIN,47,{size:24,weight:700});
 imageText(ctx,'2028 수능 커리큘럼 플래너',IMAGE_MARGIN,93,{size:39,weight:700});
 ctx.fillStyle='#fcebdd';ctx.fillRect(IMAGE_MARGIN,128,width-2*IMAGE_MARGIN,40);
 imageText(ctx,plan.heading,IMAGE_MARGIN+14,149,{size:23,weight:700});
 const monthEdges=months.map((_,i)=>firstCol+Math.round(i*(tableWidth-firstCol)/months.length));
 monthEdges.push(tableWidth);
 for(const [panelIndex,panel] of plan.panels.entries()){
  const left=IMAGE_MARGIN+panelIndex*(tableWidth+IMAGE_GAP),top=IMAGE_TABLE_TOP;
  const bottom=top+IMAGE_HEADER_HEIGHT+panel.height;
  let y=top+IMAGE_HEADER_HEIGHT;
  ctx.fillStyle='#f8f7f5';ctx.fillRect(left,top,tableWidth,IMAGE_HEADER_HEIGHT);
  ctx.fillStyle=IMAGE_LINE;
  for(const x of [0,...(roadmap?monthEdges:[firstCol,tableWidth])])ctx.fillRect(left+Math.min(x,tableWidth-1),top,1,bottom-top);
  ctx.fillRect(left,top,tableWidth,1);
  ctx.fillRect(left,y-1,tableWidth,1);
  imageText(ctx,'강좌·교재',left+14,top+28,{weight:700});
  if(roadmap){
   months.forEach((month,i)=>{
    const x=left+(monthEdges[i]+monthEdges[i+1])/2;
    if(i===0||month===1)imageText(ctx,month===0?'2026':'2027',x,top+14,{size:14,color:IMAGE_MUTED,align:'center'});
    imageText(ctx,monthLabel(month),x,top+35,{size:17,weight:700,align:'center'});
   });
  }else imageText(ctx,'상세 정보',left+firstCol+14,top+28,{weight:700});
  for(const {course,title,details,height:rowHeight} of panel.rows){
   const middle=y+rowHeight/2;
   const draw=(lines,x,size,weight,color)=>{
    lines.forEach((line,i)=>imageText(ctx,line,x,middle+(i-(lines.length-1)/2)*IMAGE_LINE_HEIGHT,{size,weight,color}));
   };
   const color=SUBJECT_COLORS[course?.subject]||IMAGE_MUTED;
   draw(title,left+(roadmap||!course?14:36),18,course?600:400,course?IMAGE_INK:IMAGE_MUTED);
   if(roadmap){
    months.forEach((month,i)=>{
     if(course.months.includes(month))imageDot(ctx,left+(monthEdges[i]+monthEdges[i+1])/2,middle,10,color);
    });
   }else if(course){
    imageDot(ctx,left+16,middle,8,color);
    draw(details,left+firstCol+14,17,400,IMAGE_MUTED);
   }
   y+=rowHeight;
   ctx.fillStyle=IMAGE_LINE;ctx.fillRect(left,y-1,tableWidth,1);
  }
 }
 imageText(ctx,'@du_gae',IMAGE_MARGIN,height-26,{size:16,color:IMAGE_MUTED});
}
function canvasBlob(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?.size?resolve(blob):reject(Error('PNG 오류')),'image/png'));
}
async function planImagePng(canvas,plan){
 // Cap raster memory and retry at a smaller size for browser canvas limits.
 let lastSize='';
 for(const limit of [8192,4096,3072]){
  const scale=Math.min(1,limit/plan.width,limit/plan.height,Math.sqrt(16_000_000/(plan.width*plan.height)));
  const width=Math.floor(plan.width*scale),height=Math.floor(plan.height*scale);
  const size=`${width}x${height}`;
  if(size===lastSize)continue;
  lastSize=size;
  try{
   canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d');
   ctx.scale(scale,scale);
   drawPlanImage(ctx,plan);
   return await canvasBlob(canvas);
  }catch{
   canvas.width=1;canvas.height=1;
  }
 }
 throw Error('PNG를 만들 수 없습니다.');
}

let savingImage=false;
async function savePlanImage(button){
 if(savingImage)return;
 savingImage=true;
 button.disabled=true;
 toast('계획 이미지를 만드는 중입니다.');
 const canvas=document.createElement('canvas');
 try{
  await document.fonts?.ready;
  const records=selected().sort((a,b)=>SUBJECTS.findIndex(s=>s.id===a.subject)-SUBJECTS.findIndex(s=>s.id===b.subject)||a.name.localeCompare(b.name,'ko'));
  const plan=planImageLayout(records,canvas.getContext('2d'));
  const png=await planImagePng(canvas,plan);
  download('dugae-2028-plan.png',png);
 }catch{
  toast('계획 이미지를 만들지 못했습니다. 브라우저에서 다시 시도해 주세요.');
 }finally{canvas.width=1;canvas.height=1;button.disabled=false;savingImage=false;}
}
