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
function persist() {
  try {
    localStorage.todayKantoV2 = JSON.stringify(save);
  } catch {
    $("notice").textContent = "저장 공간이 없어 이번 창에서만 유지돼요.";
  }
}
const SHINY_RATE = 1 / 512;
// Two tickets per regular species, one each for Mewtwo and Mew.
const tickets = data.flatMap((row) =>
  row[0] === 150 || row[0] === 151 ? [row] : [row, row],
);
const pad = (n) => String(n).padStart(3, "0"),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  wait = (t) => new Promise((r) => setTimeout(r, t));

let view = "all";
const url = (id) => "assets/" + pad(id) + ".webp";
const hits = (d) => {
  const r = save.map[d[0]];
  return r ? r.n + r.s : 0;
};
function thumb(id, rare = false) {
  const k = id - 1;
  return (
    '<span class="thumb' +
    (rare ? " shiny-thumb" : "") +
    '" style="background-position:' +
    ((k % 12) * 100) / 11 +
    "% " +
    (Math.floor(k / 12) * 100) / 12 +
    '%"></span>'
  );
}
function artwork(d, shiny) {
  const img = new Image();
  img.alt = d[1];
  img.onerror = () => {
    if (img.isConnected) img.outerHTML = thumb(d[0], shiny);
  };
  if (shiny)
    shinyArt(d[0]).then((src) => {
      if (src) img.src = src;
      else img.onerror();
    });
  else img.src = url(d[0]);
  return img;
}
let entries = [],
  selected = 0,
  alt = false;
