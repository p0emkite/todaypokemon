// Each region has one list shared by encounters, the location selector and the Pokédex.
const regions = [
  { id: "lab", name: "연구소", types: null },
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
const canDisguise = ([id]) =>
  id !== 132 &&
  ![138, 139, 140, 141, 142, 144, 145, 146, 150, 151].includes(id);
function appearsIn(row, region) {
  const [id, , , , , types] = row;
  if ([132, 150, 151].includes(id) || region.id === "lab") return true;
  return types.some((type) => region.types.includes(type));
}
function habitats(row) {
  return row ? regions.filter((region) => appearsIn(row, region)) : [];
}
function encounterWeight(row, region) {
  return region.id === "lab" && row[5].includes("노말") ? 4 : 2;
}
const encounterPools = Object.fromEntries(
  regions.map((region) => {
    const candidates = data.filter(
      (row) => ![132, 150, 151].includes(row[0]) && appearsIn(row, region),
    );
    return [
      region.id,
      {
        tickets: candidates.flatMap((row) =>
          Array(encounterWeight(row, region)).fill(row),
        ),
        disguises: candidates.filter(canDisguise),
      },
    ];
  }),
);
function drawEncounter(id, random = Math.random) {
  const { tickets, disguises } = encounterPools[normalizeRegion(id)];
  const pick = (rows) => rows[Math.floor(random() * rows.length)];
  // These three intervals are fixed for all regions.
  const roll = random();
  if (roll < MYTHICAL_RATE) return { target: data[149], shown: data[149] };
  if (roll < 2 * MYTHICAL_RATE) return { target: data[150], shown: data[150] };
  if (disguises.length && roll < 2 * MYTHICAL_RATE + DITTO_RATE)
    return { target: data[131], shown: pick(disguises) };
  const row = pick(tickets);
  return { target: row, shown: row };
}
