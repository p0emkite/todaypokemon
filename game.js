let save = { map: {}, total: 0, mute: false },
  busy = false,
  audio;
try {
  save = JSON.parse(localStorage.pocketV1) || save;
} catch {}
function persist() {
  try {
    localStorage.pocketV1 = JSON.stringify(save);
  } catch {
    $("notice").textContent = "저장 공간이 없어 이번 창에서만 유지돼요.";
  }
}
const SHINY_RATE = 0.05;
let extras = [];
try {
  extras = JSON.parse(localStorage.pocketExtras || "[]");
  data.push(...extras);
} catch {}
const pad = (n) => String(n).padStart(3, "0"),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  wait = (t) => new Promise((r) => setTimeout(r, t));
function picture(d, s) {
  return d[5]
    ? '<img style="filter:hue-rotate(' +
        (s ? 150 : 0) +
        'deg)" src="' +
        d[5] +
        '">'
    : sprite(d, s);
}
function render() {
  let n = data.filter((d) => save.map[d[0]]).length;
  $("count").textContent =
    (n === data.length ? "★ 완성 " : "수집 ") + n + " / " + data.length;
  $("bar").max = data.length;
  $("bar").value = n;
  $("summary").textContent =
    "수집 " +
    n +
    "종　✦ 이로치 " +
    data.filter((d) => save.map[d[0]]?.s).length +
    "종　총 " +
    save.total +
    "회";
  for (let id of ["strip", "grid"]) {
    let el = $(id);
    el.replaceChildren();
    for (let d of id === "strip" ? data.slice(0, 12) : data) {
      let r = save.map[d[0]],
        b = document.createElement("button");
      b.className = "tile " + (!r ? "locked" : r.s ? "rare" : "got");
      b.innerHTML =
        picture(d, r?.s) +
        (id === "grid"
          ? (r ? d[1].replaceAll("<", "&lt;") : "???") + "<br>"
          : "") +
        (r?.s ? "✦ " : "") +
        pad(d[0]);
      b.onclick = () => {
        if (busy) return;
        if (r) show(d, !!r.s, false);
        else {
          openDex();
          $("notice").textContent =
            "No. " + pad(d[0]) + " · 아직 만나지 못했어요.";
        }
      };
      el.append(b);
    }
  }
}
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
  $("notice").textContent = "";
  if (!$("dex").open) $("dex").showModal();
}
$("book").onclick = openDex;
function show(d, s, live) {
  $("dex").close();
  let r = save.map[d[0]];
  $("titleText").textContent = "No. " + pad(d[0]) + "  " + d[1];
  $("badge").textContent = s ? "✦ 이로치" : live && !r ? "NEW!" : "일반";
  $("art").innerHTML = picture(d, s);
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
$("files").onchange = async (e) => {
  let added = 0;
  for (let f of e.target.files) {
    let [id, name, type, h, w] = f.name.replace(/\.[^.]+$/, "").split("_");
    if (
      !(
        +id >= 1 &&
        +id <= 999 &&
        Number.isInteger(+id) &&
        name &&
        type &&
        +h > 0 &&
        +w > 0
      ) ||
      data.some((d) => d[0] === +id)
    )
      continue;
    try {
      let im = await createImageBitmap(f),
        canvas = document.createElement("canvas"),
        k = 240 / Math.max(im.width, im.height);
      canvas.width = im.width * k;
      canvas.height = im.height * k;
      canvas.getContext("2d").drawImage(im, 0, 0, canvas.width, canvas.height);
      let row = [+id, name, type, +h, +w, canvas.toDataURL("image/webp", 0.92)];
      localStorage.pocketExtras = JSON.stringify([...extras, row]);
      extras.push(row);
      data.push(row);
      added++;
    } catch {}
  }
  render();
  $("notice").textContent =
    added + "종 추가 · 중복 번호, 형식 오류, 저장 공간 부족 시 제외돼요.";
  e.target.value = "";
};
render();
muteIcon();
