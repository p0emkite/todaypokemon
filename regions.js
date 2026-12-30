// Each region has one list shared by encounters, the location selector and the Pokédex.
const regions = [
  { id: "lab", name: "연구소", types: ["노말"] },
  { id: "grove", name: "풀숲", types: ["풀", "벌레"] },
  { id: "sea", name: "바다", types: ["물"] },
  { id: "volcano", name: "화산", types: ["불꽃"] },
  { id: "rock", name: "바위산", types: ["땅", "바위"] },
  { id: "highland", name: "고원", types: ["비행", "드래곤"] },
  { id: "power", name: "발전소", types: ["전기"] },
  { id: "snow", name: "설산", types: ["얼음"] },
  { id: "shrine", name: "신사", types: ["고스트", "악"] },
  { id: "temple", name: "신전", types: ["에스퍼"] },
  { id: "dojo", name: "무도장", types: ["격투"] },
  { id: "chem", name: "화학 연구소", types: ["독"] },
];
const regionById = Object.fromEntries(
  regions.map((region) => [region.id, region]),
);
const normalizeRegion = (id) =>
  id === "field" ? "grove" : Object.hasOwn(regionById, id) ? id : "lab";
const DITTO_RATE = 1 / 150;
const MYTHICAL_RATE = 1 / 300; // Per species; independent of the selected region.
const GLOBAL_RARES = [150, 151, 251, 385, 386];
const JOHTO_LEGENDS = [243, 244, 245, 249, 250];
const HOENN_LEGENDS = [377,378,379,380,381,382,383,384];
const REGIONAL_LEGENDS = [...JOHTO_LEGENDS,...HOENN_LEGENDS];
const canDisguise = ([id]) =>
  id !== 132 &&
  ![138, 139, 140, 141, 142, 144, 145, 146, 345,346,347,348, ...GLOBAL_RARES, ...REGIONAL_LEGENDS].includes(id);
// Every species can appear in every region; matching either type gives
// a single 2x weight, not a stacked bonus for dual-type Pokémon.
function matchesRegion(row, region) {
  return row[5].some((type) => region.types.includes(type));
}
function habitats(row) {
  if (!row || [132, ...GLOBAL_RARES].includes(row[0])) return [];
  return regions.filter((region) => matchesRegion(row, region));
}
function encounterWeight(row, region, weather) {
  // Base two tickets; region ×2 and weather ×1.5 (both together ×3).
  return (matchesRegion(row, region) ? 4 : 2) * (matchesWeather(row, weather) ? WEATHER_WEIGHT : 1);
}
// Preserve the regional rarity tiers; matching weather gives a 1.5x
// bonus here as well. The globally fixed special encounters never change.
function legendaryRate(row, region, weather) {
  const peak = [249,250,382,383,384].includes(row[0]) ? MYTHICAL_RATE : 1 / 150;
  return (matchesRegion(row, region) ? peak : peak / 2) *
    (matchesWeather(row, weather) ? WEATHER_WEIGHT : 1);
}
const encounterPools = new Map();
function encounterPool(region, phase, weather, incenseType = null) {
  const key = region.id + ":" + phase + ":" + weather + ":" + (incenseType || "");
  if (!encounterPools.has(key)) {
    const candidates = data.filter(row =>
      ![132, ...GLOBAL_RARES, ...REGIONAL_LEGENDS].includes(row[0]) && canAppearAt(row, phase)
    );
    const tickets = candidates.flatMap(row =>
      Array(encounterWeight(row, region, weather) * (incenseType ? (row[5].includes(incenseType) ? 3 : 2) : 1)).fill(row)
    );
    if(encounterPools.size >= 160) encounterPools.delete(encounterPools.keys().next().value);
    encounterPools.set(key, {
      tickets,
      disguises: tickets.filter(canDisguise),
      legends: data.filter(row => REGIONAL_LEGENDS.includes(row[0]) && canAppearAt(row, phase)),
    });
  }
  return encounterPools.get(key);
}
function drawEncounter(id, random = Math.random, environment = worldConditions(normalizeRegion(id)), incenseType = null) {
  const region = regionById[normalizeRegion(id)];
  const { tickets, disguises, legends } = encounterPool(region, environment.phase, environment.weather, incenseType);
  const pick = (rows) => rows[Math.floor(random() * rows.length)];
  // Mewtwo, Mew, Ditto and Celebi have fixed rates across all regions.
  const roll = random();
  if (roll < MYTHICAL_RATE) return { target: data[149], shown: data[149] };
  if (roll < 2 * MYTHICAL_RATE) return { target: data[150], shown: data[150] };
  if (roll < 2 * MYTHICAL_RATE + DITTO_RATE) {
    if (disguises.length) return { target: data[131], shown: pick(disguises) };
    const row = pick(tickets);
    return { target: row, shown: row };
  }
  let cutoff = 2 * MYTHICAL_RATE + DITTO_RATE;
  cutoff += MYTHICAL_RATE;
  if (roll < cutoff) return { target: data[250], shown: data[250] };
  for (const id of [385,386]) {
    cutoff += MYTHICAL_RATE;
    if (roll < cutoff) return { target: data[id-1], shown: data[id-1] };
  }
  for (const row of legends) {
    cutoff += legendaryRate(row, region, environment.weather) * (incenseType && row[5].includes(incenseType) ? 1.5 : 1);
    if (roll < cutoff) return { target: row, shown: row };
  }
  const row = pick(tickets);
  return { target: row, shown: row };
}
