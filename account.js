const FIREBASE_CONFIG={
 apiKey:'AIzaSyBcy0tlAkLCTUI6Q4NrNKuwnOMg54Wjijk',
 authDomain:'dugae-curriculum-2028.firebaseapp.com',
 projectId:'dugae-curriculum-2028',
 appId:'1:942504497403:web:7b11e83d101573c99aa05e'
};
const ACCOUNT_FLAG='dugae.account.connected';
let firebaseConnection,accountSession,accountTimer;
let accountStatus='',accountBusy=false,authGeneration=0;

function getCloud(){
 if(!firebaseConnection){
  const origin='https://www.gstatic.com/firebasejs/13.4.0';
  firebaseConnection=Promise.all([
   import(origin+'/firebase-app.js'),import(origin+'/firebase-auth.js'),import(origin+'/firebase-firestore.js')
  ]).then(([app,auth,firestore])=>{
   const firebase=app.initializeApp(FIREBASE_CONFIG);
   return {auth,firestore,db:firestore.getFirestore(firebase),session:auth.getAuth(firebase)};
  }).catch(error=>{firebaseConnection=null;throw error;});
 }
 return firebaseConnection;
}

function accountCacheKey(uid){return `${STORE_KEY}.account.${uid}`;}
function readAccountCache(uid){
 try{
  const raw=localStorage.getItem(accountCacheKey(uid));
  if(!raw)return null;
  const cached=JSON.parse(raw);
  if(!Number.isSafeInteger(cached.revision)||cached.revision<0||typeof cached.dirty!=='boolean')return null;
  return {...cached,state:validateState(cached.state)};
 }catch{return null;}
}
function writeAccountCache(session){
 try{
  localStorage.setItem(accountCacheKey(session.uid),JSON.stringify({
   state,revision:session.revision,dirty:session.dirty
  }));
  session.cached=true;
 }catch{session.cached=false;}
}
function setAccountStatus(message){
 accountStatus=message;
 updateSaveBadge();
 const status=document.getElementById('account-status');
 if(status){
  status.textContent=message;
  status.dataset.saved=String(message==='계정에 저장됨');
  status.hidden=!message;
 }
}
function decodeCloudPlan(snapshot){
 if(!snapshot.exists())return {revision:0,state:null};
 const remote=snapshot.data();
 if(remote.edition!==EDITION||!Number.isSafeInteger(remote.revision)||remote.revision<1){
  throw Error('계정의 계획 형식을 확인할 수 없습니다.');
 }
 return {revision:remote.revision,state:validateState(JSON.parse(remote.plan))};
}

async function connectPlan(cloud,user){
 const generation=++authGeneration;
 const reference=cloud.firestore.doc(cloud.db,'plans',user.uid);
 const cached=readAccountCache(user.uid);
 let remote,offline=false;
 try{remote=decodeCloudPlan(await cloud.firestore.getDocFromServer(reference));}
 catch(error){
  if(error.code!=='unavailable'||!cached)throw error;
  offline=true;
  remote={revision:cached.revision,state:null};
 }
 if(generation!==authGeneration||cloud.session.currentUser?.uid!==user.uid)return;
 accountSession?.unsubscribe?.();
 const local=cached&&(cached.dirty||offline)?cached.state:null;
 const session={
  uid:user.uid,label:user.displayName||user.email||'Google 계정',email:user.email||'',cloud,reference,
  revision:local?cached.revision:remote.revision,dirty:local?cached.dirty:!remote.state,
  conflict:!offline&&cached?.dirty&&cached.revision!==remote.revision?remote:null,
  offline,retryDelay:1200
 };
 accountSession=session;
 state=local||remote.state||validateState(state);
 writeAccountCache(session);
 detailId=null;
 if(document.getElementById('detail-dialog').open)closeDialog('detail-dialog');
 render();
 if(session.conflict)setAccountStatus('저장할 계획을 선택하세요');
 else if(offline)setAccountStatus('오프라인 · 이 기기의 계획');
 else if(session.dirty)queueAccountSave();
 else setAccountStatus('계정에 저장됨');
 watchAccountPlan(session);
}

function receiveAccountPlan(session,remote){
 if(accountSession!==session||remote.revision<=session.revision)return;
 if(session.write){
  if(!session.observed||session.observed.revision<remote.revision)session.observed=remote;
  return;
 }
 if(session.dirty){
  session.conflict=remote;
  setAccountStatus('다른 기기에서 수정됨 · 계정에서 선택');
  if(accountPanelOpen())showAccountDialog();
  return;
 }
 session.revision=remote.revision;
 state=remote.state||blankState();
 writeAccountCache(session);
 if(document.getElementById('detail-dialog').open)closeDialog('detail-dialog');
 detailId=null;
 setAccountStatus('계정에 저장됨');
 render();
}

