let save = { map: {}, total: 0, mute: false },
  busy = false;
try {
  const old = JSON.parse(localStorage.pocketV1 || "null");
  if (localStorage.todayKantoV2) save = JSON.parse(localStorage.todayKantoV2);
  else if (old) {
    save.mute = old.mute;
    const r = old.map[108];
    if (r) {
      save.map[108] = r;
      save.total = r.n + r.s;
    }
  }
} catch {}
let cloud = null;
function persist() {
  if (cloud?.active) return cloud.saveSettings();
  try {
    localStorage.todayKantoV2 = JSON.stringify(save);
  } catch {
    $("notice").textContent = "저장 공간이 없어 이번 창에서만 유지돼요.";
  }
}
const SHINY_RATE = 1 / 512;
// Evolution lines. All unlisted species use the regular rate.
const catchRates = new Map();
for (const [percent, ids] of [
  [90, [1, 4, 7, 152, 155, 158]],
  [85, [2, 5, 8, 11, 14, 17, 30, 33, 44, 61, 64, 67, 70, 75, 93, 148]],
  [
    75,
    [
      3, 6, 9, 12, 15, 18, 20, 22, 24, 26, 28, 31, 34, 36, 38, 40, 42, 45, 47,
      49, 51, 53, 55, 57, 59, 62, 65, 68, 71, 73, 76, 78, 80, 82, 85, 87, 89,
      91, 94, 97, 99, 101, 103, 105, 110, 112, 117, 119, 121, 130, 134, 135,
      136,
    ],
  ],
  [70, [113, 115, 123, 124, 125, 126, 127, 131, 133, 137, 143]],
  [65, [138, 139, 140, 141, 142]],
  [60, [149]],
  [50, [144, 145, 146]],
  [85, [153, 156, 159, 180, 188, 247]],
  [75, [154, 157, 160, 162, 164, 166, 168, 169, 171, 176, 178, 181, 182, 184, 186, 189, 192, 195, 199, 205, 208, 210, 212, 217, 219, 221, 224, 229, 230, 232, 233, 237, 242]],
  [70, [185, 196, 197, 198, 200, 201, 202, 203, 206, 207, 211, 213, 214, 215, 222, 225, 226, 227, 234, 235, 236, 238, 239, 240, 241]],
  [60, [248]],
  [50, [243, 244, 245]],
  [40, [150, 151, 249, 250, 251]],
  [90, [252,255,258]], [85,[253,256,259,264,266,268,271,274,281,288,294,305,315,329,333,364,372,375]],
  [75,[254,257,260,262,265,267,269,272,275,277,279,282,284,286,289,291,292,295,297,301,306,308,310,317,319,321,323,326,330,332,334,340,342,344,350,354,356,362,365,367,368]],
  [70,[302,303,311,312,313,314,324,327,335,336,337,338,351,352,357,358,359,369,370]],
  [65,[345,346,347,348]], [60,[373,376]], [50,[377,378,379,380,381]], [40,[382,383,384,385,386]],
]) {
  for (const id of ids) catchRates.set(id, percent);
}
function captureChance(id,shiny,bonus=0){return shiny?100:Math.min(100,(catchRates.get(id)??95)+bonus);}
function captureOutcome(id, shiny, bonus = 0) {
  if (captureChance(id,shiny,bonus)===100 || Math.random() < captureChance(id,shiny,bonus)/100) return 0;
  const roll = Math.random();
  return roll < 0.2 ? 1 : roll < 0.5 ? 2 : 3;
}
const habitatColors = {
  lab: "#387490",
  grove: "#377443",
  sea: "#246a9d",
  volcano: "#a4452d",
  rock: "#89633c",
  highland: "#626fa1",
  power: "#9b7420",
  snow: "#397e96",
  shrine: "#785d9e",
  temple: "#80559e",
  dojo: "#ac5146",
  chem: "#8852a6",
};
const typeColors = {
  노말: "#5e6575",
  격투: "#aa392d",
  비행: "#5066ad",
  독: "#863ca3",
  땅: "#915732",
  바위: "#796334",
  벌레: "#59731b",
  고스트: "#56447c",
  강철: "#50697c",
  불꽃: "#b43b19",
  물: "#1967bc",
  풀: "#257849",
  전기: "#ffd641",
  에스퍼: "#b53265",
  얼음: "#87ebee",
  드래곤: "#484bbb",
  악: "#514943",
  페어리: "#ae407b",
};
function showTypes(container, row) {
  container.replaceChildren();
  for (const type of row?.[5] || []) {
    const tag = document.createElement("span");
    tag.textContent = type;
    tag.style.backgroundColor = typeColors[type];
    if (type === "전기" || type === "얼음") tag.style.color = "#132749";
    container.append(tag);
  }
}
const pad = (n) => String(n).padStart(3, "0"),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  wait = (t) => new Promise((r) => setTimeout(r, t));

let view = "all";
let dexGen = "kanto";
const dexDialog = $("dex");
const dexReader = dexDialog.querySelector(".reader");
const dexPanel = dexDialog.querySelector(".panel");
const dexControls = dexReader.querySelector(".controls");
const dexBezel = dexReader.querySelector(".bezel");
const dexPanelParts = [...dexPanel.children];
const hoennCase = dexDialog.querySelector(".hoennCase");
const hoennDisplay = hoennCase.querySelector(".hoennDisplay");
const hoennConsole = hoennCase.querySelector(".hoennConsole");
let layoutGeneration;

