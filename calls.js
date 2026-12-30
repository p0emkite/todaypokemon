// Each bank contains up to 30 MP3 files preceded by their little-endian
// start offsets and a final end offset. Fetch only the bank needed this draw.
const loadCry = (() => {
  const banks = new Map();
  return async function (ctx, id) {
    const hoenn = id >= 252, johto = id >= 152;
    const n = hoenn ? id - 252 : johto ? id - 152 : id - 1;
    const count = johto ? 20 : 30;
    const bank = (hoenn ? "hoenn-cry" : johto ? "johto-cry" : "cry") + Math.floor(n / count),
      index = n % count;
    if (!banks.has(bank)) {
      const request = fetch("audio/" + bank + ".bin")
        .then((r) => {
          if (!r.ok) throw new Error("Cry bank " + r.status);
          return r.arrayBuffer();
        })
        .catch((error) => {
          banks.delete(bank);
          throw error;
        });
      banks.set(bank, request);
    }
    const bytes = await banks.get(bank),
      table = new DataView(bytes);
    const start = table.getUint32(index * 4, true),
      end = table.getUint32((index + 1) * 4, true);
    return ctx.decodeAudioData(bytes.slice(start, end));
  };
})();
