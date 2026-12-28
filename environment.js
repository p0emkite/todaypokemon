// Shared world clock and simulated regional climate, independent of saved data.
// Gold/Silver: morning 04–09, daytime 10–19, nighttime 20–03.
// Morning and daytime are combined for our two-phase game (KST).
const DAY_ONLY = new Set([10,11,12,13,14,15,17,21,22,84,85,161,162,165,166,182,187,188,191,196]);
const NIGHT_ONLY = new Set([43,44,49,92,93,163,164,167,168,197,198,200,215,228]);
const DAY_HOURS = "04:00–19:59";
const NIGHT_HOURS = "20:00–03:59";
const WEATHER_INTERVAL = 30 * 60 * 1000;
const WEATHER_WEIGHT = 1.5;
const weatherKinds = {
  clear:   { name:"맑음", icon:"☀", types:["풀","불꽃","땅"] },
  partly:  { name:"구름 조금", icon:"⛅", types:["노말","바위"] },
  cloudy:  { name:"흐림", icon:"☁", types:["페어리","격투","독"] },
  rain:    { name:"비", icon:"☂", types:["물","전기","벌레"] },
  thunder: { name:"뇌우", icon:"ϟ", types:["전기","물"] },
  wind:    { name:"강풍", icon:"≋", types:["비행","드래곤","에스퍼"] },
  snow:    { name:"눈", icon:"❄", types:["얼음","강철"] },
  fog:     { name:"안개", icon:"≡", types:["악","고스트"] },
};
// Every slot is determined by the absolute clock and map, not a reload or
// random draw. Each region has a plausible climate distribution.
const regionWeatherWeights = {
  lab:      {clear:30,partly:25,cloudy:20,rain:12,thunder:4,wind:5,snow:2,fog:2},
  grove:    {clear:28,partly:25,cloudy:15,rain:18,thunder:5,wind:3,snow:1,fog:5},
  sea:      {clear:25,partly:18,cloudy:13,rain:22,thunder:9,wind:10,fog:3},
  volcano:  {clear:40,partly:20,cloudy:15,rain:6,thunder:5,wind:11,fog:3},
  rock:     {clear:32,partly:28,cloudy:15,rain:6,thunder:4,wind:10,snow:2,fog:3},
  highland: {clear:24,partly:20,cloudy:13,rain:7,thunder:6,wind:23,snow:3,fog:4},
  power:    {clear:14,partly:16,cloudy:17,rain:20,thunder:24,wind:5,snow:2,fog:2},
  snow:     {clear:15,partly:12,cloudy:13,wind:15,snow:38,fog:7},
  shrine:   {clear:18,partly:17,cloudy:18,rain:14,thunder:5,wind:5,snow:2,fog:21},
  temple:   {clear:23,partly:21,cloudy:17,rain:12,thunder:4,wind:10,snow:3,fog:10},
  dojo:     {clear:30,partly:22,cloudy:22,rain:13,thunder:4,wind:5,snow:2,fog:2},
  chem:     {clear:19,partly:20,cloudy:23,rain:15,thunder:5,wind:4,snow:2,fog:12},
};
function activityPhase(id) {
  return DAY_ONLY.has(id) ? "day" : NIGHT_ONLY.has(id) ? "night" : "any";
}
function canAppearAt(row, phase) {
  const activity = activityPhase(row[0]);
  return activity === "any" || activity === phase;
}
function clockPhase(now = Date.now()) {
  const hour = new Date(now + 9 * 3600000).getUTCHours();
  return hour >= 4 && hour < 20 ? "day" : "night";
}
function worldHash(value) {
  let hash = 2166136261;
  for (const ch of value) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  return (hash ^ hash >>> 16) >>> 0;
}
function weatherAtSlot(regionId, slot) {
  const entries = Object.entries(regionWeatherWeights[regionId] || regionWeatherWeights.lab);
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = worldHash(regionId + ":" + slot) / 4294967296 * total;
  let weather = entries[entries.length - 1][0];
  for (const [id, weight] of entries) {
    roll -= weight;
    if (roll < 0) { weather = id; break; }
  }
  return weather;
}
function worldConditions(regionId, now = Date.now()) {
  const slot = Math.floor(now / WEATHER_INTERVAL);
  return { phase: clockPhase(now), weather: weatherAtSlot(regionId, slot), slot, until: (slot + 1) * WEATHER_INTERVAL };
}
// Find the first slot whose weather actually differs, rather than merely
// the next 30-minute refresh (which can select the same weather again).
function nextWeatherChange(regionId, slot, weather) {
  for (let step = 1; step <= 336; step++) {
    if (weatherAtSlot(regionId, slot + step) !== weather)
      return (slot + step) * WEATHER_INTERVAL;
  }
  return null;
}
function weatherCountdown(changeAt, now = Date.now()) {
  if (changeAt === null) return "--:--";
  const seconds = Math.max(0, Math.ceil((changeAt - now) / 1000));
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" +
    String(seconds % 60).padStart(2, "0");
}
function matchesWeather(row, weather) {
  return !!weatherKinds[weather]?.types.some(type => row[5].includes(type));
}
