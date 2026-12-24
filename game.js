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
function render() {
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
  $("percent").textContent = "완성도 " + ((100 * n) / 151).toFixed(1) + "%";
  $("scope").textContent = {
    all: "관동도감",
    shiny: "이로치 모아보기",
    history: "포획 횟수순",
  }[view];
  for (const btn of document.querySelectorAll("[data-view]"))
    btn.setAttribute("aria-pressed", btn.dataset.view === view);
  const list =
    view === "all"
      ? data
      : view === "shiny"
        ? rare
        : caught.sort((a, b) => hits(b) - hits(a));
  $("notice").textContent = list.length
    ? ""
    : view === "shiny"
      ? "아직 이로치를 만나지 못했어요."
      : "첫 레버를 당겨 보세요!";
  const recent = (save.recent || []).map((i) => data[i - 1]);
  const preview = [...new Set([...recent, ...data])].slice(0, 12);
  for (const id of ["strip", "grid"]) {
    const el = $(id);
    el.replaceChildren();
    for (const d of id === "strip" ? preview : list) {
      const r = save.map[d[0]],
        b = document.createElement("button");
      b.className = "tile " + (!r ? "locked" : r.s ? "rare" : "got");
      b.innerHTML =
        thumb(d[0], r?.s) +
        (id === "grid" ? "<b>" + (r ? d[1] : "???") + "</b>" : "") +
        (r?.s ? "✦ " : "") +
        pad(d[0]) +
        (view === "history" && id === "grid" ? " · " + hits(d) + "회" : "");
      b.onclick = () => {
        if (busy) return;
        if (r) show(d, !!r.s, false);
        else {
          if (!$("dex").open) {
            view = "all";
            render();
            openDex();
          }
          $("notice").textContent =
            "No. " + pad(d[0]) + " · 아직 만나지 못했어요.";
        }
      };
      el.append(b);
    }
  }
}
for (const btn of document.querySelectorAll("[data-view]"))
  btn.onclick = () => {
    view = btn.dataset.view;
    render();
    $("grid").scrollTop = 0;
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
function openDex() {
  if (busy) return;
  $("result").close();
  render();
  if (!$("dex").open) $("dex").showModal();
}
$("book").onclick = () => {
  view = "all";
  openDex();
  $("grid").scrollTop = 0;
};
function show(d, s, live) {
  $("dex").close();
  let r = save.map[d[0]];
  $("titleText").textContent = "No. " + pad(d[0]) + "  " + d[1];
  $("badge").textContent = s ? "✦ 이로치" : live && !r ? "NEW!" : "일반";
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
  $("other").onclick = openDex;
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
  $("result").close();
  $("msg").textContent = "어떤 친구가 나올까?";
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
  $("msg").textContent = "No. " + num + " 발견!";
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
  $("badge").textContent =
    (s ? "✦ 이로치 " : "") + (fresh ? "신규 등록!" : "포획 성공!");
  if (fresh && data.every((x) => save.map[x[0]]))
    $("badge").textContent = "★ 도감 완성!";
  $("msg").textContent = "▶ 한 번 더 당겨볼까?";
  $("other").disabled = $("action").disabled = busy = false;
  $("other").textContent = "도감 보기";
  $("action").textContent = "다시 뽑기";
  $("action").onclick = spin;
  [523, 659, 784, 1046].forEach((f, i) =>
    setTimeout(() => tone(f, 0.28), i * 95),
  );
}
$("lever").onclick = spin;
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !$("dex").open && !e.repeat) {
    e.preventDefault();
    if (!busy) spin();
  }
});
render();
muteIcon();