function setDexGeneration(gen) {
  dexGen = dexGenerations[gen] ? gen : "kanto";
  const johto = dexGen === "johto";
  // Hoenn uses two columns rather than the other editions’ five.
  const rowStep = dexGen === "hoenn" ? 2 : 5;
  const padButtons = dexControls.querySelectorAll("[data-step]");
  padButtons[0].dataset.step = -rowStep;
  padButtons[3].dataset.step = rowStep;
  dexDialog.dataset.gen = dexGen;
  dexDialog.setAttribute("aria-label", dexGenerations[dexGen].name);
  $("dexEdition").textContent = dexGenerations[dexGen].label;
  for (const button of document.querySelectorAll("[data-gen-select]"))
    button.setAttribute("aria-pressed", String(button.dataset.genSelect === dexGen));
  // Keep one live set of controls and IDs. Restore the original DOM when
  // switching back to Kanto or Johto, including its original tab order.
  if (layoutGeneration !== dexGen) {
    if (dexGen === "hoenn") {
      const [summary, deck, pager, readouts] = dexPanelParts;
      hoennDisplay.append(dexBezel, summary, deck, readouts);
      hoennConsole.append(dexControls, pager);
      hoennCase.hidden = false;
    } else {
      hoennCase.hidden = true;
      dexReader.append(dexBezel);
      dexPanel.append(...dexPanelParts);
      const controlsHost = johto ? dexPanel : dexReader;
      controlsHost.append(dexControls);
    }
    layoutGeneration = dexGen;
  }
}
const url = (id) => "assets/" + pad(id) + ".webp";
const hits = (d) => {
  const r = save.map[d[0]];
  return r ? r.n + r.s : 0;
};
function thumb(id, rare = false) {
  const hoenn=id>=252, johto=id>=152&&!hoenn;
  const k=hoenn?id-252:johto?id-152:id-1;
  const cols=johto?10:12, rows=hoenn?12:johto?10:13;
  return (
    '<span class="thumb' +
    (rare ? " shiny-thumb" : "") + (hoenn ? " hoenn-thumb" : johto ? " johto-thumb" : "") +
    '" style="background-position:' +
    ((k % cols) * 100) / (cols - 1) +
    "% " +
    (Math.floor(k / cols) * 100) / (rows - 1) +
    '%"></span>'
  );
}
function artwork(d, shiny, form=0) {
  const img = new Image();
  img.alt = d[1];
  img.onerror = () => {
    if (img.isConnected) img.outerHTML = thumb(d[0], shiny);
  };
  if(d[0]>=252){
    if(shiny)img.classList.add("hoenn-shiny");
    hoennArt(d[0],form).then(src=>img.src=src,()=>img.onerror());
  }else if (d[0] >= 152)
    johtoArt(d[0], shiny).then((src) => img.src = src, () => img.onerror());
  else if (shiny)
    shinyArt(d[0]).then((src) => {
      if (src) img.src = src;
      else img.onerror();
    });
  else img.src = url(d[0]);
  return img;
}
let entries = [],
  selected = 0,
  alt = false, selectedForm = 0;