function displayArt(container, d, shiny) {
  const img = artwork(d, shiny);
  container.replaceChildren(img);
  container.classList.toggle("radiant", shiny);
  if (!shiny) return;
  img.addEventListener(
    "load",
    () => {
      if (!container.contains(img)) return;
      if (container === $("art")) {
        const glow = document.createElement("span");
        glow.className = "reveal-glow";
        glow.setAttribute("aria-hidden", "true");
        glow.onanimationend = () => glow.remove();
        container.append(glow);
      }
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
  $("serial").textContent = d ? "No. " + pad(d[0]) : "No. ---";
  $("variant").textContent = !r ? "미등록" : alt ? "이로치" : "일반";
  $("variant").setAttribute(
    "aria-label",
    $("variant").textContent + (r?.n && r?.s ? " · 색상 전환" : ""),
  );
  $("portrait").replaceChildren();
  $("portrait").classList.remove("radiant");
  if (r) {
    displayArt($("portrait"), d, alt);
  } else if (d) $("portrait").innerHTML = thumb(d[0]);
  $("portrait").classList.toggle("locked", !r);
  $("species").textContent = r ? d[1] : "???";
  $("kind").textContent = r ? d[2] : "";
  $("metrics").textContent = r
    ? d[3] + " m  /  " + d[4] + " kg"
    : "— m  /  — kg";
  $("caughtTimes").textContent = r
    ? "포획 " + hits(d) + "회 · 이로치 " + r.s
    : "미수집";
  const canSwitch = !!(r?.n && r?.s);
  const image = $("portrait");
  image.disabled = !r;
  $("variant").disabled = !canSwitch;
  image.setAttribute(
    "aria-label",
    r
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
function choose(i, playCry = true) {
  if (!entries.length) return;
  selected = (i + entries.length) % entries.length;
  alt = !!save.map[entries[selected][0]]?.s;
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
  const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[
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
  const caught = data.filter(hits),
    rare = caught.filter((d) => save.map[d[0]].s),
    n = caught.length;
  $("completion").value = n;
  $("spark").value = rare.length;
  $("owned").innerHTML = n + "<small> / 151</small>";
  $("shiny").innerHTML = rare.length + "<small>종</small>";
  $("draws").innerHTML = save.total.toLocaleString() + "<small>회</small>";
  const percent = "완성도 " + ((100 * n) / 151).toFixed(1);
  $("percent").textContent = percent;
  $("percent").setAttribute("aria-label", percent + "%");
  $("scope").textContent = "관동도감";
  for (const btn of document.querySelectorAll("[data-view]"))
    btn.setAttribute("aria-pressed", btn.dataset.view === view);
  entries =
    view === "all"
      ? data
      : view === "shiny"
        ? rare
        : caught.sort((a, b) => hits(b) - hits(a));
  $("notice").textContent = entries.length
    ? ""
    : view === "shiny"
      ? "아직 이로치를 만나지 못했어요."
      : "첫 레버를 당겨 보세요!";
  selected = Math.max(
    0,
    entries.findIndex((d) => d[0] === target),
  );
  alt = !!save.map[entries[selected]?.[0]]?.s;
  if ($("dex").open) page();
}
for (const btn of document.querySelectorAll("[data-view]"))
  btn.onclick = () => {
    view = btn.dataset.view;
    render();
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
function openDex(target) {
  if (busy) return;
  $("result").close();
  view = "all";
  if (!$("dex").open) $("dex").showModal();
  render(target || save.recent?.[0]);
}
$("book").onclick = () => openDex();
function show(d, s, live) {
  $("award").hidden = true;
  $("badge").hidden = !s;

  $("dex").close();
  let r = save.map[d[0]];
  $("titleText").textContent = "No. " + pad(d[0]) + "  " + d[1];
  $("badge").textContent = s ? "✦ 이로치" : "일반";
  displayArt($("art"), d, s);
  $("stats").innerHTML = "<b>분류</b>";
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
    : r?.s && r?.n
      ? s
        ? "일반 보기"
        : "이로치 보기"
      : "닫기";
  $("action").onclick = () => {
    if (r?.s && r?.n) show(d, !s, false);
    else $("result").close();
  };
}
$("result").oncancel = (e) => {
  if (busy) e.preventDefault();
};
// Both paths resume the same registration code exactly once.
async function captureAnimation() {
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
    if (!(await pause(480))) return;
    for (let i = 0; i < 3; i++) {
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
      if (!(await pause(850))) break;
    }
  } finally {
    skip.hidden = true;
    skip.onclick = null;
    controller.abort();
    animation?.cancel();
  }
}
async function spin() {
  if (busy || $("dex").open) return;
  busy = true;
  $("machine").classList.add("running");
  $("result").close();

  $("machine").classList.add("pull");
  soundBank.unlock();
  soundBank.play("lever");
  let d = pick(tickets),
    s = Math.random() < SHINY_RATE,
    num = pad(d[0]),
    slots = [...document.querySelectorAll(".slot")];
  const call = soundBank.prepareCry(d[0]);
  if (s) shinyArt(d[0]);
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
  show(d, s, true);
  const duration = await soundBank.cry(call);
  await wait(Math.max(1450, duration + 80));
  $("screen").classList.add("capture");
  $("action").textContent = "포획 중…";
  await captureAnimation();
  soundBank.play("catch");
  let r = (save.map[d[0]] ??= { n: 0, s: 0 }),
    fresh = !r.n && !r.s;
  r[s ? "s" : "n"]++;
  save.total++;
  save.recent = [
    d[0],
    ...(save.recent || []).filter((id) => id !== d[0]),
  ].slice(0, 12);
  persist();
  render();
  $("screen").classList.remove("capture");
  $("badge").hidden = !s && fresh;
  $("badge").textContent = s ? "✦ 이로치" : "포획 성공!";
  if (fresh) {
    const count = data.filter(hits).length;
    $("registered").textContent =
      count === 151 ? "관동도감 완성!" : "관동도감  " + count + " / 151";
    $("award").hidden = false;
  }
  $("other").disabled = $("action").disabled = busy = false;
  $("other").textContent = "도감 보기";
  $("action").textContent = "확인";
  $("action").onclick = () => $("result").close();
}
$("lever").onclick = spin;
document.addEventListener("keydown", (e) => {
  if (
    e.code === "Space" &&
    !$("mix").open &&
    !$("dex").open &&
    !$("result").open &&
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
function applyBackground() {
  document
    .querySelector("main")
    .classList.toggle("lab", background.value === "lab");
}
background.value = save.background === "field" ? "field" : "lab";
applyBackground();
background.onchange = () => {
  save.background = background.value;
  applyBackground();
  persist();
  background.blur();
};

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
  $("result").addEventListener("close", () => {
    voice?.abort();
    const here = new URL(location.href);
    here.searchParams.delete("preview");
    history.replaceState(null, "", here);
  }, { once: true });
}