function watchAccountPlan(session){
 session.unsubscribe?.();
 session.unsubscribe=session.cloud.firestore.onSnapshot(session.reference,{includeMetadataChanges:true},snapshot=>{
  if(accountSession!==session||snapshot.metadata.fromCache||snapshot.metadata.hasPendingWrites)return;
  session.offline=false;
  try{
   receiveAccountPlan(session,decodeCloudPlan(snapshot));
   if(session.dirty&&!session.write&&!session.conflict)flushAccount();
  }catch{setAccountStatus('계정 계획을 읽을 수 없습니다');}
 },()=>{
  session.unsubscribe=null;
  if(accountSession===session)setAccountStatus('연결 대기 중');
 });
}

function queueAccountSave(){
 const session=accountSession;
 if(!session)return;
 session.dirty=true;
 writeAccountCache(session);
 if(session.conflict){setAccountStatus('저장할 계획을 선택하세요');return;}
 setAccountStatus(session.cached?'동기화 대기 중':'기기 저장 실패 · 동기화 대기 중');
 clearTimeout(accountTimer);
 accountTimer=setTimeout(()=>flushAccount(),600);
}

async function flushAccount(){
 const session=accountSession;
 if(!session||session.conflict||!session.dirty)return;
 if(session.write)return session.write;
 const {firestore,db}=session.cloud;
 const plan=JSON.stringify(state);
 if(new TextEncoder().encode(plan).length>950000){
  setAccountStatus(session.cached?'계정 저장 용량 초과 · 기기에 보관됨':'저장 용량 초과');
  return;
 }
 session.write=(async()=>{
  setAccountStatus('계정에 저장 중');
  try{
   const result=await firestore.runTransaction(db,async transaction=>{
    const remote=decodeCloudPlan(await transaction.get(session.reference));
    if(remote.revision!==session.revision)return {conflict:remote};
    const revision=remote.revision+1;
    transaction.set(session.reference,{edition:EDITION,revision,plan,updatedAt:firestore.serverTimestamp()});
    return {revision};
   });
   if(accountSession!==session)return;
   if(result.conflict){
    session.conflict=result.conflict;
    setAccountStatus('다른 기기에서 수정됨 · 계정에서 선택');
    if(accountPanelOpen())showAccountDialog();
    return;
   }
   session.revision=result.revision;
   session.retryDelay=1200;
   session.offline=false;
   session.dirty=JSON.stringify(state)!==plan;
   writeAccountCache(session);
   setAccountStatus(session.dirty?'동기화 대기 중':'계정에 저장됨');
   if(session.dirty)accountTimer=setTimeout(()=>flushAccount(),600);
  }catch(error){
   if(accountSession===session){
    setAccountStatus(session.cached?'동기화 대기 중 · 기기에 보관됨':'동기화 대기 중');
    if(!['permission-denied','invalid-argument','unauthenticated'].includes(error.code)){
     clearTimeout(accountTimer);
     accountTimer=setTimeout(()=>flushAccount(),session.retryDelay);
     session.retryDelay=Math.min(60000,session.retryDelay*2);
    }
   }
  }finally{
   session.write=null;
   if(session.observed){
    const remote=session.observed;
    session.observed=null;
    receiveAccountPlan(session,remote);
   }
  }
 })();
 return session.write;
}

function resolveAccountConflict(keepLocal){
 const session=accountSession,remote=session?.conflict;
 if(!remote)return;
 session.revision=remote.revision;
 session.conflict=null;
 if(keepLocal)queueAccountSave();
 else {
  state=remote.state||blankState();
  session.dirty=false;
  writeAccountCache(session);
  setAccountStatus('계정 계획을 불러왔습니다');
  render();
 }
 showAccountDialog();
}

function accountPanelOpen(){
 const panel=document.getElementById('account-dialog');
 return panel.open||(typeof panel.showPopover==='function'&&panel.matches(':popover-open'));
}

function hideAccountPanel(){
 const panel=document.getElementById('account-dialog');
 if(panel.open)closeDialog('account-dialog');
 else if(accountPanelOpen())panel.hidePopover();
}

function toggleAccountPanel(){
 if(accountPanelOpen())hideAccountPanel();
 else showAccountDialog();
}