function displayArt(container, d, shiny, form=0) {
  const img = artwork(d, shiny, form);
  container.replaceChildren(img);
  container.classList.toggle("radiant", shiny);
  if (!shiny) return;
  img.addEventListener(
    "load",
    () => {
      if (!container.contains(img)) return;
      const burst = document.createElement("span");
      burst.className = "star-burst";
      burst.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 14; i++) {
        const star = document.createElement("i");
        const angle = (((i * 5) % 14) * Math.PI) / 7 + 0.16;
        const radius = i % 3 === 0 ? 34 : 43;
        star.style.left = 50 + radius * Math.cos(angle) + "%";
        star.style.top = 50 + radius * Math.sin(angle) + "%";
        star.style.width = [12, 6, 9, 5][i % 4] + "%";
        star.style.animationDelay = i * 125 + "ms";
        burst.append(star);
      }
      container.append(burst);
    },
    { once: true },
  );
}
let dexAudio;
function stopDexAudio() {
  dexAudio?.abort();
  dexAudio = null;
}
function hearSelected() {
  stopDexAudio();
  const d = entries[selected];
  if (!$("dex").open || !d || !hits(d)) return;
  dexAudio = new AbortController();
  soundBank.cry(soundBank.prepareCry(d[0]), dexAudio.signal);
}
$("dex").addEventListener("close", stopDexAudio);
function portrait() {
  const d = entries[selected],
    r = d && save.map[d[0]];
  const fr=d?formRecord(r,d[0],selectedForm):{n:0,s:0}, owned=!!(fr.n||fr.s);
  if(owned&&!fr[alt?"s":"n"])alt=!!fr.s;
  const activeRow=d?formRow(d,selectedForm):null;
  $("serial").textContent = d ? "No. " + pad(d[0]) : "No. ---";
  $("variant").textContent = !owned ? "미등록" : alt ? "이로치" : "일반";
  $("variant").setAttribute(
    "aria-label",
    $("variant").textContent + (fr.n && fr.s ? " · 색상 전환" : ""),
  );
  $("portrait").replaceChildren();
  $("portrait").classList.remove("radiant");
  if(owned)displayArt($("portrait"),d,alt,selectedForm);
  else if(d&&formsOf(d[0]).length>1)displayArt($("portrait"),d,false,selectedForm);
  else if(d)$("portrait").innerHTML=thumb(d[0]);
  $("portrait").classList.toggle("locked",!owned);
  const formList=$("dexForms");formList.replaceChildren();
  formList.hidden=!d||formsOf(d[0]).length<2;
  if(!formList.hidden){
    const list=formsOf(d[0]),n=list.filter((_,i)=>{const f=formRecord(r,d[0],i);return f.n||f.s}).length;
    const heading=document.createElement("strong");heading.textContent="폼 수집 "+n+" / "+list.length;formList.append(heading);
    const buttons=document.createElement("div");buttons.className="formChoices";formList.append(buttons);
    list.forEach((f,i)=>{
      const b=document.createElement("button"),rec=formRecord(r,d[0],i),got=!!(rec.n||rec.s);
      b.type="button";b.className="formChoice";b.dataset.owned=String(got);b.setAttribute("aria-pressed",String(i===selectedForm));
      const title=document.createElement("span");title.textContent=f.name;
      const status=document.createElement("small");status.textContent=got?("일반 "+rec.n+" · ✦ "+rec.s):"미수집";
      b.append(title,status);b.onclick=()=>{selectedForm=i;alt=!!rec.s;portrait();};buttons.append(b);
    });
  }
  $("setPartner").hidden=!owned;$("setPartner").disabled=!owned||typeof research==="undefined"||research.blocked();
  if(owned&&typeof research!=="undefined"){
    const b=research.partner(),same=b?.id===d[0]&&b.form===selectedForm&&b.shiny===alt;
    $("setPartner").textContent=same?"파트너 해제":"파트너로 설정";
    $("setPartner").onclick=async()=>{if(await (same?research.unsetPartner():research.setPartner(d[0],selectedForm,alt))){research.note(same?"파트너 해제":d[1]+" 파트너 설정 완료");portrait();}};
  }
  $("species").textContent = r ? d[1] : "???";
  showTypes($("dexTypes"), r ? activeRow : null);
  $("kind").textContent = r ? d[2] : "";
  const locations = habitats(d);
  const time = d ? activityPhase(d[0]) : "any";
  const activity = time === "day" ? "낮 전용" : time === "night" ? "밤 전용" : "";
  $("habitatLabel").textContent = activity
    ? activity + (locations.length ? " / UP 지역" : "")
    : locations.length ? "확률 UP 지역" : "출몰 지역";
  $("habitatLabel").classList.toggle("time-limited", !!activity);
  $("habitatLabel").dataset.phase = time;
  $("habitat").title = (activity ? activity + " (" + (time === "day" ? DAY_HOURS : NIGHT_HOURS) + ", 한국시간). " : "") +
    "모든 지역에서 출몰하며, 표시된 지역에서는 등장 가중치가 높아집니다.";
  $("habitat").classList.toggle("all-regions", locations.length > 4);
  $("dex")
    .querySelector(".reader")
    .classList.toggle("many-habitats", locations.length > 4);
  $("habitatNames").replaceChildren();
  for (const region of locations) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "habitatButton";
    button.dataset.region = region.id;
    button.textContent = region.name;
    button.setAttribute("aria-label", region.name + " (등장 확률 UP) 이동");
    button.style.setProperty("--habitat-color", habitatColors[region.id]);
    button.onclick = () => {
      if (busy) return;
      selectRegion(region.id);
      $("dex").close();
    };
    $("habitatNames").append(button);
  }
  if (!locations.length) {
    $("habitatNames").textContent = !d ? "—" : d[0] === 132 ? "전 지역 위장 출몰" : "전 지역 동일";
  }
  $("metrics").textContent = r
    ? d[3] + " m  /  " + d[4] + " kg"
    : "— m  /  — kg";
  const caughtTimes = $("caughtTimes");
  caughtTimes.replaceChildren();
  if (r) {
    const normalCount = document.createElement("span");
    normalCount.textContent = "포획 " + hits(d) + "회";
    const divider = document.createElement("span");
    divider.className = "centerDot";
    divider.setAttribute("aria-hidden", "true");
    const shinyCount = document.createElement("span");
    shinyCount.textContent = "이로치 " + r.s;
    caughtTimes.append(normalCount, divider, shinyCount);
  } else {
    caughtTimes.textContent = "미수집";
  }
  const canSwitch = !!(fr.n && fr.s);
  const image = $("portrait");
  image.disabled = !owned;
  $("variant").disabled = !canSwitch;
  image.setAttribute(
    "aria-label",
    owned
      ? d[1] +
          " " +
          $("variant").textContent +
          (canSwitch
            ? alt
              ? " · 일반 보기"
              : " · 이로치 보기"
            : " · 울음소리 듣기")
      : "미등록",
  );
  $("variant").setAttribute("aria-pressed", String(alt));
}
function page() {
  stopDexAudio();
  const first = Math.floor(selected / 10) * 10,
    total = Math.ceil(entries.length / 10);
  $("page").textContent =
    String(total ? first / 10 + 1 : 0).padStart(2, "0") +
    " / " +
    String(total).padStart(2, "0");
  $("prev").disabled = $("next").disabled = total < 2;
  $("first").disabled = first === 0;
  $("last").disabled = first + 10 >= entries.length;
  document
    .querySelectorAll("[data-step]")
    .forEach((b) => (b.disabled = entries.length < 2));
  $("grid").replaceChildren();
  for (let i = first; i < first + 10; i++) {
    const d = entries[i],
      b = document.createElement("button");
    b.disabled = !d;
    if (d) {
      const r = save.map[d[0]];
      b.className = !r ? "locked" : r.s ? "rare" : "got";
      b.setAttribute("aria-label", pad(d[0]) + " " + (r ? d[1] : "미등록"));
      b.setAttribute("aria-pressed", String(i === selected));
      b.innerHTML = thumb(d[0], r?.s) + (r?.s ? "✦ " : "") + pad(d[0]);
      b.onclick = () => choose(i);
    }
    $("grid").append(b);
  }
  portrait();
}
function selectDexForm(d){
  selectedForm=0;alt=false;if(!d)return;
  const r=save.map[d[0]],list=formsOf(d[0]);
  const found=list.findIndex((_,i)=>{const f=formRecord(r,d[0],i);return view==="shiny"?f.s:f.n||f.s;});
  if(found>=0)selectedForm=found;
  alt=!!formRecord(r,d[0],selectedForm).s;
}
function choose(i, playCry = true) {
  if (!entries.length) return;
  selected = (i + entries.length) % entries.length;
  selectDexForm(entries[selected]);
  page();
  if (playCry) hearSelected();
}
function flip(by) {
  const pages = Math.ceil(entries.length / 10);
  if (pages)
    choose(((Math.floor(selected / 10) + by + pages) % pages) * 10, false);
}
$("first").onclick = () => choose(0, false);
$("last").onclick = () =>
  choose(Math.floor((entries.length - 1) / 10) * 10, false);
