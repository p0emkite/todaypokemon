// Isolated environment demo: no game counters, accounts, network writes or saved settings.
const $ = id => document.getElementById(id);
$("knob").innerHTML = '<image href="assets/ball.webp" x="-60" y="-60" width="120" height="120"/>';
$("logo").innerHTML = '<img src="assets/ball.webp" alt="">';
const background = $("background");
const timeSelect = $("previewPhase");
const weatherSelect = $("previewWeather");
const worldMain = document.querySelector("main");
const weatherParticles = $("weatherFx").querySelector(".weatherParticles");
background.replaceChildren(...regions.map(r => new Option(r.name, r.id)));
weatherSelect.replaceChildren(...Object.entries(weatherKinds).map(([id, k]) => new Option(k.name, id)));
background.value = "grove";
timeSelect.value = "day";
weatherSelect.value = "rain";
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

function renderPreview() {
  const region = regionById[normalizeRegion(background.value)];
  const phase = timeSelect.value;
  const weather = weatherSelect.value;
  const day = phase === "day";
  const kind = weatherKinds[weather];
  worldMain.classList.toggle("lab", region.id === "lab");
  worldMain.classList.toggle("adventure", region.id !== "lab");
  if (region.id === "lab") worldMain.style.removeProperty("--region-image");
  else worldMain.style.setProperty("--region-image", "url(assets/regions/" + region.id + ".webp)");
  worldMain.dataset.region = region.id;
  worldMain.dataset.phase = phase;
  if (worldMain.dataset.weather !== weather) {
    worldMain.dataset.weather = weather;
    buildWeatherParticles(weather);
  }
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
  const timeChip = $("timeStatus"), weatherChip = $("weatherStatus");
  timeChip.querySelector(".envIcon").textContent = day ? "☀" : "☾";
  timeChip.querySelector(".envName").textContent = day ? "낮" : "밤";
  timeChip.dataset.phase = phase;
  $("timeTip").textContent = (day ? "낮 " + DAY_HOURS : "밤 " + NIGHT_HOURS) + " (한국시간). " +
    (day ? "낮 전용 포켓몬 등장" : "밤 전용 포켓몬 등장");
  weatherChip.querySelector(".envIcon").textContent =
    !day && weather === "clear" ? "✦" :
    !day && weather === "partly" ? "☁" : kind.icon;
  weatherChip.querySelector(".envName").textContent = kind.name;
  weatherChip.dataset.weather = weather;
  showTypes($("weatherBoostTypes"), [0, "", "", 0, 0, kind.types]);
  $("weatherDetail").textContent = "등장 가중치 ×1.5 (30분마다 갱신)";
  closeEnvTips();
}
for (const select of [background,timeSelect,weatherSelect]) select.addEventListener("change",renderPreview);
renderPreview();
