// Original calls. Reuse a timbre within each family, then vary the contour,
// formants and syllables with dex number and body size.
function makeCall(ctx, [id, , category, height, weight]) {
  const group = [
    /새|부리|오리|박쥐/,
    /벌|충|나비|나방|번데기|버마재비/,
    /드래곤|화염|암석|괴력|흉악|메가톤|성난소|뿔|화석|돌뱀/,
    /자석|전기|가상|번개|볼|별|배리어/,
    /요정|초능력|가스|그림자|최면|유전자|신종/,
    /거북|조개|강치|올챙이|거품|물고기|붕어|소용돌이|해파리|핥기/,
    /쥐|여우|고양이|강아지|숭이|진화/,
  ].findIndex((re) => re.test(category));
  const [pitch, mod, depth, breath, notes, fall] = [
    [1.85, 2.02, 0.28, 0.025, 3, 0.15],
    [1.5, 3.13, 1.4, 0.085, 3, 0.4],
    [0.74, 0.51, 2.6, 0.22, 1, 0.98],
    [1.38, 2.72, 1.6, 0.005, 3, 0.58],
    [1.22, 1.49, 0.84, 0.03, 2, -0.41],
    [0.96, 1.03, 0.94, 0.06, 2, 0.66],
    [1.45, 2.01, 0.58, 0.035, 2, 0.32],
    [1, 1.97, 0.86, 0.07, 2, 0.55],
  ][group < 0 ? 7 : group];
  let seed = id * 193;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const size = Math.min(1, Math.log1p(weight + height * 8) / 5.7);
  const hz = pitch * (520 - 340 * size) * (0.86 + rand() * 0.29);
  const duration = 0.52 + 0.38 * size + 0.22 * rand(),
    rate = ctx.sampleRate;
  const clip = ctx.createBuffer(1, Math.ceil(rate * duration), rate),
    samples = clip.getChannelData(0);
  const tau = 2 * Math.PI,
    vibrato = 6 + rand() * 13,
    arc = 0.15 + 0.73 * rand();
  let peak = 0,
    noise = 0;
  for (let j = 0; j < notes; j++) {
    const base = hz * (j === 0 ? 1 : 0.68 + 0.77 * rand()),
      len = Math.floor(samples.length / notes);
    const voiced = Math.floor(
      len * (notes === 1 ? 0.99 : 0.78 + rand() * 0.18),
    );
    let phase = 0;
    for (let i = 0; i < voiced; i++) {
      const t = i / rate,
        x = i / voiced;
      const sweep =
        arc * Math.sin(Math.PI * x) -
        fall * x +
        0.07 * Math.sin(tau * t * vibrato);
      phase += (tau * base * 2 ** sweep) / rate;
      const env =
        Math.min(1, t * 75, (1 - x) * 6) *
        (0.65 + 0.35 * Math.sin(Math.PI * x));
      noise = 0.72 * noise + 0.28 * (rand() * 2 - 1);
      const voice =
        Math.sin(phase + depth * (1 - 0.63 * x) * Math.sin(phase * mod)) +
        0.24 * Math.sin(phase * 2.013) +
        0.13 * Math.sin(phase * 3);
      const value =
        env *
        (voice * (0.92 + 0.08 * Math.cos(tau * t * (group === 1 ? 54 : 13))) +
          breath * noise * 3);
      samples[j * len + i] = value;
      peak = Math.max(peak, Math.abs(value));
    }
  }
  for (let i = 0; i < samples.length; i++) samples[i] *= 0.38 / peak;
  return clip;
}