$("prev").onclick = () => flip(-1);
$("next").onclick = () => flip(1);
$("portrait").onclick = () => {
  if (!$("variant").disabled) {
    alt = !alt;
    portrait();
  }
  hearSelected();
};
$("variant").onclick = () => {
  if ($("variant").disabled) return;
  alt = !alt;
  portrait();
};
for (const b of document.querySelectorAll("[data-step]"))
  b.onclick = () => choose(selected + Number(b.dataset.step));
$("dex").addEventListener("keydown", (e) => {
  const rowStep = dexGen === "hoenn" ? 2 : 5;
  const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -rowStep, ArrowDown: rowStep }[
    e.key
  ];
  if (delta) {
    e.preventDefault();
    soundBank.play("click");
    choose(selected + delta);
  }
  if (e.key === "PageDown" || e.key === "PageUp") {
    e.preventDefault();
    soundBank.play("click");
    flip(e.key === "PageDown" ? 1 : -1);
  }
});

function render(target) {
  setDexGeneration(dexGen);
  const roster = generationRows(dexGen), size = roster.length;
  const caught = roster.filter(hits),
    rare = caught.filter((d) => save.map[d[0]].s),
    n = caught.length;
  $("completion").max = $("spark").max = size;
  $("completion").value = n;
  $("spark").value = rare.length;
  $("owned").innerHTML = n + "<small> / " + size + "</small>";
  $("shiny").innerHTML = rare.length + "<small> / " + size + "</small>";
  $("profileAttempts").textContent = Number(save.total || 0).toLocaleString("ko-KR") + "회";
  const completedCount = view === "shiny" ? rare.length : n;
  const complete = size > 0 && completedCount === size;
  const percent = "완성도 " + ((100 * completedCount) / size).toFixed(1);
  const readout = $("percent");
  readout.classList.toggle("is-complete", complete);
  if (complete) {
    const suffix = document.createElement("b");
    suffix.className = "completeSuffix";
    suffix.textContent = "%";
    readout.replaceChildren(document.createTextNode("100"), suffix, document.createTextNode(" 완성!"));
    readout.setAttribute("aria-label", "100% 완성!");
  } else {
    readout.textContent = percent;
    readout.setAttribute("aria-label", percent + "%");
  }
  $("scope").textContent = dexGenerations[dexGen].name;
  for (const btn of document.querySelectorAll("[data-view]"))
    btn.setAttribute("aria-pressed", btn.dataset.view === view);
  entries = view === "shiny" ? rare : roster;
  $("notice").textContent = entries.length
    ? ""
    : view === "shiny"
      ? "아직 이로치를 만나지 못했어요."
      : "첫 레버를 당겨 보세요!";
  selected = Math.max(
    0,
    entries.findIndex((d) => d[0] === target),
  );
  selectDexForm(entries[selected]);
  if ($("dex").open) page();
}
for (const btn of document.querySelectorAll("[data-view]"))
  btn.onclick = () => {
    view = btn.dataset.view;
    render();
  };
for (const button of document.querySelectorAll("[data-gen-select]"))
  button.onclick = () => {
    if (button.dataset.genSelect === dexGen) return;
    view = "all";
    setDexGeneration(button.dataset.genSelect);
    render();
    dexDialog.scrollTop = 0;
  };

