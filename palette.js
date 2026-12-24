// Regional color pairs for the uploaded Kanto artwork. Each record stores
// normalized x,y, the original RGB swatch, and its shiny RGB counterpart.
const shinyArt = (() => {
  let table;
  const cache = new Map();
  function recolor(rgba, w, h, colors) {
    const memo = new Map();
    for (let k = 0; k < rgba.length; k += 4) {
      if (!rgba[k + 3]) continue;
      const r = rgba[k],
        g = rgba[k + 1],
        b = rgba[k + 2],
        bright = Math.max(r, g, b);
      if (bright < 38) continue;
      const x = (((k / 4) % w) * 160) / w,
        y = (Math.floor(k / 4 / w) * 160) / h;
      const key =
        ((r >> 3) << 20) |
        ((g >> 3) << 15) |
        ((b >> 3) << 10) |
        (((x / 8) | 0) << 5) |
        ((y / 8) | 0);
      let delta = memo.get(key);
      if (!delta) {
        let one = Infinity,
          two = Infinity,
          i1 = 0,
          i2 = 0;
        for (let i = 0; i < colors.length; i += 8) {
          const dx = x - colors[i],
            dy = y - colors[i + 1],
            dr = r - colors[i + 2],
            dg = g - colors[i + 3],
            db = b - colors[i + 4];
          const d = dr * dr + dg * dg + db * db + 0.65 * (dx * dx + dy * dy);
          if (d < one) {
            two = one;
            i2 = i1;
            one = d;
            i1 = i;
          } else if (d < two) {
            two = d;
            i2 = i;
          }
        }
        const weight = (two + 1) / (one + two + 2);
        delta = [0, 1, 2].map(
          (c) =>
            weight * (colors[i1 + 5 + c] - colors[i1 + 2 + c]) +
            (1 - weight) * (colors[i2 + 5 + c] - colors[i2 + 2 + c]),
        );
        memo.set(key, delta);
      }
      const factor = Math.min(1, (bright - 38) / 50);
      for (let c = 0; c < 3; c++) rgba[k + c] += delta[c] * factor;
    }
  }
  async function render(id) {
    const image = new Image();
    image.src = url(id);
    table ??= fetch("assets/colors.bin")
      .then((r) => {
        if (!r.ok) throw Error(r.status);
        return r.arrayBuffer();
      })
      .catch((e) => {
        table = null;
        throw e;
      });
    const [raw] = await Promise.all([table, image.decode()]);
    const index = new DataView(raw),
      start = index.getUint32((id - 1) * 4, true),
      end = index.getUint32(id * 4, true);
    const canvas = document.createElement("canvas"),
      w = (canvas.width = image.naturalWidth),
      h = (canvas.height = image.naturalHeight);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const frame = ctx.getImageData(0, 0, w, h);
    recolor(frame.data, w, h, new Uint8Array(raw, start, end - start));
    ctx.putImageData(frame, 0, 0);
    return canvas.toDataURL();
  }
  return (id) => {
    if (!cache.has(id)) {
      if (cache.size >= 16) cache.delete(cache.keys().next().value);
      cache.set(
        id,
        render(id).catch((e) => {
          cache.delete(id);
          console.warn(e);
          return null;
        }),
      );
    }
    return cache.get(id);
  };
})();