function showAccountDialog(){
 const session=accountSession;
 const conflict=session?.conflict;
 const panel=document.getElementById('account-dialog');
 const displayName=session?.label.trim()||'Google 계정';
 const email=session?.email&&session.email!==displayName?session.email:'';
 const initial=[...displayName][0].toLocaleUpperCase('ko');
 const status=`<p class="account-panel-status" id="account-status" role="status" data-saved="${accountStatus==='계정에 저장됨'}" ${accountStatus?'':'hidden'}>${esc(accountStatus)}</p>`;
 const close=`<button class="icon-btn account-panel-close" data-action="account-close" aria-label="계정 창 닫기">${icon('close')}</button>`;
 if(session){
  panel.innerHTML=`<div class="account-profile"><span class="account-avatar" aria-hidden="true">${esc(initial)}</span>
   <div><h2 id="account-dialog-title">${esc(displayName)}</h2>${email?`<p>${esc(email)}</p>`:''}</div>${close}</div>
   <div class="account-panel-meta">${status}</div>
   ${conflict?`<div class="account-conflict"><p>다른 기기에서 계획을 수정했습니다. 사용할 계획을 선택하세요.</p>
   <button class="btn" data-action="account-use-cloud">계정 계획 사용</button><button class="btn primary" data-action="account-keep-local">이 기기 계획 저장</button></div>`:''}
   <div class="account-menu-actions">
   <button data-action="google-sign-out">${icon('logout')}로그아웃</button></div>`;
 }else{
  panel.innerHTML=`<div class="account-guest"><div class="account-guest-header"><h2 id="account-dialog-title">계획을 계정에 저장</h2>${close}</div>
   <p>Google 계정으로 로그인하면 다른 기기에서 계획을 이어서 쓸 수 있습니다. 비로그인 계획은 다시 접속하면 초기화됩니다.</p>${status}
   <button class="btn primary account-google" data-action="google-sign-in">Google로 로그인</button>
   <a class="privacy-link" href="./privacy.html" target="_blank" rel="noopener noreferrer" aria-label="개인정보 안내 (새 탭)">개인정보 안내</a></div>`;
 }
 if(!accountPanelOpen()){
  const anchor=document.getElementById('account-button');
  if(typeof panel.showPopover==='function'){
   panel.popover='auto';
   panel.showPopover({source:anchor});
  }else showDialog('account-dialog');
  anchor.setAttribute('aria-expanded','true');
  panel.querySelector(session?'[data-action="account-close"]':'[data-action="google-sign-in"]')?.focus();
 }
 if(!session)getCloud().catch(()=>{});
}

document.getElementById('account-dialog').addEventListener('toggle',()=>{
 document.getElementById('account-button').setAttribute('aria-expanded',String(accountPanelOpen()));
});
document.getElementById('account-dialog').addEventListener('close',()=>{
 document.getElementById('account-button').setAttribute('aria-expanded','false');
});

async function startGoogleSignIn(){
 if(accountBusy)return;
 accountBusy=true;
 setAccountStatus('Google 로그인 창을 여는 중');
 try{
  const cloud=await getCloud();
  const provider=new cloud.auth.GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  const result=cloud.session.currentUser?{user:cloud.session.currentUser}:await cloud.auth.signInWithPopup(cloud.session,provider);
  try{localStorage.setItem(ACCOUNT_FLAG,'1');}catch{}
  setAccountStatus('계정 계획을 불러오는 중');
  await connectPlan(cloud,result.user);
  if(accountSession?.conflict)showAccountDialog();
  else hideAccountPanel();
 }catch(error){
  const reason=error.code==='auth/popup-blocked'?'팝업을 허용하거나 일반 브라우저에서 이 주소를 열어 주세요.':
   error.code==='auth/popup-closed-by-user'?'Google 로그인 창을 닫았습니다.':'계정 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.';
  setAccountStatus(reason);
 }finally{accountBusy=false;}
}

async function restoreAccount(){
 try{
  if(localStorage.getItem(ACCOUNT_FLAG)!=='1')return;
  const cloud=await getCloud();
  await cloud.session.authStateReady();
  if(cloud.session.currentUser)await connectPlan(cloud,cloud.session.currentUser);
 }catch{accountStatus='계정 계획을 불러오려면 로그인 버튼을 눌러 주세요.';}
}

async function signOutPlan(){
 const session=accountSession;
 if(!session||accountBusy)return;
 accountBusy=true;
 clearTimeout(accountTimer);
 try{
  if(session.write)await session.write;
  if(session.dirty&&!session.cached){
   await flushAccount();
   if(session.dirty){setAccountStatus('기기에 저장되지 않은 변경이 있습니다. 동기화 후 로그아웃해 주세요.');return;}
  }
  await session.cloud.auth.signOut(session.cloud.session);
  session.unsubscribe?.();
  clearTimeout(accountTimer);
  ++authGeneration;
  accountSession=null;
  state=blankState();
  accountStatus='';
  try{localStorage.removeItem(ACCOUNT_FLAG);}catch{}
  hideAccountPanel();
  render();
 }catch{setAccountStatus('로그아웃하지 못했습니다. 다시 시도해 주세요.');}
 finally{accountBusy=false;}
}
function resumeAccountSync(){
 const session=accountSession;
 if(!session)return;
 if(!session.unsubscribe)watchAccountPlan(session);
 if(session.dirty&&!session.conflict)flushAccount();
}
window.addEventListener('online',resumeAccountSync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeAccountSync();});
