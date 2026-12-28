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
const GLOBAL_RARES = [150, 151, 251];
const JOHTO_LEGENDS = [243, 244, 245, 249, 250];
const canDisguise = ([id]) =>
  id !== 132 &&
  ![138, 139, 140, 141, 142, 144, 145, 146, ...GLOBAL_RARES, ...JOHTO_LEGENDS].includes(id);
// Every species can appear in every region; matching either type gives
// a single 2x weight, not a stacked bonus for dual-type Pokémon.
function matchesRegion(row, region) {
  return row[5].some((type) => region.types.includes(type));
}
function habitats(row) {
  if (!row || [132, ...GLOBAL_RARES].includes(row[0])) return [];
  return regions.filter((region) => matchesRegion(row, region));
}
function encounterWeight(row, region) {
  return matchesRegion(row, region) ? 2 : 1;
}
// Preserve the previous peak legendary rates in matching regions;
// elsewhere these five legendary species have half of that probability.
function legendaryRate(row, region) {
  const peak = row[0] >= 249 ? MYTHICAL_RATE : 1 / 150;
  return matchesRegion(row, region) ? peak : peak / 2;
}
const encounterPools = Object.fromEntries(
  regions.map((region) => {
    const candidates = data.filter(
      (row) => ![132, ...GLOBAL_RARES, ...JOHTO_LEGENDS].includes(row[0]),
    );
    const tickets = candidates.flatMap((row) =>
      Array(encounterWeight(row, region)).fill(row),
    );
    return [
      region.id,
      {
        tickets,
        disguises: tickets.filter(canDisguise),
        legends: data.filter((row) => JOHTO_LEGENDS.includes(row[0])),
      },
    ];
  }),
);
function drawEncounter(id, random = Math.random) {
  const region = regionById[normalizeRegion(id)];
  const { tickets, disguises, legends } = encounterPools[region.id];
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
  for (const row of legends) {
    cutoff += legendaryRate(row, region);
    if (roll < cutoff) return { target: row, shown: row };
  }
  const row = pick(tickets);
  return { target: row, shown: row };
}