// v0.9 persisted its default even if the player never touched the slider.
if (!save.mixVersion) {
  if (save.musicLevel === 35) save.musicLevel = 75;
  save.mixVersion = 1;
}
function syncMix() {
  for (const [key, id, fallback] of [
    ["musicLevel", "musicValue", 75],
    ["fxLevel", "fxValue", 75],
  ]) {
    if (!Number.isFinite(save[key])) save[key] = fallback;
    $(key).value = save[key];
    $(id).textContent = save[key] + "%";
  }
  $("silence").textContent = save.mute ? "음소거 해제" : "전체 음소거";
  $("silence").setAttribute("aria-pressed", String(save.mute));
  soundBank.setLevels(save.musicLevel / 100, save.fxLevel / 100, save.mute);
}
$("sound").onclick = () => $("mix").showModal();
$("mixClose").onclick = $("mixDone").onclick = () => $("mix").close();
$("silence").onclick = () => {
  save.mute = !save.mute;
  syncMix();
  persist();
  soundBank.unlock();
};
for (const key of ["musicLevel", "fxLevel"]) {
  $(key).oninput = () => {
    save[key] = Number($(key).value);
    if (save[key] > 0) save.mute = false;
    syncMix();
    soundBank.unlock();
    persist();
  };
}
$("fxLevel").onchange = () => soundBank.play("click");
function openDex(target, form, shiny) {
  if (busy) return;
  $("result").close();
  view = "all";
  if (target) setDexGeneration(generationOf(target));
  if (!$("dex").open) $("dex").showModal();
  render(target || save.recent?.find((id) => generationOf(id) === dexGen));
  if(target&&validForm(target,form)){selectedForm=form;alt=typeof shiny==="boolean"?shiny:!!formRecord(save.map[target],target,form).s;portrait();}
  dexDialog.scrollTop = 0;
}
$("book").onclick = () => openDex();
function show(d, s, live, encounter = false, form=0) {
  $("researchReward").hidden = $("captureStatus").hidden = $("retryCapture").hidden = $("ballPicker").hidden = $("discoveryStatus").hidden = true;
  $("bottom").hidden = false;
  $("escapeText").hidden = true;
  $("screen").classList.remove("escaped");
  $("other").hidden = false;
  $("award").hidden = true;
  $("badge").hidden = !s;

  $("dex").close();
  let r = save.map[d[0]], fr=formRecord(r,d[0],form);
  if (encounter) {
    const discovery = $("discoveryStatus");
    // Distinguish a first shiny encounter even if the regular form is already registered.
    const registered = s ? fr.s>0 : fr.n+fr.s>0;
    discovery.textContent = registered ? "도감 등록" : r&&formsOf(d[0]).length>1 ? "신규 폼 발견!" : "신규 발견!";
    discovery.dataset.registration = registered ? "registered" : "new";
    discovery.hidden = false;
  }
  $("titleText").textContent = "No. " + pad(d[0]) + "  " + d[1]+(formsOf(d[0]).length>1?" · "+formsOf(d[0])[form].name:"");
  $("badge").textContent = s ? "✦ 이로치" : "일반";
  $("art").classList.toggle("revealing", s);
  displayArt($("art"), d, s, form);
  $("stats").innerHTML =
    '<div class="types" aria-label="타입"></div><b>분류</b>';
  showTypes($("stats").firstChild, formRow(d,form));
  $("stats").append(d[2]);
  for (let [k, v] of [
    ["키", d[3] + " m"],
    ["몸무게", d[4] + " kg"],
  ]) {
    let a = document.createElement("b"),
      b = document.createElement("strong");
    a.textContent = k;
    b.textContent = v;
    $("stats").append(a, b);
  }
  if (!$("result").open) $("result").showModal();
  $("other").disabled = $("action").disabled = live;
  $("other").textContent = live ? "발견!" : "도감 보기";
  $("other").onclick = () => openDex(d[0]);
  $("action").textContent = live
    ? "포획 준비 중"
    : fr.s && fr.n
      ? s
        ? "일반 보기"
        : "이로치 보기"
      : "닫기";
  $("action").onclick = () => {
    if (fr.s && fr.n) show(d, !s, false, false, form);
    else $("result").close();
  };
}
$("result").oncancel = (e) => {
  if (busy) e.preventDefault();
};
// The encounter is already determined. Only the ball selected here is consumed.
function chooseEncounterBall(id,shiny,retrying = false){
  const picker=$("ballPicker"),buttons=[...picker.querySelectorAll("[data-ball]")],error=$("ballPickError");
  let selecting=false;
  $("ballPickerTitle").textContent=retrying?"재도전 · 볼 선택 (포획 확률)":"볼 선택 (포획 확률)";
  picker.hidden=false;error.hidden=true;$("bottom").hidden=true;
  function refresh(){
    for(const button of buttons){
      const entry=research.ballChoices().find(b=>b.key===button.dataset.ball);
      const chance=captureChance(id,shiny,entry.bonus),stock=entry.count===null?"무제한":"보유 "+entry.count.toLocaleString("ko-KR")+"개";
      const label=entry.name+" · 포획 확률 "+chance+"% · "+stock;
      button.querySelector(".ballName").textContent=entry.name;
      button.querySelector(".ballStock").textContent=stock;
      button.querySelector(".ballChance").textContent=chance+"%";
      button.title=label;
      button.setAttribute("aria-label",label);
      button.disabled=selecting||research.blocked()||!entry.available;
      button.classList.toggle("unavailable",!entry.available);
    }
  }
  return new Promise(resolve=>{
    document.addEventListener("researchchange",refresh);
    for(const button of buttons)button.onclick=async()=>{
      if(selecting||button.disabled)return;
      selecting=true;error.hidden=true;refresh();
      const chosen=await research.throwBall(button.dataset.ball);
      if(!chosen){
        selecting=false;refresh();error.textContent="볼 보유량이나 연결 상태를 확인해 주세요.";error.hidden=false;return;
      }
      document.removeEventListener("researchchange",refresh);
      for(const b of buttons)b.onclick=null;
      picker.hidden=true;$("bottom").hidden=false;
      resolve(chosen);
    };
    refresh();
  });
}
function showResearchOutcome(success,reward){
  const status=$("captureStatus"),rp=$("researchReward");
  status.textContent=success?"포획 성공!":"포획 실패";
  status.dataset.outcome=success?"success":"failure";
  status.hidden=false;
  $("discoveryStatus").hidden=true;
  if(reward){
    const coin=document.createElement("span");
    coin.className="rpIcon";
    coin.textContent="R";
    coin.setAttribute("aria-hidden","true");
    rp.replaceChildren(document.createTextNode("+ "+reward.toLocaleString("ko-KR")),coin);
    rp.setAttribute("aria-label","연구 포인트 "+reward.toLocaleString("ko-KR")+" 획득");
  }else{
    rp.textContent="RP 저장 실패";
    rp.removeAttribute("aria-label");
  }
  rp.classList.toggle("saveError",!reward);
  rp.hidden=false;
}
// Skipping shortens the animation without rerolling the outcome.
async function captureAnimation(shakes) {
  const skip = $("skip");
  const controller = new AbortController();
  let timer, animation;
  const pause = (ms) =>
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(true), ms);
      skip.onclick = () => {
        clearTimeout(timer);
        resolve(false);
      };
    });
  skip.hidden = false;
  try {
    if (!(await pause(480))) return true;
    for (let i = 0; i < shakes; i++) {
      soundBank.play("shake", controller.signal);
      animation = $("catch").animate(
        [
          { transform: "translateX(0) rotate(0deg)" },
          { transform: "translateX(-14%) rotate(-24deg)", offset: 0.24 },
          { transform: "translateX(13%) rotate(21deg)", offset: 0.58 },
          { transform: "translateX(0) rotate(0deg)" },
        ],
        { duration: 745, easing: "ease-in-out" },
      );
      if (!(await pause(850))) return true;
    }
  } finally {
    skip.hidden = true;
    skip.onclick = null;
    controller.abort();
    animation?.cancel();
  }
}
async function escapeBall(shakes, call, skipped, preview, retried = false) {
  $("screen").classList.remove("capture");
  $("other").hidden = true;
  $("action").textContent = "확인";
  const text = $("escapeText");
  const message = [
    "",
    "앗!\n포켓몬이 볼에서 튀어나왔다!",
    "아쉽다!\n잡은 줄 알았는데!",
    "아깝다!\n조금만 더 하면 됐는데!",
  ][shakes];
  const animate =
    !skipped && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animate) {
    $("screen").classList.add("escaped");
    soundBank.cry(call);
    await wait(330);
  }
  text.textContent = "";
  text.hidden = false;
  if (animate) {
    for (const char of message) {
      text.textContent += char;
      await wait(char === "\n" ? 125 : 38);
    }
  } else text.textContent = message;
  if (!preview && !retried && research.hasRetry()) {
    const retry = $("retryCapture"), action = $("action");
    retry.hidden = false; retry.disabled = action.disabled = false;
    action.textContent = "포획 종료";
    const again = await new Promise(resolve => {
      action.onclick = () => resolve(false);
      retry.onclick = async () => {
        retry.disabled = action.disabled = true;
        if (await research.retry()) resolve(true);
        else { retry.disabled = action.disabled = false; }
      };
    });
    retry.hidden = true; retry.onclick = null; action.onclick = null; action.disabled = true;
    if (again) { text.hidden = true; $("screen").classList.remove("escaped"); return true; }
  }
  if (!preview) {
    $("action").textContent = "등록 중…";
    $("action").disabled = true;
    const reward = await research.miss();
    showResearchOutcome(false,reward);
    save.total++;
    save.misses = (save.misses || 0) + 1;
    if (cloud?.active) cloud.record(0, false);
    else persist();
    render();
  }
  if (preview) {
    $("other").hidden = $("other").disabled = false;
    $("other").textContent = "다시 보기";
    $("other").onclick = () => spin("escape");
  }
  $("action").textContent = "확인";
  $("action").onclick = () => $("result").close();
  background.disabled = false;
  $("action").disabled = busy = false;
  $("action").focus({ preventScroll: true });
}
async function revealDitto(target, shiny) {
  const call = soundBank.prepareCry(target[0]);
  if (shiny) shinyArt(target[0]);
  else new Image().src = url(target[0]);
  $("action").textContent = "포획 성공!";
  await wait(550);
  $("mystery").hidden = false;
  await wait(1150);
  $("mystery").hidden = true;
  show(target, shiny, true);
  $("screen").classList.remove("capture");
  $("screen").classList.add("transformed");
  $("other").textContent = "메타몽이었다!";
  $("action").textContent = "포획 성공!";
  soundBank.cry(call);
  await wait(750);
  $("screen").classList.remove("transformed");
  $("art").classList.remove("revealing");
}
async function spin(preview = false) {
  if (busy || $("dex").open || $("account").open || $("researchPanel").open || $("updateNotice")?.open) return;
  if (!preview && cloud?.blocked) {
    $("profile").click();
    return;
  }
  busy = true;
  background.disabled = true;
  let equipment = {incenseType:null, charm:false};
  if (!preview) {
    equipment = await research.begin();
    if (!equipment) { busy = false; background.disabled = false; return; }
  }
  const encounterRegion = background.value, encounterEnvironment=worldConditions(encounterRegion);
  $("machine").classList.add("running");
  $("result").close();

  $("machine").classList.add("pull");
  soundBank.unlock();
  soundBank.play("lever");
  const { target, shown: d } =
    preview === "escape"
      ? { target: data[146], shown: data[146] }
      : preview
        ? { target: data[131], shown: data[24] }
        : drawEncounter(encounterRegion, Math.random, encounterEnvironment, equipment.incenseType);
  const shownForm=preview?0:chooseForm(d[0]), targetForm=target===d?shownForm:0;
  const s = !preview && Math.random() < (equipment.charm ? 1/256 : SHINY_RATE),
    num = pad(d[0]),
    slots = [...document.querySelectorAll(".slot")];
  const call = soundBank.prepareCry(d[0]);
  if(d[0]>=252)hoennArt(d[0],shownForm).catch(()=>{});
  else if (d[0] >= 152) johtoArt(d[0], s).catch(() => {});
  else if (s) shinyArt(d[0]);
  else new Image().src = url(d[0]);
  let timers = slots.map((el) => {
    el.classList.add("rolling");
    return setInterval(
      () => (el.firstChild.textContent = Math.floor(Math.random() * 10)),
      79,
    );
  });
  await wait(360);
  $("machine").classList.remove("pull");
  for (let i = 2; i >= 0; i--) {
    await wait(480);
    clearInterval(timers[i]);
    slots[i].classList.remove("rolling");
    slots[i].firstChild.textContent = num[i];
    soundBank.play("register");
  }

  $("machine").classList.remove("running");
  await wait(420);
  show(d, s, true, !preview, shownForm);
  let failure;
  if (preview) {
    $("catch").querySelector("img").src = "assets/items/basic.webp";
    const duration = await soundBank.cry(call);
    await wait(Math.max(1450, duration + 80));
    failure=preview==="escape"?3:0;
  } else {
    // Display choices immediately while the encounter cry plays.
    soundBank.cry(call);
    const selectedBall=await chooseEncounterBall(d[0],s);
    $("catch").querySelector("img").src=research.ballIcon(selectedBall.ball);
    failure=selectedBall.ball==="master"?0:captureOutcome(d[0],s,selectedBall.bonus);
  }
  $("art").classList.remove("revealing");
  $("screen").classList.add("capture");
  $("action").textContent = "포획 중…";
  const skipped = await captureAnimation(failure || 3);
  if (failure) {
    const retry = await escapeBall(failure, call, skipped, preview);
    if (!retry) return;
    // Re-attempt the same encounter once, choosing and consuming another ball.
    const retryBall = await chooseEncounterBall(d[0],s,true);
    $("catch").querySelector("img").src = research.ballIcon(retryBall.ball);
    $("screen").classList.add("capture");
    $("action").textContent = "포획 중…";
    failure = retryBall.ball === "master" ? 0 : captureOutcome(d[0], s, retryBall.bonus);
    const retrySkipped = await captureAnimation(failure || 3);
    if(failure) return escapeBall(failure,call,retrySkipped,preview,true);
  }
  soundBank.play("catch");
  if (target !== d) await revealDitto(target, s);
  if (preview) {
    background.disabled = false;
    $("other").disabled = $("action").disabled = busy = false;
    $("other").textContent = "게임으로";
    $("other").onclick = () => $("result").close();
    $("action").textContent = "다시 보기";
    $("action").onclick = () => spin(true);
    $("badge").hidden = false;
    $("badge").textContent = "미리보기";
    return;
  }
  $("action").textContent = "등록 중…";
  const reward = await research.capture(target[0],s,encounterRegion,encounterEnvironment,targetForm);
  let r = (save.map[target[0]] ??= { n: 0, s: 0 }),
    fresh = !r.n && !r.s, oldForm=formRecord(r,target[0],targetForm), newForm=!oldForm.n&&!oldForm.s;
  r[s ? "s" : "n"]++;
  if(targetForm){const f=((r.forms??={})[targetForm]??={n:0,s:0});f[s?"s":"n"]++;}
  save.total++;
  save.recent = [
    target[0],
    ...(save.recent || []).filter((id) => id !== target[0]),
  ].slice(0, 12);
  if (cloud?.active) cloud.record(target[0], s, targetForm);
  else persist();
  render();
  research.render();
  $("screen").classList.remove("capture");
  $("badge").hidden = !s;
  $("badge").textContent = "✦ 이로치";
  showResearchOutcome(true,reward);
  if (fresh) {
    const gen = generationOf(target[0]), roster = generationRows(gen);
    const count = roster.filter(hits).length, name = dexGenerations[gen].name;
    $("registered").textContent =
      count === roster.length ? name + " 완성!" : name + "  " + count + " / " + roster.length;
    $("award").querySelector("strong").textContent="신규 등록!";
    $("award").hidden = false;
  }else if(newForm&&formsOf(target[0]).length>1){
    $("award").querySelector("strong").textContent="신규 폼 등록!";
    $("registered").textContent=formsOf(target[0])[targetForm].name;
    $("award").hidden=false;
  }
  background.disabled = false;
  $("other").hidden = false;
  $("other").disabled = $("action").disabled = busy = false;
  $("other").textContent = "도감 보기";
  $("other").onclick = () => openDex(target[0],targetForm);
  $("action").textContent = "확인";
  $("action").onclick = () => $("result").close();
}
$("lever").onclick = () => spin();
document.addEventListener("keydown", (e) => {
  if (
    e.code === "Space" &&
    !$("account").open &&
    !$("mix").open &&
    !$("dex").open &&
    !$("result").open &&
    !$("researchPanel").open &&
    !$("updateNotice")?.open &&
    e.target.tagName !== "SELECT" &&
    !e.repeat
  ) {
    e.preventDefault();
    if (!busy) $("lever").click();
  }
});
render();
syncMix();
soundBank.unlock();

