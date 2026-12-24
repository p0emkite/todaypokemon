const data = [
  [101, "잎방울", "새싹", 0.3, 2.3],
  [102, "뿔멜로", "구름", 0.6, 5],
  [103, "모래콩", "사막", 0.4, 8.2],
  [104, "밤송송", "가시", 0.5, 4.4],
  [105, "꼬마핀", "산호", 0.2, 1.5],
  [106, "둥실비", "빗방울", 0.8, 3.7],
  [107, "달꼬리", "달빛", 1, 18],
  [108, "내루미", "핥기포켓몬", 1.2, 65.5],
  [109, "꽃망울이", "꽃잎", 0.3, 1.2],
  [110, "얼음뭉", "빙하", 1.1, 37],
  [111, "별밤이", "별빛", 0.5, 6.9],
  [112, "두리버섯", "버섯", 0.7, 7.5],
];
const shapes = [
  "M47 35Q-1 32 12 5Q47 4 47 35Q48 3 86 7Q90 38 47 35",
  "M23 48L17 4L42 34M58 34L83 4L77 48",
  "M22 61Q-9 39 8 17Q32 14 40 39M60 39Q68 14 92 17Q109 39 78 61",
  "M18 71L3 52L16 49L4 29L26 31L26 9L45 24L57 3L65 27L90 15L84 39L98 47L80 71",
  "M25 64L2 72L11 49L2 29L33 45M75 64L98 72L89 49L98 29L67 45M34 34L54 6L61 34",
  "M23 65Q-9 74 5 51Q-1 29 22 35Q13 8 40 17Q59 -7 73 24Q94 11 90 44Q107 56 79 70",
  "M31 81C-22 65 8 3 57 6Q16 32 71 59M61 38Q72 2 88 11Q101 26 75 53",
  "",
  "M20 75C-9 78 0 48 13 45Q-8 16 30 26Q38 -12 61 18Q93 1 83 37Q114 53 77 71",
  "M17 55L6 22L30 31L44 3L61 32L83 7L85 46L97 42L82 71",
  "M24 71L3 36L34 34L51 2L66 35L97 36L77 70L82 94L49 78L14 95Z",
  "M12 55C-15 39 23 2 50 4C80 3 114 44 87 55Z",
];
function sprite(d, sh = false) {
  let i = d[0] - 101,
    c = [
      "#7bda7f",
      "#c5a6ff",
      "#ffc05c",
      "#d99259",
      "#ff8e80",
      "#76c8ff",
      "#826cdf",
      "#fc9394",
      "#f993c7",
      "#75dfdc",
      "#ffce46",
      "#f56e51",
    ][i];
  let body =
    i === 7
      ? '<path d="M68 73Q108 52 96 80Q87 92 63 86" fill="currentColor"/><ellipse cx="45" cy="61" rx="32" ry="32" fill="currentColor"/><ellipse cx="40" cy="68" rx="22" ry="24" fill="#ffe5ad"/><path d="M20 57Q41 68 62 57M18 68Q41 80 62 68M21 79Q41 90 57 79" fill="none" stroke="currentColor" stroke-width="5"/><path d="M19 51Q4 40 16 19Q21 12 26 23L32 43M56 44Q62 7 74 19Q88 36 65 55" fill="currentColor"/><ellipse cx="41" cy="30" rx="22" ry="21" fill="currentColor"/><path d="M22 35Q33 19 51 35L49 40H24Z" fill="#692d39"/><path d="M46 35Q29 43 26 61C21 84 -6 68 6 52Q24 22 46 35" fill="#f46a6b"/><path d="M32 36L16 56" stroke="#ae424b"/><circle cx="31" cy="22" r="1.5"/><circle cx="50" cy="19" r="1.5"/><path d="M21 86Q11 98 35 96L38 91M51 91Q57 100 69 94Q77 88 65 82" fill="currentColor"/>'
      : '<path d="' +
        shapes[i] +
        '" fill="currentColor"/><ellipse cx="31" cy="86" rx="14" ry="9" fill="currentColor"/><ellipse cx="69" cy="86" rx="14" ry="9" fill="currentColor"/><rect x="17" y="' +
        (i === 11 ? 39 : 28) +
        '" width="66" height="' +
        (i === 11 ? 48 : 59) +
        '" rx="' +
        (i % 2 ? 24 : 30) +
        '" fill="currentColor"/><ellipse cx="50" cy="62" rx="27" ry="21" fill="#fff5d5" stroke="none"/><path d="M37 54v5M63 54v5M44 63Q50 71 56 63" fill="none" stroke-width="4"/><path d="M29 64h5M66 64h5" stroke="#ff908f" stroke-width="5"/><path d="M34 36l5 -2" stroke="#fff" stroke-width="4"/>';
  return (
    '<svg viewBox="0 0 100 100" style="color:' +
    (sh ? "#ffca45" : c) +
    '" stroke="#38263a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
    body +
    "</svg>"
  );
}
