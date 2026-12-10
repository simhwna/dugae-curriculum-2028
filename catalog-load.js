const CATALOG_CACHE='dugae.catalog.snapshot.v1';
const LIVE_CATALOG='https://raw.githubusercontent.com/simhwna/dugae-curriculum-2028/main/data/catalog.json';

function validCatalog(value){
 return value?.schema===1&&typeof value.generatedAt==='string'&&Array.isArray(value.items)&&value.items.length>0;
}

async function fetchCatalog(url){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),4200);
 try{
  const response=await fetch(url,{cache:'no-cache',signal:controller.signal});
  if(!response.ok)return null;
  const value=await response.json();
  return validCatalog(value)?value:null;
 }catch{return null;}
 finally{clearTimeout(timeout);}
}

async function loadCatalog(){
 let cached=null;
 try{cached=JSON.parse(localStorage.getItem(CATALOG_CACHE));}catch{}
 const published=await fetchCatalog('./data/catalog.json');
 const fresh=published||(validCatalog(cached)?null:await fetchCatalog(LIVE_CATALOG));
 const available=[cached,fresh].filter(validCatalog);
 const newest=available.sort((a,b)=>b.generatedAt.localeCompare(a.generatedAt))[0];
 if(newest){try{localStorage.setItem(CATALOG_CACHE,JSON.stringify(newest));}catch{}}
 return newest||null;
}
