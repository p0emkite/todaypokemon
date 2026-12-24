// Each bank contains up to 30 MP3 files preceded by their little-endian
// start offsets and a final end offset. Fetch only the bank needed this draw.
const loadCry = (() => {
  const banks = new Map();
  return async function (ctx, id) {
    const bank = Math.floor((id - 1) / 30),
      index = (id - 1) % 30;
    if (!banks.has(bank)) {
      const request = fetch("audio/cry" + bank + ".bin")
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
