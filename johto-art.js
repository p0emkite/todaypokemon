// Lazily load only the ten-image bank needed, with separate normal/shiny banks.
const johtoArt = (() => {
  const banks = new Map(), images = new Map();
  return function (id, shiny = false) {
    if (id < 152 || id > 251) return Promise.reject(new Error("Unknown Johto number"));
    const n = id - 152, index = n % 10;
    const bank = "johto-" + (shiny ? "shiny-" : "normal-") + Math.floor(n / 10);
    const key = bank + ":" + index;
    if (!banks.has(bank)) {
      banks.set(bank, fetch("assets/" + bank + ".bin")
        .then(r => { if (!r.ok) throw Error("Artwork " + r.status); return r.arrayBuffer(); })
        .catch(e => { banks.delete(bank); throw e; }));
    }
    if (!images.has(key)) {
      images.set(key, banks.get(bank).then(bytes => {
        const table = new DataView(bytes);
        const start = table.getUint32(index * 4, true), end = table.getUint32((index + 1) * 4, true);
        if (start >= end || end > bytes.byteLength) throw Error("Invalid artwork bank");
        return URL.createObjectURL(new Blob([bytes.slice(start, end)], {type:"image/webp"}));
      }).catch(e => { images.delete(key); throw e; }));
    }
    return images.get(key);
  };
})();
