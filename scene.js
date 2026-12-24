const $ = (id) => document.getElementById(id),
  ball =
    '<circle r="47" fill="url(#w)"/><path d="M-47 0A47 47 0 0 1 47 0Z" fill="url(#r)"/><circle r="15" fill="white"/><path d="M-32 -22Q-24 -35 -10 -35" fill="none" stroke="#ffccbe" stroke-linecap="round"/>';
$("knob").innerHTML = ball;
$("logo").innerHTML = $("catch").innerHTML =
  '<svg viewBox="-53 -53 106 106" stroke="#17284a" stroke-width="7">' +
  ball +
  "</svg>";
let scene = "";
for (let [x, y, s] of [
  [-60, 66, 1.6],
  [370, 112, 0.52],
  [1010, 20, 0.65],
  [1180, 115, 1.5],
  [85, 255, 0.72],
  [930, 235, 1],
])
  scene +=
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    s +
    ')"><path fill="#e7faff" d="M0 87Q-7 50 43 51Q56 7 94 24C122 -25 199 -4 196 46Q254 28 267 88Z"/><path fill="white" d="M0 72Q-7 35 43 36Q56 -8 94 9C122 -40 199 -19 196 31Q254 13 267 72Z"/></g>';
scene +=
  '<path fill="#71ccbf" d="M0 374Q136 244 360 448Q510 270 780 470Q1040 256 1120 395Q1380 210 1440 344V850H0Z"/><path fill="#83d473" d="M0 389Q300 343 627 550Q1160 338 1440 412V850H0Z"/>';
for (let i = 0; i < 36; i++) {
  let y = 460 + 42 * Math.sin(i * 0.51);
  scene +=
    '<circle cx="' +
    i * 42 +
    '" cy="' +
    y +
    '" r="57" fill="#48b585" stroke="#6bd483" stroke-width="10"/>';
}
scene +=
  '<path fill="#b5e76b" d="M0 488Q660 558 1440 475V850H0Z"/><path fill="#8ed354" d="M0 510Q590 595 1440 525V850H0Z"/><path fill="#76c852" d="M0 655Q850 750 1440 604V850H0Z"/>';
for (let i = 0; i < 93; i++) {
  scene +=
    '<g transform="translate(' +
    ((i * 317) % 1440) +
    " " +
    (540 + ((i * 97) % 292)) +
    ')">' +
    (i % 5
      ? '<path fill="#50ae54" d="M0 0l-8 -14 12 8 7 -12 -2 18Z"/>'
      : '<path stroke="white" stroke-width="12" stroke-linecap="round" d="M-7 0H7M0 -7V7"/><circle r="6" fill="#ffbf29"/>') +
    "</g>";
}
$("land").innerHTML = scene;
