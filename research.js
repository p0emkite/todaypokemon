// Research economy v1. Each write is a discrete transaction, not a balance overwrite.
const research = (() => {
  const ITEMS = {
    super: {name:"슈퍼볼", price:50, icon:"B+", description:"포획률 +15%p", bonus:15},
    hyper: {name:"하이퍼볼", price:150, icon:"B++", description:"포획률 +30%p", bonus:30},
    retry: {name:"재도전권", price:200, icon:"↻", description:"포획 실패 시 같은 포켓몬에게 한 번 더 도전"},
    incense: {name:"타입 향로", price:300, icon:"◇", description:"선택 타입 등장 가중치 1.5배 · 10회"},
    charm: {name:"빛나는 부적", price:1000, icon:"✦", description:"이로치 확률 1/256 · 20회"},
  };
  const RARES = new Set([144,145,146,150,151,243,244,245,249,250,251]);
  const types = [...new Set(data.flatMap(d=>d[5]))];
  const day = (now=Date.now()) => Math.floor((now+9*3600000)/86400000);
  const empty = () => ({points:0, stock:{}, seen:{}, claimed:{}, active:{}, daily:{}, streak:{}, ball:"basic"});
  const clone = value => JSON.parse(JSON.stringify(value || empty()));
  const localKey = "todayResearchV1";
  const qty = (s,k) => s.stock?.[k] || 0;
  const ownedIds = () => Object.keys(save.map || {}).filter(id=>Number(id)>=1 && Number(id)<=TOTAL_SPECIES && (save.map[id]?.n || save.map[id]?.s));
  function normalize(raw, seen=[], today=day()) {
    const state = {...empty(),...clone(raw)};
    for(const k of ["stock","seen","claimed","active","daily","streak"]) state[k] ||= {};
    for(const id of seen) state.seen[id] = true;
    if (!(state.daily.day >= today)) state.daily={day:today,draws:0,catches:0,regions:{},claimed:{}};
    state.daily.regions ||= {};
    state.daily.claimed ||= {};
    if (!state.streak.day || state.streak.day < today) {
      state.streak = {day:today,count:state.streak.day===today-1 ? (state.streak.count||0)+1 : 1};
    }
    if (!["basic","super","hyper"].includes(state.ball) || (state.ball !== "basic" && !qty(state,state.ball))) state.ball="basic";
    return state;
  }
  const dailyTasks = [
    {key:"draws",name:"현장 관찰",description:"포켓몬 10회 조우",goal:10,reward:30,progress:s=>s.daily.draws||0},
    {key:"catches",name:"포획 연구",description:"포켓몬 5회 포획",goal:5,reward:50,progress:s=>s.daily.catches||0},
    {key:"regions",name:"지역 탐사",description:"서로 다른 지역 3곳에서 포획",goal:3,reward:100,progress:s=>Object.keys(s.daily.regions||{}).length},
  ];
  const achievements = [
    ...Object.entries(dexGenerations).flatMap(([gen,g])=>[0.5,1].map(fraction=>({
      key:gen+(fraction===1?"100":"50"),name:g.name+" "+(fraction===1?"완성":"절반 수집"),
      goal:Math.ceil((g.last-g.first+1)*fraction),reward:fraction===1?1500:300,
      progress:s=>generationRows(gen).filter(d=>s.seen[d[0]]).length,
    }))),
    {key:"streak7",name:"성실한 연구원",description:"7일 연속 접속",goal:7,reward:300,progress:s=>s.streak.count||0},
    ...types.map((type,i)=>({key:"type"+i,name:type+" 타입 마스터",description:"관동·성도 해당 타입 전종 등록",
      goal:data.filter(d=>d[5].includes(type)).length,reward:200,
      progress:s=>data.filter(d=>d[5].includes(type)&&s.seen[d[0]]).length})),
  ];
  // Returns undefined on rejected actions; all validation is repeated on retry.
  function reduce(raw, seen, action, today=day()) {
    const s=normalize(raw,seen,today);
    let value=true;
    switch(action.kind) {
      case "init": break;
      case "buy": {
        const item=ITEMS[action.item];
        if(!item || s.points<item.price) return;
        s.points-=item.price; s.stock[action.item]=qty(s,action.item)+1; break;
      }
      case "ball": {
        if(!["basic","super","hyper"].includes(action.item)|| (action.item!=="basic"&&!qty(s,action.item))) return;
        s.ball=action.item; break;
      }
      case "use": {
        const k=action.item;
        if(!["incense","charm"].includes(k)||!qty(s,k)) return;
        if(k==="incense"){
          if(!types.includes(action.type)||s.active.incenseLeft>0) return;
          s.active.incenseType=action.type; s.active.incenseLeft=10;
        } else {
          if(s.active.charmLeft>0) return;
          s.active.charmLeft=20;
        }
        s.stock[k]--; break;
      }
      case "draw": {
        const ball=s.ball;
        value={ball,bonus:ITEMS[ball]?.bonus||0,incenseType:s.active.incenseLeft>0?s.active.incenseType:null,charm:s.active.charmLeft>0};
        if(ball!=="basic"){s.stock[ball]--; if(!qty(s,ball))s.ball="basic";}
        if(s.active.incenseLeft>0)s.active.incenseLeft--;
        if(s.active.charmLeft>0)s.active.charmLeft--;
        s.daily.draws=(s.daily.draws||0)+1; break;
      }
      case "retry": {
        if(!qty(s,"retry"))return;
        s.stock.retry--; value=true; break;
      }
      case "catch": {
        if(!Number.isInteger(action.id)||action.id<1||action.id>TOTAL_SPECIES)return;
        const fresh=!s.seen[action.id];
        value=(fresh?50:10)+(RARES.has(action.id)?30:0)+(action.shiny?100:0);
        s.seen[action.id]=true; s.points+=value;
        s.daily.catches=(s.daily.catches||0)+1;
        if(regionById[action.region])s.daily.regions[action.region]=true;
        break;
      }
      case "claim": {
        const list=action.daily?dailyTasks:achievements;
        const task=list.find(t=>t.key===action.key);
        const claimed=action.daily?s.daily.claimed:s.claimed;
        if(!task||claimed[task.key]||task.progress(s)<task.goal)return;
        claimed[task.key]=true; s.points+=task.reward; value=task.reward; break;
      }
      default:return;
    }
    return {state:s,value};
  }
  let guestRaw;
  try{guestRaw=JSON.parse(localStorage.getItem(localKey)||"null");}catch{}
  let current=normalize(guestRaw,ownedIds()), account=null, ready=true, online=true, pending=false, error="", off=null, client=null;
  let tab="bag", toastTimer;
  function writeGuest(s) {
    localStorage.setItem(localKey,JSON.stringify(s));
    current=s;
  }
  try{writeGuest(current);}catch{error="기기 저장 실패";}
  function note(msg) {
    const el=$("researchPanel").open?$("researchMessage"):$("researchToast"); el.textContent=msg; el.hidden=false;
    clearTimeout(toastTimer); toastTimer=setTimeout(()=>{ $("researchMessage").hidden=$("researchToast").hidden=true; },3500);
  }
  async function mutate(action, quiet=false) {
    if(pending||!ready||!online||error){if(!quiet)note(error||"연구 기록 연결을 기다려 주세요.");return null;}
    pending=true; render();
    const uid=account, seen=ownedIds();
    let result;
    try {
      if(client){
        const res=await client.api.runTransaction(client.ref, raw=>{
          result=reduce(raw,seen,action);
          return result?.state;
        },{applyLocally:false});
        if(account!==uid)return null;
        if(!res.committed){if(!quiet)note("조건을 다시 확인해 주세요.");return null;}
        current=normalize(res.snapshot.val(),seen);
      }else{
        result=reduce(current,seen,action);
        if(!result){if(!quiet)note("조건을 다시 확인해 주세요.");return null;}
        writeGuest(result.state);
      }
      return result.value;
    }catch(e){
      console.warn("Research transaction failed",e?.code||e?.message);
      if(!quiet)note("연구 기록 저장 실패. 연결 후 다시 시도해 주세요.");
      return null;
    }finally{pending=false;render();}
  }
  function connect(api,db,user,connected=false,waiting=false) {
    off?.(); off=null; account=user?.uid||null; client=null; error=""; pending=false;
    if(!account){
      try{current=normalize(JSON.parse(localStorage.getItem(localKey)||"null"),ownedIds());writeGuest(current);}catch{current=normalize(null,ownedIds());error="기기 저장 실패";}
      ready=online=true;render();return;
    }
    ready=false;online=connected;current=empty();
    const uid=account;
    if(waiting){render();return;}
    client={api,ref:api.ref(db,"research/"+uid)};
    off=api.onValue(client.ref,snap=>{
      if(account!==uid)return;
      current=normalize(snap.val(),ownedIds());
      ready=true;error="";render();
      if(!busy&&online&&(!snap.exists()||snap.val()?.streak?.day<day()))mutate({kind:"init"},true);
    },()=>{
      if(account!==uid)return;
      error="연구 기록 연결 실패";ready=false;render();
    });
    render();
  }
  function setOnline(value){online=value;if(ready&&online&&!busy)mutate({kind:"init"},true);render();}
  function el(tag,cls,content){const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n;}
  function btn(label,cb,disabled=false){const b=el("button","researchAction",label);b.type="button";b.disabled=disabled;b.onclick=cb;return b;}
  const blocked=()=>pending||!ready||!online||!!error;
  const fmt=n=>Number(n||0).toLocaleString("ko-KR");
  function updateHeader(s){
    $("researchPoints").textContent=ready?fmt(s.points):"…";
    $("researchOpen").title=error||"연구 포인트 · 연구소 상점";
    const active=[];
    if(s.active.incenseLeft>0)active.push(s.active.incenseType+" 향로 "+s.active.incenseLeft+"회");
    if(s.active.charmLeft>0)active.push("빛나는 부적 "+s.active.charmLeft+"회");
    if(s.ball!=="basic")active.push(ITEMS[s.ball].name+" "+qty(s,s.ball)+"개");
    $("researchActive").textContent=active.join("  /  ");
    $("researchActive").hidden=!active.length;
    const claimable=[...dailyTasks.map(t=>[t,s.daily.claimed]),...achievements.map(t=>[t,s.claimed])].some(([t,c])=>!c?.[t.key]&&t.progress(s)>=t.goal);
    $("researchOpen").classList.toggle("claimable",ready&&claimable);
  }
  function itemCard(key,mode,s){
    const item=ITEMS[key],card=el("article","researchItem"),icon=el("div","researchIcon "+key,item.icon), info=el("div","researchItemInfo");
    info.append(el("strong","",item.name),el("small","",item.description));
    const count=el("span","researchCount",mode==="shop"?fmt(item.price)+" RP":fmt(qty(s,key))+"개 보유");
    info.append(count);card.append(icon,info);
    if(mode==="shop")card.append(btn("구매",async()=>{if(await mutate({kind:"buy",item:key}))note(item.name+" 구매 완료");},blocked()||s.points<item.price));
    else if(key==="super"||key==="hyper"){
      card.append(btn(s.ball===key?"선택됨":"선택",()=>mutate({kind:"ball",item:key}),blocked()||!qty(s,key)||s.ball===key));
    }else if(key==="incense"){
      const sel=el("select","researchType");sel.setAttribute("aria-label","향로 타입");
      for(const t of types){const o=el("option","",t);o.value=t;sel.append(o);}
      if(s.active.incenseType)sel.value=s.active.incenseType;
      const controls=el("div","researchUse");controls.append(sel,btn(s.active.incenseLeft>0?s.active.incenseLeft+"회 남음":"사용",async()=>{const type=sel.value;if(await mutate({kind:"use",item:key,type}))note(type+" 향로 활성화");},blocked()||!qty(s,key)||s.active.incenseLeft>0));card.append(controls);
    }else if(key==="charm"){
      card.append(btn(s.active.charmLeft>0?s.active.charmLeft+"회 남음":"사용",async()=>{if(await mutate({kind:"use",item:key}))note("빛나는 부적 활성화");},blocked()||!qty(s,key)||s.active.charmLeft>0));
    }else card.append(el("small","researchHint","실패 시 사용"));
    return card;
  }
  function taskCard(t,s,isDaily){
    const card=el("article","researchTask"),progress=Math.min(t.progress(s),t.goal),claimed=(isDaily?s.daily.claimed:s.claimed)?.[t.key];
    const info=el("div","researchTaskInfo"),line=el("div","researchTaskTitle"),bar=el("progress");
    line.append(el("strong","",t.name),el("span","researchCount","+"+fmt(t.reward)+" RP"));
    bar.max=t.goal;bar.value=progress;bar.setAttribute("aria-label",t.name+" 진행률");
    info.append(line);if(t.description)info.append(el("small","",t.description));
    info.append(bar,el("small","researchProgress",progress+" / "+t.goal));
    card.append(info,btn(claimed?"수령 완료":"수령",async()=>{const n=await mutate({kind:"claim",key:t.key,daily:isDaily});if(n)note("+"+fmt(n)+" RP");},blocked()||claimed||progress<t.goal));
    return card;
  }
  function render(){
    const s=normalize(current,ownedIds());updateHeader(s);
    if(!$("researchPanel").open)return;
    $("researchBalance").textContent=fmt(s.points)+" RP";
    $("researchSync").textContent=error||(account?(ready?(online?"계정 동기화":"오프라인 · 연결 필요"):"불러오는 중…"):"기기 저장");
    const body=$("researchContent");body.replaceChildren();
    for(const b of $("researchTabs").children)b.setAttribute("aria-selected",String(b.dataset.tab===tab));
    if(tab==="shop"){
      for(const k of Object.keys(ITEMS))body.append(itemCard(k,tab,s));
    }else if(tab==="bag"){
      const card=el("article","researchItem"),icon=el("div","researchIcon basic","B"), info=el("div","researchItemInfo");
      info.append(el("strong","","몬스터볼"),el("small","","기본 포획률 · 무제한"));
      card.append(icon,info,btn(s.ball==="basic"?"선택됨":"선택",()=>mutate({kind:"ball",item:"basic"}),blocked()||s.ball==="basic"));
      body.append(card);
      for(const k of Object.keys(ITEMS))body.append(itemCard(k,tab,s));
    }else {
      if(tab==="daily"){
        const next=(day()+1)*86400000-9*3600000, min=Math.max(0,Math.ceil((next-Date.now())/60000));
        body.append(el("div","researchReset","새 과제까지 "+Math.floor(min/60)+"시간 "+min%60+"분"));
      }
      const list=tab==="daily"?dailyTasks:achievements;
      for(const t of list)body.append(taskCard(t,s,tab==="daily"));
    }
  }
  $("researchOpen").onclick=()=>{if(busy||cloud?.blocked)return;$("researchPanel").showModal();render();};
  $("researchClose").onclick=()=> $("researchPanel").close();
  for(const b of $("researchTabs").children)b.onclick=()=>{tab=b.dataset.tab;render();};
  setInterval(()=>{if(!busy&&!pending&&ready&&online&&current.streak?.day<day())mutate({kind:"init"},true);else if($("researchPanel").open&&tab==="daily")render();},30000);
  render();
  return {connect,setOnline,render,note,blocked,begin:()=>mutate({kind:"draw"}),retry:()=>mutate({kind:"retry"}),
    hasRetry:()=>!blocked()&&qty(current,"retry")>0,
    capture:(id,shiny,region)=>mutate({kind:"catch",id,shiny,region}),
    ballName:key=>ITEMS[key]?.name||"몬스터볼",reduce,normalize,day,ITEMS};
})();