const background = $("background");
background.replaceChildren(
  ...regions.map((region) => new Option(region.name, region.id)),
);
const worldMain = document.querySelector("main");
const weatherFx = $("weatherFx");
const weatherParticles = weatherFx.querySelector(".weatherParticles");
let lastEnvironmentKey = "", weatherChangeAt = null;
function buildWeatherParticles(weather) {
  const count = {rain:76, thunder:90, snow:48, wind:22}[weather] || 0;
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const particle = document.createElement("i");
    const h = worldHash(weather + ":" + i);
    particle.style.setProperty("--x", h % 102 + "%");
    particle.style.setProperty("--y", (h >>> 8) % 100 + "%");
    particle.style.setProperty("--size", (2 + ((h >>> 16) % 4)) + "px");
    const duration = weather === "snow" ? 5 + h % 5 : weather === "wind" ? 2 + h % 4 : .65 + (h % 60) / 100;
    particle.style.setProperty("--duration", duration + "s");
    particle.style.setProperty("--delay", -(h % 100) / 100 * duration + "s");
    nodes.push(particle);
  }
  weatherParticles.replaceChildren(...nodes);
}
function refreshEnvironment(now = Date.now()) {
  const regionId = normalizeRegion(background.value);
  const current = worldConditions(regionId, now);
  const kind = weatherKinds[current.weather];
  const key = regionId + ":" + current.phase + ":" + current.weather + ":" + current.slot;
  if (lastEnvironmentKey !== key) {
    lastEnvironmentKey = key;
    worldMain.dataset.phase = current.phase;
    if (worldMain.dataset.weather !== current.weather) {
      worldMain.dataset.weather = current.weather;
      buildWeatherParticles(current.weather);
    }
    const timeChip = $("timeStatus"), weatherChip = $("weatherStatus");
    const day = current.phase === "day";
    timeChip.querySelector(".envIcon").textContent = day ? "☀" : "☾";
    timeChip.querySelector(".envName").textContent = day ? "낮" : "밤";
    timeChip.dataset.phase = current.phase;
    $("timePeriod").textContent = day ? "낮" : "밤";
    $("timeRange").textContent = day ? DAY_HOURS : NIGHT_HOURS;
    $("timeDescription").textContent = day ? "낮 전용 포켓몬 등장" : "밤 전용 포켓몬 등장";
    weatherChip.querySelector(".envIcon").textContent =
      !day && current.weather === "clear" ? "✦" :
      !day && current.weather === "partly" ? "☁" : kind.icon;
    weatherChip.querySelector(".envName").textContent = kind.name;
    weatherChip.dataset.weather = current.weather;
    showTypes($("weatherBoostTypes"), [0, "", "", 0, 0, kind.types]);
    weatherChangeAt = nextWeatherChange(regionId, current.slot, current.weather);
  }
  const remaining = weatherCountdown(weatherChangeAt, now);
  if ($("weatherRemaining").textContent !== remaining)
    $("weatherRemaining").textContent = remaining;
  return current;
}
const envButtons = [$("timeStatus"), $("weatherStatus")];
function closeEnvTips(except) {
  for (const button of envButtons)
    if (button !== except) button.setAttribute("aria-expanded", "false");
}
for (const button of envButtons) {
  button.addEventListener("click", () => {
    const open = button.getAttribute("aria-expanded") === "true";
    closeEnvTips(button);
    button.setAttribute("aria-expanded", String(!open));
  });
}
document.addEventListener("pointerdown", event => {
  if (!event.target.closest(".envControl")) closeEnvTips();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeEnvTips();
});
setInterval(() => refreshEnvironment(), 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshEnvironment();
});
window.addEventListener("focus", () => refreshEnvironment());

