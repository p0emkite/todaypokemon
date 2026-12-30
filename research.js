// Research economy v1. Each write is a discrete transaction, not a balance overwrite.
const research = (() => {
  const ITEMS = {
    basic: {name:"몬스터볼", description:"포켓몬을 포획하는 기본 볼.", effect:"무제한으로 사용할 수 있습니다.", bonus:0},
    super: {name:"슈퍼볼", price:50, description:"몬스터볼보다도 더욱 포켓몬을 잡기 쉬워진 약간 성능이 좋은 볼.", effect:"포획 확률이 15% 상승합니다.", bonus:15},
    hyper: {name:"하이퍼볼", price:150, description:"슈퍼볼보다도 더욱 포켓몬을 잡기 쉬워진 매우 성능이 좋은 볼.", effect:"포획 확률이 30% 상승합니다.", bonus:30},
    master: {name:"마스터볼", description:"지역 도감 완성 업적 보상으로 획득하는 특별한 볼.", effect:"어떤 포켓몬이든 100% 포획합니다.", bonus:100},
    retry: {name:"달콤한꿀", price:200, description:"포켓몬들이 좋아하는 달콤한 꿀.", effect:"도망치려는 포켓몬의 주의를 끌어 포획 실패 시 다시 한 번 도전할 수 있습니다."},
    incense: {name:"신비한 향로", price:300, description:"특정한 타입의 포켓몬을 끌어 들이는 신비한 향로.", effect:"선택한 타입의 포켓몬이 등장할 확률이 1.5배 증가합니다. (10회)"},
    charm: {name:"빛나는 부적", price:1000, description:"지니고 있으면 빛나는 포켓몬과 만나기 쉬워진다고 전해지는 이상하고 매우 반짝이는 부적.", effect:"색이 다른 포켓몬(이로치)의 등장 확률이 2배 증가합니다. (20회)"},
  };
  const BALLS=["basic","super","hyper","master"], SHOP=Object.keys(ITEMS).filter(k=>ITEMS[k].price);
  const iconPath=k=>"assets/items/"+k+".webp";
  const RARES = new Set([144,145,146,150,151,243,244,245,249,250,251,377,378,379,380,381,382,383,384,385,386]);
  const types = [...new Set(data.flatMap(d=>d[5]))];
  const day = (now=Date.now()) => Math.floor((now+9*3600000)/86400000);
  const empty = () => ({points:0, stock:{}, seen:{}, claimed:{}, masterGranted:{}, mailClaimed:{}, active:{}, daily:{}, streak:{}, ball:"basic"});
  const weekOf = today => Math.floor((today+3)/7); // Monday midnight, Korea time
  const weeklyEmpty = week => ({week,draws:0,catches:0,regions:{},types:{},weather:0,day:0,night:0,claimed:{},specialClaimed:{}});
  const buddyKey=b=>b.id+"_"+b.form+"_"+(b.shiny?"s":"n");
  function bond(s){if(s.buddy)s.bonds[buddyKey(s.buddy)]=Math.min(1000000,(s.bonds[buddyKey(s.buddy)]||0)+1);}
  const clone = value => JSON.parse(JSON.stringify(value || empty()));
  const localKey = "todayResearchV1";
  const qty = (s,k) => s.stock?.[k] || 0;
  // Match the existing Firebase per-item stock limit.
  const STOCK_LIMIT=1000000;
  function maxBuy(s,k){
    const price=ITEMS[k]?.price;
    return price?Math.max(0,Math.min(STOCK_LIMIT-qty(s,k),Math.floor(s.points/price))):0;
  }
  const ownedIds = () => Object.keys(save.map || {}).filter(id=>Number(id)>=1 && Number(id)<=TOTAL_SPECIES && (save.map[id]?.n || save.map[id]?.s));
  function normalize(raw, seen=[], today=day()) {
    const state = {...empty(),...clone(raw)};
    for(const k of ["stock","seen","claimed","masterGranted","mailClaimed","active","daily","streak"]) state[k] ||= {};
    for(const id of seen) state.seen[id] = true;
    if (!(state.daily.day >= today)) state.daily={day:today,draws:0,catches:0,regions:{},claimed:{}};
    state.daily.regions ||= {};
    state.daily.claimed ||= {};
    const week=weekOf(today);
    if(!state.weekly||state.weekly.week<week)state.weekly=weeklyEmpty(week);
    for(const k of ["regions","types","claimed","specialClaimed"])state.weekly[k]||={};
    state.bonds||={};
    if (!state.streak.day || state.streak.day < today) {
      state.streak = {day:today,count:state.streak.day===today-1 ? (state.streak.count||0)+1 : 1};
    }
    // Retain the legacy field for the existing database schema, but balls are chosen per encounter.
    state.ball="basic";
    return state;
  }
  const dailyTasks = [
    {key:"draws",name:"현장 관찰",description:"포켓몬 10회 조우",goal:10,reward:30,progress:s=>s.daily.draws||0},
    {key:"catches",name:"포획 연구",description:"포켓몬 5회 포획",goal:5,reward:50,progress:s=>s.daily.catches||0},
    {key:"regions",name:"지역 탐사",description:"서로 다른 지역 3곳에서 포획",goal:3,reward:100,progress:s=>Object.keys(s.daily.regions||{}).length},
  ];
  const achievements = [
    ...Object.entries(dexGenerations).flatMap(([gen,g])=>[0.5,1].map(fraction=>({
      key:gen+(fraction===1?"100":"50"),name:g.name+" "+(fraction===1?"완성":"절반 수집"), title:g.name.replace("도감","")+(fraction===1?" 도감 마스터":" 탐험가"), master:fraction===1,
      goal:Math.ceil((g.last-g.first+1)*fraction),reward:fraction===1?1500:300,
      progress:s=>generationRows(gen).filter(d=>s.seen[d[0]]).length,
    }))),
    {key:"streak7",name:"성실한 연구원",title:"성실한 연구원",description:"7일 연속 접속",goal:7,reward:300,progress:s=>s.streak.count||0},
    ...types.map((type,i)=>({key:"type"+i,name:type+" 타입 마스터",title:type+" 타입 마스터",description:"관동·성도·호연 해당 타입 전종 등록",
      goal:data.filter(d=>d[5].includes(type)).length,reward:200,
      progress:s=>data.filter(d=>d[5].includes(type)&&s.seen[d[0]]).length})),
  ];
  const weeklyTasks=[
    {key:"draws",name:"꾸준한 탐험",description:"이번 주 포켓몬 50회 조우",goal:50,reward:100,progress:s=>s.weekly.draws||0},
    {key:"catches",name:"현장 포획 전문가",description:"이번 주 30회 포획",goal:30,reward:150,progress:s=>s.weekly.catches||0},
    {key:"regions",name:"광역 현장 조사",description:"서로 다른 지역 5곳에서 포획",goal:5,reward:200,progress:s=>Object.keys(s.weekly.regions||{}).length}
  ];
  function specialTasks(s){
    const featured=types[s.weekly.week%types.length],phase=s.weekly.week%2?"night":"day";
    return [
      {key:"type",name:"집중 타입 조사",description:featured+" 타입 포켓몬 12회 포획",goal:12,item:"super",count:3,progress:s=>s.weekly.types[featured]||0},
      {key:"weather",name:"기상 관측 연구",description:"날씨 보너스 타입 포켓몬 10회 포획",goal:10,item:"hyper",count:2,progress:s=>s.weekly.weather||0},
      {key:"phase",name:phase==="night"?"밤의 조사원":"낮의 조사원",description:(phase==="night"?"밤":"낮")+" 시간대에 포켓몬 15회 포획",goal:15,item:"retry",count:1,progress:s=>s.weekly[phase]||0},
      {key:"complete",name:"종합 연구 보고서",description:"위 3개 연구 완료 후 보상 수령",goal:3,reward:300,progress:s=>["type","weather","phase"].filter(k=>s.weekly.specialClaimed[k]).length}
    ];
  }
  const periodList=(s,special)=>special?specialTasks(s):weeklyTasks;
  const periodMarks=(s,special)=>special?s.weekly.specialClaimed:s.weekly.claimed;
  function periodEligible(t,s,special){return !periodMarks(s,special)[t.key]&&t.progress(s)>=t.goal&&(!t.item||qty(s,t.item)+t.count<=STOCK_LIMIT)&&s.points+(t.reward||0)<=1000000000;}
  function claimPeriod(s,special,key){
    const result={points:0,items:{},count:0};
    for(const t of periodList(s,special)){
      if(key&&t.key!==key||!periodEligible(t,s,special))continue;
      periodMarks(s,special)[t.key]=true;
      if(t.reward){s.points+=t.reward;result.points+=t.reward;}
      if(t.item){s.stock[t.item]=qty(s,t.item)+t.count;result.items[t.item]=(result.items[t.item]||0)+t.count;}
      result.count++;
    }
    return result.count?result:null;
  }
  function eligible(t,s,isDaily){
    const c=isDaily?s.daily.claimed:s.claimed;
    return (!c[t.key] && t.progress(s)>=t.goal) ||
      (!isDaily && t.master && !s.masterGranted[t.key] && (c[t.key] || t.progress(s)>=t.goal));
  }
  function claimTasks(s,isDaily,keys){
    const list=isDaily?dailyTasks:achievements, marked=isDaily?s.daily.claimed:s.claimed;
    const result={points:0,master:0,count:0,titles:0};
    for(const t of list){
      if(keys && !keys.includes(t.key) || !eligible(t,s,isDaily))continue;
      if(!marked[t.key] && t.progress(s)>=t.goal){
        marked[t.key]=true;s.points+=t.reward;result.points+=t.reward;
        if(t.title)result.titles++;
      }
      if(!isDaily && t.master && !s.masterGranted[t.key]){
        s.masterGranted[t.key]=true;s.stock.master=qty(s,"master")+1;result.master++;
      }
      result.count++;
    }
    return result.count?result:null;
  }
  // Reward mail is authored by the server administrator, not players.
  function validMail(m){
    if(!m || typeof m.title!=="string" || !m.title.trim() || m.title.length>100)return null;
    const points=Number.isSafeInteger(m.points)&&m.points>=0&&m.points<=1000000?m.points:0;
    const items={};
    for(const k of Object.keys(ITEMS))if(k!=="basic"&&Number.isSafeInteger(m.items?.[k])&&m.items[k]>0&&m.items[k]<=10000)items[k]=m.items[k];
    return {title:m.title,kind:m.kind==="notice"?"notice":m.kind==="message"?"message":"reward",message:typeof m.message==="string"?m.message.slice(0,1000):"",points,items,createdAt:Number(m.createdAt)||0};
  }
  // Returns undefined on rejected actions; all validation is repeated on retry.
  function reduce(raw, seen, action, today=day()) {
    const s=normalize(raw,seen,today);
    let value=true;
    switch(action.kind) {
      case "init": break;
      case "buy": {
        const item=ITEMS[action.item];
        const n=action.quantity??1;
        if(!item?.price || !Number.isSafeInteger(n) || n<1 || n>maxBuy(s,action.item)) return;
        s.points-=item.price*n; s.stock[action.item]=qty(s,action.item)+n; value=n; break;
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
        value={incenseType:s.active.incenseLeft>0?s.active.incenseType:null,charm:s.active.charmLeft>0};
        if(s.active.incenseLeft>0)s.active.incenseLeft--;
        if(s.active.charmLeft>0)s.active.charmLeft--;
        s.daily.draws=Math.min(1000000,(s.daily.draws||0)+1);s.weekly.draws=Math.min(1000000,(s.weekly.draws||0)+1);break;
      }
      case "throw": {
        const ball=action.item;
        if(!BALLS.includes(ball)|| (ball!=="basic"&&!qty(s,ball)))return;
        if(ball!=="basic")s.stock[ball]--;
        value={ball,bonus:ITEMS[ball].bonus};break;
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
        s.daily.catches=Math.min(1000000,(s.daily.catches||0)+1);
        s.weekly.catches=Math.min(1000000,(s.weekly.catches||0)+1);
        if(regionById[action.region]){s.daily.regions[action.region]=true;s.weekly.regions[action.region]=true;}
        const row=formRow(data[action.id-1],validForm(action.id,action.form)?action.form:0);
        for(const type of row[5])s.weekly.types[type]=Math.min(1000000,(s.weekly.types[type]||0)+1);
        if(matchesWeather(row,action.environment?.weather))s.weekly.weather=Math.min(1000000,(s.weekly.weather||0)+1);
        const phase=action.environment?.phase;if(phase==="day"||phase==="night")s.weekly[phase]=Math.min(1000000,(s.weekly[phase]||0)+1);
        bond(s);break;
      }
      case "miss": {
        value=5;s.points+=value;bond(s);break;
      }
      case "claim":
      case "claimAll": {
        value=claimTasks(s,!!action.daily,action.kind==="claim"?[action.key]:null);
        if(!value)return;
        break;
      }
      case "claimWeekly":
      case "claimSpecial": {
        value=claimPeriod(s,action.kind==="claimSpecial",action.key);if(!value)return;break;
      }
      case "partner": {
        if(action.id===0){delete s.buddy;break;}
        if(!Number.isInteger(action.id)||action.id<1||action.id>TOTAL_SPECIES||!validForm(action.id,action.form)||typeof action.shiny!=="boolean"||!s.seen[action.id])return;
        s.buddy={id:action.id,form:action.form,shiny:action.shiny};break;
      }
      case "mail": {
        const m=validMail(action.mail),key=action.key;
        if(!m || !/^[A-Za-z0-9_-]{1,100}$/.test(key)||s.mailClaimed[key] || s.points+m.points>1000000000 || Object.entries(m.items).some(([k,n])=>qty(s,k)+n>STOCK_LIMIT))return;
        s.mailClaimed[key]=true;s.points+=m.points;
        for(const [k,n] of Object.entries(m.items))s.stock[k]=qty(s,k)+n;
        value=m;break;
      }
      case "mailAll": {
        let count=0;
        for(const [key,raw] of Object.entries(action.mail||{})){
          const m=validMail(raw);
          if(!m||!/^[A-Za-z0-9_-]{1,100}$/.test(key)||s.mailClaimed[key]||s.points+m.points>1000000000||Object.entries(m.items).some(([k,n])=>qty(s,k)+n>STOCK_LIMIT))continue;
          s.mailClaimed[key]=true;s.points+=m.points;
          for(const [k,n] of Object.entries(m.items))s.stock[k]=qty(s,k)+n;
          count++;
        }
        if(!count)return;
        value=count;break;
      }
      default:return;
    }
    return {state:s,value};
  }
  let guestRaw;
  try{guestRaw=JSON.parse(localStorage.getItem(localKey)||"null");}catch{}
  let current=normalize(guestRaw,ownedIds()), account=null, ready=true, online=true, pending=false, error="", off=null, client=null;
  let tab="bag", toastTimer, shopChoice=SHOP[0], shopQuantity="1", mail={}, mailOff=null, mailReady=false, mailError=false;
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
    off?.(); mailOff?.(); off=mailOff=null; mail={};mailReady=false;mailError=false; account=user?.uid||null; client=null; error=""; pending=false;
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
    mailOff=api.onValue(api.ref(db,"rewardMail/"+uid),snap=>{
      if(account!==uid)return;
      mail=snap.val()||{};mailReady=true;mailError=false;render();
    },()=>{if(account===uid){mailError=true;render();}});
    render();
  }
  function setOnline(value){online=value;if(ready&&online&&!busy)mutate({kind:"init"},true);render();}
  function el(tag,cls,content){const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n;}
  function btn(label,cb,disabled=false){const b=el("button","researchAction",label);b.type="button";b.disabled=disabled;b.onclick=cb;return b;}
  const blocked=()=>pending||!ready||!online||!!error;
  const fmt=n=>Number(n||0).toLocaleString("ko-KR");
  function img(k,cls="itemImage"){const i=new Image();i.src=iconPath(k);i.className=cls;i.alt="";return i;}
  function activeChip(s,k,count,type){
    const chip=el("span","activeItem");chip.title=ITEMS[k].name+" · "+(type?type+" · ":"")+count+"회 남음";
    chip.append(img(k),el("strong","",String(count)));
    if(type){const tag=el("span","activeType",type);tag.style.backgroundColor=typeColors[type];if(["전기","얼음"].includes(type))tag.style.color="#132749";chip.append(tag);}
    return chip;
  }
  let lastBuddy="";
  function updateBuddy(s){
    const b=s.buddy,chip=$("partnerChip"),info=$("profilePartnerInfo"),remove=$("partnerRemove");
    const row=b&&data[b.id-1],valid=row&&validForm(b.id,b.form)&&!!formRecord(save.map[b.id],b.id,b.form)[b.shiny?"s":"n"];
    chip.hidden=!valid;remove.hidden=!valid;remove.disabled=blocked();
    const key=valid?buddyKey(b):"",count=valid?s.bonds[key]||0:0,level=1+[10,30,60,100].filter(n=>count>=n).length;
    const name=valid?row[1]+(formsOf(b.id).length>1?" · "+formsOf(b.id)[b.form].name:"")+(b.shiny?" ✦":""):"";
    if(key!==lastBuddy||!info.childElementCount){
      $("partnerArt").replaceChildren();info.replaceChildren();
      const text=el("div","");text.append(el("strong","",valid?name:"파트너 없음"),el("small","",""));info.append(text);
      if(valid){$("partnerArt").append(artwork(row,b.shiny,b.form));info.prepend(artwork(row,b.shiny,b.form));}
      lastBuddy=key;
    }
    $("partnerName").textContent=name;$("partnerLevel").textContent=valid?"친밀도 Lv."+level:"";
    info.querySelector("small").textContent=valid?"친밀도 Lv."+level+" · 함께한 조우 "+fmt(count)+"회"+(level===5?" · 최고 친밀도":""):"도감에서 포획한 포켓몬을 파트너로 선택하세요.";
    $("partnerChoose").disabled=blocked();
  }
  $("partnerChoose").onclick=()=>{$("account").close();openDex();};
  $("partnerRemove").onclick=async()=>{if(await mutate({kind:"partner",id:0}))note("파트너 해제");};
  $("partnerChip").onclick=()=>{if(busy||!current.buddy)return;const b=current.buddy;openDex(b.id,b.form,b.shiny);};
  function updateHeader(s){
    $("researchPoints").textContent=ready?fmt(s.points):"…";
    $("researchOpen").title=error||"보유 연구 포인트";
    const active=$("researchActive");active.replaceChildren();
    if(s.active.incenseLeft>0)active.append(activeChip(s,"incense",s.active.incenseLeft,s.active.incenseType));
    if(s.active.charmLeft>0)active.append(activeChip(s,"charm",s.active.charmLeft));
    active.hidden=!active.childElementCount;
    updateBuddy(s);
    const claimable=dailyTasks.some(t=>eligible(t,s,true))||achievements.some(t=>eligible(t,s,false))||weeklyTasks.some(t=>periodEligible(t,s,false))||specialTasks(s).some(t=>periodEligible(t,s,true));
    $("tasksOpen").classList.toggle("claimable",ready&&claimable);
    const unread=Object.entries(mail).filter(([k,m])=>validMail(m)&&!s.mailClaimed[k]).length;
    $("mailOpen").classList.toggle("claimable",unread>0);
    $("mailOpen").setAttribute("aria-label",unread?"우편함 · "+unread+"건":"우편함");
    $("bagOpen").title="아이템 가방";
  }
  // The pixel font's % glyph is raised; use a normal baseline for only that glyph.
  function descriptionLine(cls,text){
    const node=el("p",cls);
    for(const part of text.split(/(%)/))node.append(part==="%"?el("span","researchPercent",part):document.createTextNode(part));
    return node;
  }
  function itemDescription(item){
    const wrapper=el("div","itemDescription");
    wrapper.append(descriptionLine("itemFlavor",item.description),descriptionLine("itemEffect",item.effect));
    return wrapper;
  }
  function stockBadge(s,key){
    return el("span","researchCount inventoryCount",key==="basic"?"무제한":"보유 "+fmt(qty(s,key))+"개");
  }
  function itemCard(key,s){
    const item=ITEMS[key],card=el("article","researchItem"),icon=img(key),info=el("div","researchItemInfo");
    const heading=el("div","inventoryHeading");
    heading.append(el("strong","",item.name),stockBadge(s,key));
    info.append(heading,itemDescription(item));
    card.append(icon,info);
    if(BALLS.includes(key)){
      // Balls are inventory-only here; choose them in the encounter.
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
  function shop(s,body){
    const list=el("div","shopList");list.setAttribute("role","listbox");list.setAttribute("aria-label","판매 아이템");
    for(const k of SHOP){
      const item=ITEMS[k],row=el("button","shopRow");
      row.type="button";row.setAttribute("role","option");row.setAttribute("aria-selected",String(shopChoice===k));row.dataset.item=k;
      row.append(img(k),el("span","shopItemName",item.name),el("strong","shopPrice",fmt(item.price)+" RP"));
      row.onclick=()=>{if(shopChoice!==k){shopChoice=k;shopQuantity="1";}render();$("researchContent").querySelector('[data-item="'+k+'"]')?.focus({preventScroll:true});};
      row.onkeydown=e=>{if(!["ArrowDown","ArrowUp"].includes(e.key))return;e.preventDefault();shopChoice=SHOP[(SHOP.indexOf(k)+(e.key==="ArrowDown"?1:-1)+SHOP.length)%SHOP.length];shopQuantity="1";render();$("researchContent").querySelector('[data-item="'+shopChoice+'"]')?.focus();};
      list.append(row);
    }
    body.append(list);
    const details=el("section","shopDialogue"),heading=el("div","shopSelected");
    heading.append(img(shopChoice),el("strong","",ITEMS[shopChoice].name),stockBadge(s,shopChoice));
    details.append(heading,itemDescription(ITEMS[shopChoice]));
    const controls=el("div","shopPurchase"),quick=el("div","shopQuick"),checkout=el("div","shopCheckout");
    const k=shopChoice,price=ITEMS[k].price,limit=maxBuy(s,k),input=el("input","shopQuantity");
    input.type="number";input.inputMode="numeric";input.min="1";input.max=String(Math.max(1,limit));input.step="1";input.value=shopQuantity;
    input.setAttribute("aria-label","구매 수량");
    const total=el("strong","shopPrice shopTotal"),stepper=el("div","shopStepper");
    const amount=()=>/^\d+$/.test(input.value)&&Number.isSafeInteger(Number(input.value))&&Number(input.value)>0?Number(input.value):0;
    const purchase=btn("구매",async()=>{
      const n=amount();
      if(!n||n>limit)return;
      const bought=await mutate({kind:"buy",item:k,quantity:n});
      if(bought){if(shopChoice===k)shopQuantity="1";render();note(ITEMS[k].name+" "+fmt(bought)+"개 구매 완료");}
    });
    const setAmount=n=>{input.value=String(Math.max(1,Math.min(Math.max(1,limit),n)));shopQuantity=input.value;refresh();};
    const delta=d=>setAmount((amount()||1)+d);
    const changeButton=(label,d,aria)=>{
      const b=btn(label,()=>delta(d));b.classList.add("shopAdjust");b.setAttribute("aria-label",aria||label);return b;
    };
    const minus=changeButton("−", -1,"1개 줄이기"),plus=changeButton("+",1,"1개 늘리기");
    stepper.append(minus,input,plus);
    const jumps=[changeButton("−10",-10,"10개 줄이기"),changeButton("−5",-5,"5개 줄이기"),changeButton("+5",5,"5개 늘리기"),changeButton("+10",10,"10개 늘리기")];
    const max=btn("최대",()=>setAmount(limit));max.classList.add("shopMax");
    quick.append(...jumps,max);checkout.append(stepper,total,purchase);controls.append(quick,checkout);
    function refresh(){
      const n=amount(),locked=blocked(),valid=n>0&&n<=limit;
      total.textContent=n>0&&Number.isSafeInteger(n*price)?fmt(n*price)+" RP":"— RP";
      total.classList.toggle("insufficient",!!n&&!valid);
      purchase.disabled=locked||!valid;
      minus.disabled=locked||n<=1;plus.disabled=locked||limit<=n||limit===0;
      jumps.forEach((b,i)=>b.disabled=locked||(i<2?n<=1:limit<=n||!limit));
      max.disabled=locked||limit===0||n===limit;
      input.disabled=locked;
      input.setAttribute("aria-invalid",String(!valid&&limit>0));
    }
    input.addEventListener("input",()=>{shopQuantity=input.value;refresh();});
    input.addEventListener("keydown",e=>{
      if(e.key==="Enter"){e.preventDefault();if(!purchase.disabled)purchase.click();}
      else if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();delta(e.key==="ArrowUp"?1:-1);}
    });
    refresh();details.append(controls);body.append(details);
  }
  function claimNotice(r){if(r)note([r.points?"+"+fmt(r.points)+" RP":"",r.master?"마스터볼 "+r.master+"개":"",r.titles?"칭호 "+r.titles+"개":""].filter(Boolean).join(" · ")+" 수령 완료");}
  function periodNotice(r){if(r)note([r.points?"+"+fmt(r.points)+" RP":"",...Object.entries(r.items||{}).map(([k,n])=>ITEMS[k].name+" "+n+"개")].filter(Boolean).join(" · ")+" 수령 완료");}
  function periodCard(t,s,special){
    const card=el("article","researchTask"),progress=Math.min(t.progress(s),t.goal),claimed=periodMarks(s,special)[t.key],info=el("div","researchTaskInfo"),line=el("div","researchTaskTitle"),bar=el("progress");
    line.append(el("strong","",t.name),el("span","researchCount",claimed?"수령 완료":t.item?ITEMS[t.item].name+" ×"+t.count:"+"+t.reward+" RP"));
    bar.max=t.goal;bar.value=progress;bar.setAttribute("aria-label",t.name+" 진행률");
    info.append(line,el("small","",t.description),bar,el("small","researchProgress",progress+" / "+t.goal));
    card.append(info,btn(claimed?"완료":"수령",async()=>periodNotice(await mutate({kind:special?"claimSpecial":"claimWeekly",key:t.key})),blocked()||!periodEligible(t,s,special)));
    return card;
  }
  function taskCard(t,s,isDaily){
    const card=el("article","researchTask"),progress=Math.min(t.progress(s),t.goal),claimed=(isDaily?s.daily.claimed:s.claimed)?.[t.key];
    const info=el("div","researchTaskInfo"),line=el("div","researchTaskTitle"),bar=el("progress");
    line.append(el("strong","",t.name),el("span","researchCount",claimed?"RP 수령 완료":"+"+fmt(t.reward)+" RP"));
    bar.max=t.goal;bar.value=progress;bar.setAttribute("aria-label",t.name+" 진행률");
    info.append(line);if(t.description)info.append(el("small","",t.description));
    if(t.title)info.append(el("span","earnedTitle",t.title));
    if(t.master){const reward=el("div","masterReward");reward.append(img("master"),el("small","",s.masterGranted[t.key]?"마스터볼 수령 완료":"마스터볼 1개"));info.append(reward);}
    info.append(bar,el("small","researchProgress",progress+" / "+t.goal));
    const can=eligible(t,s,isDaily);
    card.append(info,btn(can?"수령":claimed?"완료":"수령",async()=>claimNotice(await mutate({kind:"claim",key:t.key,daily:isDaily})),blocked()||!can));
    return card;
  }
  function mailList(s,body){
    if(!account){body.append(el("p","mailEmpty","Google 계정을 연동하면 연구소 우편을 받을 수 있어요."));return;}
    if(mailError||!mailReady){body.append(el("p","mailEmpty",mailError?"우편함 연결 실패":"우편함 불러오는 중…"));return;}
    const entries=Object.entries(mail).map(([k,v])=>[k,validMail(v)]).filter(([k,m])=>m&&/^[A-Za-z0-9_-]{1,100}$/.test(k)).sort((a,b)=>b[1].createdAt-a[1].createdAt);
    if(!entries.length){body.append(el("p","mailEmpty","받은 우편이 없습니다."));return;}
    if(entries.some(([key])=>!s.mailClaimed[key])){
      body.append(btn("모두 받기 / 확인",async()=>{const n=await mutate({kind:"mailAll",mail});if(n)note(n+"건 우편 처리 완료");},blocked()));
    }
    for(const [key,m] of entries){
      const card=el("article","researchMail");card.append(el("small","mailDate",m.kind==="notice"?"공지사항 · 운영팀":m.kind==="message"?"메시지 · 운영팀":"보상 · 운영팀"),el("strong","",m.title));
      if(m.message)card.append(el("p","",m.message));
      if(m.createdAt>0&&m.createdAt<8640000000000000)card.append(el("small","mailDate",new Intl.DateTimeFormat("ko-KR",{dateStyle:"medium",timeZone:"Asia/Seoul"}).format(new Date(m.createdAt))));
      const rewards=el("div","mailRewards");
      if(m.points)rewards.append(el("span","researchCount","+"+fmt(m.points)+" RP"));
      for(const [k,n] of Object.entries(m.items)){const tag=el("span","mailItem");tag.append(img(k),el("span","",ITEMS[k].name+" ×"+n));rewards.append(tag);}
      if(rewards.childElementCount)card.append(rewards);
      card.append(btn(s.mailClaimed[key]?(rewards.childElementCount?"수령 완료":"확인 완료"):rewards.childElementCount?"보상 수령":"확인",async()=>{if(await mutate({kind:"mail",key,mail:mail[key]}))note("우편 수령 완료");},blocked()||!!s.mailClaimed[key]));body.append(card);
    }
  }
  const labels={bag:"가방",shop:"상점",daily:"연구 과제",weekly:"주간 과제",special:"특별 연구 의뢰",achievements:"업적",mail:"우편함"};
  function render(){
    const s=normalize(current,ownedIds());updateHeader(s);
    document.dispatchEvent(new Event("researchchange"));
    if(!$("researchPanel").open)return;
    $("researchTitle").textContent=labels[tab];$("researchPanel").dataset.mode=tab;
    $("researchBalance").textContent=fmt(s.points)+" RP";
    const isTask=["daily","weekly","special","achievements"].includes(tab);
    $("researchTabs").hidden=!isTask;$("researchWallet").hidden=tab==="mail";
    $("researchSync").textContent=error||(account?(ready?(online?"계정 동기화":"오프라인 · 연결 필요"):"불러오는 중…"):"기기 저장");
    $("researchSync").hidden=(tab==="shop"||tab==="mail")&&ready&&online&&!error;
    const body=$("researchContent");body.replaceChildren();
    for(const b of $("researchTabs").children)b.setAttribute("aria-selected",String(b.dataset.tab===tab));
    if(tab==="shop")shop(s,body);
    else if(tab==="bag")for(const k of Object.keys(ITEMS))body.append(itemCard(k,s));
    else if(tab==="mail")mailList(s,body);
    else if(tab==="weekly"||tab==="special"){
      const special=tab==="special",list=periodList(s,special),toolbar=el("div","researchToolbar");
      const next=((weekOf(day())+1)*7-3)*86400000-9*3600000,hours=Math.max(0,Math.ceil((next-Date.now())/3600000));
      toolbar.append(el("span","researchReset","월요일 00시 초기화 · "+Math.floor(hours/24)+"일 "+hours%24+"시간"));
      const n=list.filter(t=>periodEligible(t,s,special)).length;
      toolbar.append(btn("일괄 수령"+(n?" ("+n+")":""),async()=>periodNotice(await mutate({kind:special?"claimSpecial":"claimWeekly"})),blocked()||!n));
      body.append(toolbar);for(const t of list)body.append(periodCard(t,s,special));
    }else{
      const isDaily=tab==="daily",list=isDaily?dailyTasks:achievements,toolbar=el("div","researchToolbar");
      if(isDaily){
        const next=(day()+1)*86400000-9*3600000,min=Math.max(0,Math.ceil((next-Date.now())/60000));
        toolbar.append(el("span","researchReset","새 과제까지 "+Math.floor(min/60)+"시간 "+min%60+"분"));
      }else toolbar.append(el("span","researchReset","달성 "+list.filter(t=>s.claimed[t.key]).length+" / "+list.length));
      const n=list.filter(t=>eligible(t,s,isDaily)).length;
      toolbar.append(btn("일괄 수령"+(n?" ("+n+")":""),async()=>claimNotice(await mutate({kind:"claimAll",daily:isDaily})),blocked()||!n));
      body.append(toolbar);
      for(const t of list)body.append(taskCard(t,s,isDaily));
    }
  }
  function open(which){if(busy||cloud?.blocked)return;if(which==="shop")shopQuantity="1";tab=which;$("researchMessage").hidden=true;if(!$("researchPanel").open)$("researchPanel").showModal();render();}
  for(const [id,which] of [["shopOpen","shop"],["bagOpen","bag"],["tasksOpen","daily"],["mailOpen","mail"]])$(id).onclick=()=>open(which);
  $("researchClose").onclick=()=> $("researchPanel").close();
  for(const b of $("researchTabs").children)b.onclick=()=>{tab=b.dataset.tab;render();};
  setInterval(()=>{if(!busy&&!pending&&ready&&online&&current.streak?.day<day())mutate({kind:"init"},true);else if($("researchPanel").open&&["daily","weekly","special"].includes(tab))render();},30000);
  render();
  return {connect,setOnline,render,note,blocked,begin:()=>mutate({kind:"draw"}),retry:()=>mutate({kind:"retry"}),
    throwBall:key=>mutate({kind:"throw",item:key}),
    ballChoices:()=>BALLS.map(key=>({key,name:ITEMS[key].name,bonus:ITEMS[key].bonus,count:key==="basic"?null:qty(current,key),available:key==="basic"||qty(current,key)>0})),
    miss:()=>mutate({kind:"miss"}),
    hasRetry:()=>!blocked()&&qty(current,"retry")>0,
    capture:(id,shiny,region,environment,form=0)=>mutate({kind:"catch",id,shiny,region,environment,form}),
    partner:()=>current.buddy,unsetPartner:()=>mutate({kind:"partner",id:0}),
    setPartner:(id,form,shiny)=>formRecord(save.map[id],id,form)[shiny?"s":"n"]?mutate({kind:"partner",id,form,shiny}):Promise.resolve(null),
    ballName:key=>ITEMS[key]?.name||"몬스터볼",ballIcon:iconPath,
    titles:()=>ready?achievements.filter(t=>current.claimed?.[t.key]&&t.title).map(t=>({key:t.key,name:t.title})):[],
    titleName:k=>achievements.find(t=>t.key===k)?.title||"",
    reduce,normalize,day,ITEMS};
})();
