let save = { map: {}, total: 0, mute: false },
  busy = false,
  audio;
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
const SHINY_RATE = 0.05;
const pad = (n) => String(n).padStart(3, "0"),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  wait = (t) => new Promise((r) => setTimeout(r, t));

let view = "all";
const url = (id) => "assets/" + pad(id) + ".webp";
const hits = (d) => {
  const r = save.map[d[0]];
  return r ? r.n + r.s : 0;
};
function thumb(id, s) {
  const k = id - 1;
  return (
    '<span class="thumb ' +
    (s ? "shimmer" : "") +
    '" style="background-position:' +
    ((k % 12) * 100) / 11 +
    "% " +
    (Math.floor(k / 12) * 100) / 12 +
    '%"></span>'
  );
}
let entries = [],
  selected = 0,
  alt = false;
function portrait() {
  const d = entries[selected],
    r = d && save.map[d[0]];
  $("serial").textContent = d ? "No. " + pad(d[0]) : "No. ---";
  $("state").textContent = !r ? "미등록" : alt ? "✦ 이로치" : "● 등록";
  $("portrait").replaceChildren();
  if (r) {
    const img = new Image();
    img.src = url(d[0]);
    img.alt = d[1];
    img.className = alt ? "shimmer" : "";
    img.onerror = () => {
      if (img.isConnected) $("portrait").innerHTML = thumb(d[0], alt);
    };
    $("portrait").append(img);
  } else if (d) $("portrait").innerHTML = thumb(d[0], false);
  $("portrait").classList.toggle("locked", !r);
  $("species").textContent = r ? d[1] : "???";
  $("kind").textContent = r ? d[2] : "";
  $("metrics").textContent = r
    ? d[3] + " m  /  " + d[4] + " kg"
    : "— m  /  — kg";
  $("caughtTimes").textContent = r
    ? "포획 " + hits(d) + "회 · ✦ " + r.s
    : "미수집";
  $("variant").disabled = !(r?.n && r?.s);
  $("variant").setAttribute("aria-pressed", String(alt));
}
function page() {
  const first = Math.floor(selected / 10) * 10,
    total = Math.ceil(entries.length / 10);
  $("page").textContent =
    String(total ? first / 10 + 1 : 0).padStart(2, "0") +
    " / " +
    String(total).padStart(2, "0");
  $("prev").disabled = $("next").disabled = total < 2;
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
function choose(i) {
  if (!entries.length) return;
  selected = (i + entries.length) % entries.length;
  alt = !!save.map[entries[selected][0]]?.s;
  page();
  tone(620, 0.07);
}
function flip(by) {
  const pages = Math.ceil(entries.length / 10);
  if (pages) choose(((Math.floor(selected / 10) + by + pages) % pages) * 10);
}
$("prev").onclick = () => flip(-1);
$("next").onclick = () => flip(1);
$("variant").onclick = () => {
  alt = !alt;
  portrait();
  tone(900);
};
for (const b of document.querySelectorAll("[data-step]"))
  b.onclick = () => choose(selected + Number(b.dataset.step));
$("dex").addEventListener("keydown", (e) => {
  const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[
    e.key
  ];
  if (delta) {
    e.preventDefault();
    choose(selected + delta);
  }
  if (e.key === "PageDown" || e.key === "PageUp") {
    e.preventDefault();
    flip(e.key === "PageDown" ? 1 : -1);
  }
});

function render(target) {
  const caught = data.filter(hits),
    rare = caught.filter((d) => save.map[d[0]].s),
    n = caught.length;
  $("count").textContent = (n === 151 ? "★ 완성 " : "수집 ") + n + " / 151";
  $("bar").max = 151;
  $("bar").value = $("completion").value = n;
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
  const recent = (save.recent || []).map((i) => data[i - 1]);
  const preview = [...new Set([...recent, ...data])].slice(0, 12);

  $("strip").replaceChildren();
  for (const d of preview) {
    const r = save.map[d[0]],
      b = document.createElement("button");
    b.className = "tile " + (!r ? "locked" : r.s ? "rare" : "got");
    b.innerHTML = thumb(d[0], r?.s) + (r?.s ? "✦ " : "") + pad(d[0]);
    b.onclick = () => openDex(d[0]);
    $("strip").append(b);
  }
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
    tone(510);
  };
function tone(f, t = 0.1) {
  if (save.mute) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    let o = audio.createOscillator(),
      g = audio.createGain();
    o.type = "triangle";
    o.frequency.value = f;
    o.connect(g);
    g.connect(audio.destination);
    g.gain.setValueAtTime(0.13, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t);
    o.start();
    o.stop(audio.currentTime + t);
  } catch {}
}
function muteIcon() {
  $("waves").style.display = save.mute ? "none" : "";
}
$("sound").onclick = () => {
  save.mute = !save.mute;
  muteIcon();
  persist();
  tone(700);
};

function openDex(target) {
  if (busy) return;
  $("result").close();
  view = "all";
  if (!$("dex").open) $("dex").showModal();
  render(target || save.recent?.[0]);
  tone(750);
}
$("book").onclick = () => openDex();
function show(d, s, live) {
  $("award").hidden = true;
  $("badge").hidden = !s;

  $("dex").close();
  let r = save.map[d[0]];
  $("titleText").textContent = "No. " + pad(d[0]) + "  " + d[1];
  $("badge").textContent = s ? "✦ 이로치" : "일반";
  const img = new Image();
  img.alt = d[1];
  img.className = s ? "shimmer" : "";
  img.onerror = () => {
    $("art").innerHTML = thumb(d[0], s);
  };
  img.src = url(d[0]);
  $("art").replaceChildren(img);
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
async function spin() {
  if (busy || $("dex").open) return;
  busy = true;
  $("machine").classList.add("running");
  $("result").close();

  $("machine").classList.add("pull");
  tone(170, 0.22);
  let d = save.total === 0 ? data.find((row) => row[0] === 108) : pick(data),
    s = Math.random() < SHINY_RATE,
    num = pad(d[0]),
    slots = [...document.querySelectorAll(".slot")];
  new Image().src = url(d[0]);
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
    tone([880, 660, 440][i], 0.23);
  }

  $("machine").classList.remove("running");
  await wait(420);
  show(d, s, true);
  tone(s ? 1400 : 784, 0.35);
  await wait(1450);
  $("screen").classList.add("capture");
  $("action").textContent = "포획 중…";
  tone(340, 0.3);
  await wait(1260);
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
  [523, 659, 784, 1046].forEach((f, i) =>
    setTimeout(() => tone(f, 0.28), i * 95),
  );
}
$("lever").onclick = spin;
document.addEventListener("keydown", (e) => {
  if (
    e.code === "Space" &&
    !$("dex").open &&
    !$("result").open &&
    e.target.tagName !== "SELECT" &&
    !e.repeat
  ) {
    e.preventDefault();
    if (!busy) spin();
  }
});
render();
muteIcon();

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