function applyBackground() {
  const region = regionById[normalizeRegion(background.value)];
  const main = document.querySelector("main");
  main.classList.toggle("lab", region.id === "lab");
  main.classList.toggle("adventure", region.id !== "lab");
  if (region.id === "lab") main.style.removeProperty("--region-image");
  else
    main.style.setProperty(
      "--region-image",
      "url(assets/regions/" + region.id + ".webp)",
    );
  main.dataset.region = region.id;
  const tags = $("regionTypes");
  showTypes(tags, [0, "", "", 0, 0, region.types]);
  for (const tag of tags.children) {
    tag.classList.add("region-boost");
    const boost = document.createElement("b");
    boost.textContent = "UP";
    tag.title = tag.textContent + " 타입 등장 가중치 2배";
    tag.append(boost);
  }
  const all = document.createElement("span");
  all.textContent = "전체 타입";
  all.className = "all-types";
  tags.append(all);
  closeEnvTips();
  refreshEnvironment();
}
background.value = normalizeRegion(save.background);
save.background = background.value;
applyBackground();
function selectRegion(id) {
  if (busy) {
    background.value = normalizeRegion(save.background);
    return;
  }
  background.value = normalizeRegion(id);
  save.background = background.value;
  applyBackground();
  persist();
  background.blur();
}
background.onchange = () => selectRegion(background.value);

// Replay the real reveal without entering the capture or save flow.
if (new URLSearchParams(location.search).get("preview") === "shiny") {
  const sample = data[5];
  let voice;
  show(sample, true, false);
  $("badge").textContent = "✦ 이로치 미리보기";
  $("other").textContent = "게임으로";
  $("other").onclick = () => $("result").close();
  $("action").textContent = "다시 보기";
  $("action").onclick = () => {
    voice?.abort();
    voice = new AbortController();
    displayArt($("art"), sample, true);
    soundBank.cry(soundBank.prepareCry(sample[0]), voice.signal);
  };
  $("result").addEventListener(
    "close",
    () => {
      voice?.abort();
      const here = new URL(location.href);
      here.searchParams.delete("preview");
      history.replaceState(null, "", here);
    },
    { once: true },
  );
}

const demo = new URLSearchParams(location.search).get("preview");
if (demo === "ditto" || demo === "escape") {
  const link = new URL(location.href);
  link.searchParams.delete("preview");
  history.replaceState(null, "", link);
  spin(demo === "escape" ? "escape" : true);
}
