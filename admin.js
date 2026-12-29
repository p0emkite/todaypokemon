import {initializeApp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {getDatabase,ref,get,onValue,push,update,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const app=initializeApp({apiKey:"AIzaSyBBkAj4g64FqMSVYUPwYtsJQ6eK6Ug5WHo",authDomain:"todaypokemon.firebaseapp.com",databaseURL:"https://todaypokemon-default-rtdb.firebaseio.com",projectId:"todaypokemon",appId:"1:447343025582:web:98f11b41f5b6cd4fc73c3f"});
const auth=getAuth(app),db=getDatabase(app);
const $=s=>document.getElementById(s);
const names={super:"슈퍼볼",hyper:"하이퍼볼",master:"마스터볼",retry:"달콤한꿀",incense:"신비한 향로",charm:"빛나는 부적"};
const kinds={reward:"보상",message:"메시지",notice:"공지"};
const fmt=n=>Number(n||0).toLocaleString("ko-KR");
const date=n=>n?new Intl.DateTimeFormat("ko-KR",{dateStyle:"short",timeStyle:"short",timeZone:"Asia/Seoul"}).format(new Date(n)):"—";
const kstDay=n=>Math.floor((n+9*3600000)/86400000);
const el=(tag,txt,cls)=>{const x=document.createElement(tag);if(txt!=null)x.textContent=txt;if(cls)x.className=cls;return x};
let me=null,roleOff=null,users=[],history=[],selected=new Set(),sending=false,pending=null,version=0,loadVersion=0,online=false;
const setStatus=(msg,error=false)=>{$("status").textContent=msg;$("status").classList.toggle("error",error)};
function deny(msg){
  ++loadVersion;me=null;users=[];history=[];selected.clear();pending=null;
  $("dashboard").hidden=true;$("gate").hidden=false;$("gate").replaceChildren(el("h1","접근 제한"),el("p",msg));
  if($("confirmDialog").open)$("confirmDialog").close();
  if($("detailDialog").open)$("detailDialog").close();
}
async function read(path){return (await get(ref(db,path))).val()||{}}
function aggregatePlayers(sources){
  const seen=new Set(),shiny=new Set();let caught=0,attempts=0;
  for(const src of Object.values(sources||{}))for(const [key,n] of Object.entries(src||{})){
    if(!/^[ns]\d{1,3}$/.test(key)||!Number.isSafeInteger(n)||n<1)continue;
    if(key==="n0"){attempts+=n;continue}
    const id=Number(key.slice(1));if(id<1||id>251)continue;
    seen.add(id);if(key[0]==="s")shiny.add(id);caught+=n;attempts+=n;
  }
  return {owned:seen.size,shiny:shiny.size,caught,attempts};
}
async function load(){
  if(!me)return;
  const uid=me.uid,request=++loadVersion;
  $("refresh").disabled=true;setStatus("데이터 불러오는 중…");
  try{
    const [handles,stats,directory,research,players,log]=await Promise.all(["handles","trainerStats","userDirectory","research","players","adminLog"].map(read));
    if(!me||me.uid!==uid||request!==loadVersion)return;
    const ids=new Set([...Object.keys(handles),...Object.keys(stats),...Object.keys(directory),...Object.keys(research),...Object.keys(players)]);
    users=[...ids].map(id=>({uid:id,name:handles[id]||"닉네임 미등록",email:directory[id]?.email||"",lastSeen:directory[id]?.lastSeen||0,stats:{...aggregatePlayers(players[id]),...stats[id]},research:research[id]||{}})).sort((a,b)=>b.lastSeen-a.lastSeen||a.name.localeCompare(b.name,"ko"));
    selected=new Set([...selected].filter(id=>ids.has(id)));
    history=Object.entries(log).map(([id,v])=>({id,...v})).sort((a,b)=>b.createdAt-a.createdAt);
    $("userCount").textContent=fmt(users.length);
    $("activeCount").textContent=fmt(users.filter(u=>u.lastSeen&&kstDay(u.lastSeen)===kstDay(Date.now())).length);
    $("totalCaught").textContent=fmt(users.reduce((n,u)=>n+(u.stats.owned||0),0));
    $("sentCount").textContent=fmt(history.length);
    renderUsers();renderHistory();setStatus("");
  }catch(e){if(request===loadVersion){users=[];history=[];selected.clear();renderUsers();renderHistory();setStatus("목록 조회 실패. 관리자 권한과 DB 규칙을 확인하세요.",true)}}
  finally{if(request===loadVersion)$("refresh").disabled=false}
}
function showDetail(u){
  const body=$("detailBody");body.replaceChildren(el("h3",u.name),el("p",u.email||"이메일 미등록"),el("p","UID: "+u.uid),el("p","최근 게임 접속: "+date(u.lastSeen)),el("p","가입: "+date(u.stats.joinedAt)));
  const grid=el("div",null,"detail-grid");
  for(const [label,value] of [["도감",fmt(u.stats.owned)+" / 251"],["이로치",fmt(u.stats.shiny)+" / 251"],["포획",fmt(u.stats.caught)],["총 뽑기",fmt(u.stats.attempts)],["RP",fmt(u.research.points)],...Object.entries(names).map(([k,n])=>[n,fmt(u.research.stock?.[k])])]){
    const box=el("div",label);box.append(el("strong",value));grid.append(box)
  }
  body.append(grid);$("detailDialog").showModal();
}
function renderUsers(){
  const list=$("users");list.replaceChildren();
  const q=$("search").value.trim().toLowerCase();
  for(const u of users.filter(u=>(u.name+" "+u.email+" "+u.uid).toLowerCase().includes(q))){
    const row=el("div",null,"user"),check=el("input");check.type="checkbox";check.checked=selected.has(u.uid);check.setAttribute("aria-label",u.name+" "+u.uid+" 선택");
    check.onchange=()=>{if(check.checked)selected.add(u.uid);else selected.delete(u.uid);renderSelection()};
    const info=el("div",null,"user-info");info.append(el("strong",u.name),el("small",u.email||u.uid),el("small","최근 접속 "+date(u.lastSeen)));
    const stat=el("div",null,"user-stat");stat.append(el("b",fmt(u.stats.owned)+"/251"),el("span",fmt(u.research.points)+" RP"));
    const more=el("button","상세","secondary small");more.type="button";more.onclick=()=>showDetail(u);
    row.append(check,info,stat,more);list.append(row);
  }
  if(!list.children.length)list.append(el("p","표시할 유저가 없습니다."));
  renderSelection();
}
function renderSelection(){
  $("selectionInfo").textContent=fmt(selected.size)+"명 선택 / "+fmt(users.length)+"명";
  $("selectAll").textContent=users.length&&selected.size===users.length?"선택 해제":"전체 선택";refreshPreview();
}
function renderHistory(){
  const list=$("history");list.replaceChildren();
  for(const x of history.slice(0,50)){
    const row=el("div",null,"history-row");row.append(el("strong",x.title),el("small",kinds[x.kind]||"우편"),el("small",fmt(x.count)+"명"),el("small",date(x.createdAt)));list.append(row);
  }
  if(!history.length)list.append(el("p","아직 발송 기록이 없습니다."));
}
for(const [k,n] of Object.entries(names)){
  const label=el("label",null,"item"),img=el("img");img.src="assets/items/"+k+".webp";img.alt="";
  const input=el("input");input.id="item-"+k;input.type="number";input.min=0;input.max=10000;input.step=1;input.value=0;input.setAttribute("aria-label",n+" 수량");label.append(img,el("span",n),input);$("itemInputs").append(label)
}
function targets(){return $("scope").value==="all"?users.map(u=>u.uid):users.filter(u=>selected.has(u.uid)).map(u=>u.uid)}
function integer(id,max){const v=$(id).value.trim(),n=v===""?0:Number(v);if(!Number.isSafeInteger(n)||n<0||n>max)throw Error("수량 및 RP는 허용 범위의 정수만 입력할 수 있습니다.");return n}
function payload(){
  const kind=$("kind").value,title=$("subject").value.trim(),message=$("message").value.trim(),points=kind==="reward"?integer("points",1000000):0,items={};
  if(kind==="reward")for(const k of Object.keys(names)){const n=integer("item-"+k,10000);if(n)items[k]=n}
  return {kind,title,message,points,items};
}
function summary(p){return [p.points?fmt(p.points)+" RP":"",...Object.entries(p.items).map(([k,n])=>names[k]+" × "+fmt(n))].filter(Boolean).join(" · ")||"첨부 보상 없음"}
function refreshPreview(){
  $("rewards").hidden=$("kind").value!=="reward";$("message").required=$("kind").value!=="reward";
  try{$("preview").textContent=fmt(targets().length)+"명에게 전달 · "+summary(payload())}catch(e){$("preview").textContent=e.message}
  $("send").disabled=sending||!me||!online||!targets().length;
}
$("refresh").onclick=load;$("search").oninput=renderUsers;$("detailClose").onclick=()=>$("detailDialog").close();
$("selectAll").onclick=()=>{selected=selected.size===users.length?new Set():new Set(users.map(u=>u.uid));renderUsers()};
$("compose").oninput=refreshPreview;$("compose").onchange=refreshPreview;
$("compose").onsubmit=e=>{
  e.preventDefault();if(sending||!me||!online)return;
  try{
    const p=payload(),ids=targets();
    if(!ids.length||!p.title||p.title.length>100||p.message.length>1000)throw Error("수신자와 제목을 확인하세요.");
    if(p.kind==="reward"&&!p.points&&!Object.keys(p.items).length)throw Error("보상으로 지급할 RP 또는 아이템을 입력하세요.");
    if(p.kind!=="reward"&&!p.message)throw Error("메시지 내용을 입력하세요.");
    pending={p,ids,uid:me.uid,id:push(ref(db,"adminLog")).key};
    $("confirmText").textContent="제목: "+p.title+"\n"+(p.message?"내용: "+p.message+"\n":"")+"수신자: "+ids.length+"명";
    $("confirmDetails").textContent=summary(p)+"\n수신자의 우편함에서 확인할 수 있습니다.";
    $("confirmDialog").showModal()
  }catch(err){setStatus(err.message,true)}
};
$("cancel").onclick=()=>{$("confirmDialog").close();pending=null};
$("confirm").onclick=async()=>{
  if(sending||!pending||!me||me.uid!==pending.uid||!online)return;
  const batch=pending;pending=null;sending=true;$("confirmDialog").close();refreshPreview();setStatus("발송 중…");
  const {p,ids,id,uid}=batch;
  try{
    // One immutable ID, one atomic fan-out and audit entry; use server time.
    const data={kind:p.kind,title:p.title,message:p.message,points:p.points,createdAt:serverTimestamp(),sender:uid};
    if(Object.keys(p.items).length)data.items=p.items;
    const updates={};for(const to of ids)updates["rewardMail/"+to+"/"+id]=data;
    updates["adminLog/"+id]={title:p.title,kind:p.kind,count:ids.length,createdAt:serverTimestamp(),sender:uid,targets:Object.fromEntries(ids.map(x=>[x,true]))};
    await update(ref(db),updates);
    if(!me||me.uid!==uid)return;
    $("compose").reset();selected.clear();await load();setStatus(ids.length+"명에게 발송 완료");
  }catch(e){if(me?.uid===uid)setStatus("발송 실패 또는 연결 끊김. 중복 발송을 피하도록 운영 기록을 새로고침하고 확인하세요.",true)}
  finally{sending=false;refreshPreview()}
};
onValue(ref(db,".info/connected"),snap=>{online=snap.val()===true;refreshPreview()});
onAuthStateChanged(auth,user=>{
  const v=++version;roleOff?.();deny(user?"관리자 권한 확인 중…":"게임에서 Google 계정으로 로그인한 뒤 다시 접근하세요.");
  if(!user)return;
  roleOff=onValue(ref(db,"admins/"+user.uid),snap=>{
    if(v!==version)return;
    if(snap.val()!==true){deny("이 계정은 관리자 권한이 없습니다.");return}
    if(me?.uid===user.uid)return;
    me=user;$("adminIdentity").textContent=user.email||user.uid;$("gate").hidden=true;$("dashboard").hidden=false;load()
  },()=>{if(v===version)deny("관리자 권한을 확인할 수 없습니다. Firebase 규칙을 확인하세요.")})
});
