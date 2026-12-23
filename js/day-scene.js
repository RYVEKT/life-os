/**
 * フッターのピクセルアニメーション「LIFE OSの1日」。
 * 1人が、固定の予定（仕事・会議）の隙間に LIFE OS の提案（散歩・筋トレ・寝る準備）を挟みながら1日を過ごす。
 * 時刻と行動はヒーローとデモ（個人）の内容に合わせている。
 * 描画はすべて時刻 t(秒) の純関数なので、任意の時点を再現できる。
 * 背景上端色 NIGHT (#0a1230) をフッター背景と同色にして継ぎ目なくつなぐ。
 */

const H = 120;
const HORIZON = 84;
const GROUND = 94;
const RAIL_Y = 110;
const NIGHT = "#0a1230"; // フッター背景と同色

/** 画面での秒数 / 時刻（分） / 行動。時刻は次の行の開始まで進む。 */
const DAY = [
  { sec: 2, from: 420, act: "wake", label: "起床" },
  { sec: 5, from: 435, act: "breakfast", label: "朝食" },
  { sec: 5, from: 480, act: "commute", label: "移動", kind: "fixed" },
  { sec: 6, from: 540, act: "work", label: "仕事", kind: "fixed" },
  { sec: 5, from: 740, act: "lunch", label: "昼食" },
  { sec: 4, from: 780, act: "work", label: "仕事", kind: "fixed" },
  { sec: 9, from: 870, act: "walk", label: "散歩 20分", kind: "proposed" },
  { sec: 2, from: 890, act: "work", label: "仕事", kind: "fixed" },
  { sec: 6, from: 900, act: "meeting", label: "会議", kind: "fixed" },
  { sec: 5, from: 1080, act: "toPark", label: "移動", kind: "fixed" },
  { sec: 8, from: 1140, act: "train", label: "筋トレ 30分", kind: "proposed" },
  { sec: 6, from: 1170, act: "goHome", label: "帰宅" },
  { sec: 5, from: 1200, act: "dinner", label: "夕食（21:00まで）", kind: "proposed" },
  { sec: 3, from: 1260, act: "relax", label: "自由時間" },
  { sec: 4, from: 1350, act: "winddown", label: "寝る準備", kind: "proposed" },
  { sec: 11, from: 1410, act: "sleep", label: "就寝", kind: "proposed" },
];
const DAY_END = 1860; // 翌朝 7:00。先頭の 420 とつながる。
export const LOOP = DAY.reduce((sum, s) => sum + s.sec, 0);
const NOTICE_SEC = 1.8; // 提案の通知を、行動の何秒前に出すか
const WALK_START = DAY.slice(0, DAY.findIndex((s) => s.act === "walk")).reduce((sum, s) => sum + s.sec, 0);

// ---------- math ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const mix = (a, b, p) => a + (b - a) * p;
const rnd = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** 時刻 t の行動。p は行動の中での進み（0〜1）、min は1日の時刻（分）。 */
export function momentAt(rawT) {
  const t = ((rawT % LOOP) + LOOP) % LOOP;
  let start = 0;
  let i = 0;
  while (t >= start + DAY[i].sec) {
    start += DAY[i].sec;
    i += 1;
  }
  const step = DAY[i];
  const next = DAY[i + 1];
  const p = (t - start) / step.sec;
  return {
    t,
    p,
    act: step.act,
    label: step.label,
    kind: step.kind || "",
    min: mix(step.from, next ? next.from : DAY_END, p),
    notice: Boolean(next && next.kind === "proposed" && next.act !== "sleep" && step.sec * (1 - p) < NOTICE_SEC),
  };
}

export function clockText(min) {
  const m = Math.floor(min / 10) * 10;
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

// ---------- sky ----------
/** [分, 中空, 地平線, 明るさ] */
const SKY = [
  [330, "#141d4a", "#2b3168", 0.42],
  [385, "#33488f", "#f2a36b", 0.7],
  [450, "#3d78c8", "#ffdcae", 0.94],
  [570, "#2f6fc4", "#cfe6f2", 1.0],
  [930, "#2f6bc0", "#d7e6ec", 1.0],
  [1030, "#4a66b0", "#f6d093", 0.94],
  [1100, "#6a4286", "#f28549", 0.8],
  [1160, "#31265b", "#a0476a", 0.6],
  [1230, "#161f4c", "#2a2f66", 0.46],
  [1770, "#141d4a", "#2b3168", 0.42],
  [1825, "#33488f", "#f2a36b", 0.7],
  [1890, "#3d78c8", "#ffdcae", 0.94],
];

function skyAt(min) {
  let i = 0;
  while (i < SKY.length - 2 && min >= SKY[i + 1][0]) i += 1;
  const a = SKY[i];
  const b = SKY[i + 1];
  const p = ramp(min, a[0], b[0]);
  const lerp = (x, y) => rgb(x).map((v, n) => mix(v, rgb(y)[n], p));
  return { mid: lerp(a[1], b[1]), low: lerp(a[2], b[2]), light: mix(a[3], b[3], p) };
}

// ---------- sprites (右向き) ----------
const HEAD = [
  "...hhhh...",
  "..hhhhhh..",
  "..hhffff..",
  "..hffkff..",
  "...ffff...",
  "....ff....",
];
const WALK = [
  [...HEAD, "...cccc...", "..cccccc..", ".ccccccc..", ".f.cccc.f.", "...cccc...", "...tttt...", "..ttt.tt..", "..tt...tt.", ".tt....tt.", ".ss....sss"],
  [...HEAD, "...cccc...", "...ccccc..", "...ccccc..", "...cccf...", "...cccc...", "...tttt...", "...tttt...", "...ttt....", "..t.tt....", "..s.sss..."],
  [...HEAD, "...cccc...", "..cccccc..", "..ccccccc.", ".f.cccc.f.", "...cccc...", "...tttt...", "...ttttt..", "..tt...tt.", ".tt....tt.", ".ss....sss"],
  [...HEAD, "...cccc...", "...cccc...", "...ccccc..", "...ccfc...", "...cccc...", "...tttt...", "...tttt...", "....ttt...", "...tt.t...", "...sss.s.."],
];
const STAND = [...HEAD, "...cccc...", "..cccccc..", "..cccccc..", "..fccccf..", "...cccc...", "...tttt...", "...tttt...", "...t..t...", "...t..t...", "...ss.ss.."];
const STRETCH = [".f......f.", ".c.hhhh.c.", ".chhhhhhc.", ".chhffffc.", ".chffkffc.", "..cffffc..", "...cffc...", "...cccc...", "...cccc...", "...cccc...", "...tttt...", "...tttt...", "...t..t...", "...t..t...", "...ss.ss.."];
const SIT = [
  [...HEAD, "...cccc...", "..ccccccff", "..cccc....", "..cccc....", "..ttttttt.", "..ttttttt.", "......tt..", "......sss."],
  [...HEAD, "...cccc...", "..cccccc..", "..ccccccff", "..cccc....", "..ttttttt.", "..ttttttt.", "......tt..", "......sss."],
];
const EAT = [
  SIT[0],
  ["...hhhh...", "..hhhhhh..", "..hhffff..", "..hffkff..", "...fffff..", "....ff.c..", "...ccccc..", "..ccccc...", "..cccc....", "..cccc....", "..ttttttt.", "..ttttttt.", "......tt..", "......sss."],
];
/** 懸垂の胴体（後ろ姿）。腕は鉄棒の位置に合わせて別に描く。 */
const HANG = ["..hhhh..", ".hhhhhh.", ".hhhhhh.", ".hhhhhh.", "..hhhh..", "..cccc..", ".cccccc.", ".cccccc.", ".cccccc.", "..cccc..", "..tttt..", "..tttt..", "..t..t..", "..tt.tt.", "...ss.ss"];
const TREE = [
  "....ggggg....",
  "..ggGGGGGgg..",
  ".gGGGGGGGGGg.",
  ".gGGGLLGGGGg.",
  "gGGGLLLLGGGGg",
  "gGGGGLLGGGGGg",
  "gGGGGGGGGGGGg",
  ".gGGGGGGGGGg.",
  ".ggGGGGGGGgg.",
  "...ggggggg...",
  ".....mm......",
  ".....mm......",
  ".....mm......",
  ".....mm......",
  "....mmmm.....",
];

const YOU = { h: "#3b2a24", f: "#f2c39d", k: "#1c2030", c: "#2f77ff", t: "#26304f", s: "#f4f6fb" };
const COWORKER = { h: "#20222e", f: "#e0a87e", k: "#1c2030", c: "#e2a53b", t: "#3a3f52", s: "#d9dee8" };

function makeSprite(rows, pal) {
  const w = Math.max(...rows.map((r) => r.length));
  const build = (flip) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = rows.length;
    const g = c.getContext("2d");
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = pal[row[x]];
        if (!color) continue;
        g.fillStyle = color;
        g.fillRect(flip ? w - 1 - x : x, y, 1, 1);
      }
    });
    return c;
  };
  return { r: build(false), l: build(true), w, h: rows.length };
}

// ---------- scene ----------
export function createScene(canvas) {
  const g = canvas.getContext("2d");
  const you = {
    walk: WALK.map((rows) => makeSprite(rows, YOU)),
    stand: makeSprite(STAND, YOU),
    stretch: makeSprite(STRETCH, YOU),
    sit: SIT.map((rows) => makeSprite(rows, YOU)),
    eat: EAT.map((rows) => makeSprite(rows, YOU)),
    hang: makeSprite(HANG, YOU),
  };
  const coworker = {
    sit: SIT.map((rows) => makeSprite(rows, COWORKER)),
    eat: EAT.map((rows) => makeSprite(rows, COWORKER)),
  };

  let W = 0;
  let at = {}; // 場所ごとのx座標
  let light = 1;
  const backdrop = document.createElement("canvas");
  let backdropKey = "";

  const px = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  /** 外の物の色。暗い時間ほど夜の色に寄せる。 */
  const lit = (hex, k = light) => {
    const night = rgb("#0c1438");
    return `rgb(${rgb(hex).map((v, n) => Math.round(mix(night[n], v, k))).join(",")})`;
  };
  const put = (s, x, y, right = true) => {
    g.drawImage(right ? s.r : s.l, Math.round(x - s.w / 2), Math.round(y - s.h));
  };

  function resize() {
    const cssW = canvas.clientWidth || 960;
    const cssH = canvas.clientHeight || 360;
    const scale = Math.max(2, Math.round(cssH / H));
    W = Math.max(160, Math.round(cssW / scale));
    canvas.width = W;
    canvas.height = H;
    backdropKey = "";

    // 街は幅360までに収めて中央に置く。広い画面では両脇に木が増える。
    const town = Math.min(W, 360);
    const left = Math.round((W - town) / 2);
    const home = left + Math.round(Math.max(2, town * 0.04));
    const office = left + Math.round(Math.max(64, town * 0.33));
    at = {
      left,
      right: left + town,
      home,
      bed: home + 5,
      table: home + 29,
      office,
      desk: office + 14,
      bar: left + Math.round(town * 0.84),
      far: left + Math.round(town * 0.95),
      trees: [0.66, 0.75, 0.93].map((u) => left + Math.round(town * u)),
      lamp: left + Math.round(town * 0.7),
    };
  }

  // ---------- 遠景 ----------
  function drawBackdrop(m) {
    const key = `${W}:${Math.floor(m.t * 2)}`;
    if (key !== backdropKey) {
      backdropKey = key;
      backdrop.width = W;
      backdrop.height = H;
      const b = backdrop.getContext("2d");
      const img = b.createImageData(W, H);
      const sky = skyAt(m.min);
      const top = rgb(NIGHT);
      const BANDS = 9;
      const bands = Array.from({ length: BANDS + 1 }, (_, i) => {
        const p = i / BANDS;
        return top.map((v, n) => (p < 0.5 ? mix(v, sky.mid[n], p * 2) : mix(sky.mid[n], sky.low[n], p * 2 - 1)));
      });
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const v = clamp(y / HORIZON) * BANDS;
          const i = Math.floor(v);
          const c = bands[Math.min(BANDS, i + (v - i > bayer(x, y) ? 1 : 0))];
          const idx = (y * W + x) * 4;
          img.data[idx] = c[0];
          img.data[idx + 1] = c[1];
          img.data[idx + 2] = c[2];
          img.data[idx + 3] = 255;
        }
      }
      b.putImageData(img, 0, 0);
    }
    g.drawImage(backdrop, 0, 0);
  }

  function disc(cx, cy, r, color) {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r + r * 0.6 - y * y));
      px(cx - half, cy + y, half * 2 + 1, 1, color);
    }
  }

  function drawSky(m) {
    const dark = clamp((0.72 - light) / 0.26);
    if (dark > 0.05) {
      for (let i = 0; i < 34; i++) {
        const twinkle = 0.5 + 0.5 * Math.sin(m.t * 2.1 + i * 1.9);
        if (twinkle > 0.3) px(rnd(i * 3.1) * W, 4 + rnd(i * 7.3) * 50, 1, 1, `rgba(230,240,255,${(dark * twinkle * 0.85).toFixed(2)})`);
      }
    }
    const min = m.min >= 1770 ? m.min - 1440 : m.min;
    const day = (min - 350) / (1112 - 350);
    if (day > 0 && day < 1) {
      const high = Math.sin(day * Math.PI);
      const cx = Math.round(mix(0.25, 0.92, day) * W); // 家とオフィスの間から昇る
      const cy = Math.round(HORIZON + 4 - high * 54);
      const warm = clamp(high * 2.2);
      disc(cx, cy, 9, `rgba(255,226,160,${mix(0.32, 0.16, warm).toFixed(2)})`);
      disc(cx, cy, 6, `rgb(255,${Math.round(mix(168, 240, warm))},${Math.round(mix(84, 190, warm))})`);
    }
    const night = (m.min - 1140) / (1800 - 1140);
    if (night > 0 && night < 1) {
      const cx = Math.round(mix(0.3, 0.8, night) * W);
      const cy = Math.round(HORIZON - 14 - Math.sin(night * Math.PI) * 44);
      const a = clamp(dark * 1.4).toFixed(2);
      // 三日月。欠けた側は塗らず、行ごとに残る幅だけを描く。
      for (let y = -5; y <= 5; y++) {
        const outer = Math.floor(Math.sqrt(28 - y * y));
        const inner = y * y < 20 ? Math.floor(Math.sqrt(20 - y * y)) - 3 : -outer;
        const from = Math.max(-outer, inner);
        px(cx + from, cy + y, outer - from + 1, 1, `rgba(246,240,214,${a})`);
      }
    }
    if (light > 0.62) {
      for (let i = 0; i < 4; i++) {
        const cx = ((m.t * (1.2 + i * 0.35) + rnd(i + 40) * W * 1.3) % (W + 50)) - 25;
        const cy = 26 + i * 9;
        const a = `rgba(255,255,255,${((light - 0.62) * 1.3).toFixed(2)})`;
        px(cx, cy, 18, 3, a);
        px(cx + 4, cy - 2, 9, 2, a);
      }
    }
  }

  function drawFarTown(m) {
    const far = lit("#6f8fb8", clamp(light * 0.8));
    const dusk = clamp((0.84 - light) / 0.3);
    for (let i = 0, x = -4; x < W; i++) {
      const w = 7 + Math.floor(rnd(i + 5) * 10);
      const h = 5 + Math.floor(rnd(i + 19) * 17);
      px(x, HORIZON - h + 4, w, h + 8, far);
      if (dusk > 0.1 && m.min < 1430) {
        for (let wy = HORIZON - h + 6; wy < HORIZON + 2; wy += 3) {
          for (let wx = x + 1; wx < x + w - 1; wx += 3) {
            if (rnd(wx * 13 + wy * 7) > 0.55) px(wx, wy, 1, 1, `rgba(255,224,140,${(dusk * 0.8).toFixed(2)})`);
          }
        }
      }
      x += w + Math.floor(rnd(i + 31) * 6);
    }
    for (let x = 0; x < W; x++) {
      const y = Math.round(HORIZON + 3 + Math.sin(x * 0.045) * 3 + Math.sin(x * 0.11 + 2) * 1.4);
      px(x, y, 1, GROUND - y, lit("#5f9a6c"));
    }
  }

  function drawTree(x, y) {
    const key = `${Math.round(light * 20)}`;
    if (!drawTree.cache || drawTree.key !== key) {
      drawTree.key = key;
      drawTree.cache = makeSprite(TREE, { g: lit("#2f7a4d"), G: lit("#46a066"), L: lit("#74c486"), m: lit("#6b4a30") });
    }
    put(drawTree.cache, x, y);
  }

  function drawGround() {
    px(0, GROUND, W, 1, lit("#e9dcc0"));
    px(0, GROUND + 1, W, 4, lit("#cdbb98"));
    px(0, GROUND + 5, W, 2, lit("#4f8a5c"));
    px(0, GROUND + 7, W, H - GROUND - 7, NIGHT);
    for (let x = 0; x < W; x++) if (bayer(x, 1) > 0.5) px(x, GROUND + 7, 1, 1, lit("#4f8a5c"));
    for (let i = 0, x = at.left - 14; x > -8; i++, x -= 20 + Math.floor(rnd(i + 60) * 16)) drawTree(x, GROUND);
    for (let i = 0, x = at.right + 14; x < W + 8; i++, x += 20 + Math.floor(rnd(i + 80) * 16)) drawTree(x, GROUND);
  }

  // ---------- 建物 ----------
  function drawHome(m) {
    const x = at.home;
    const w = 52;
    const top = GROUND - 30;
    const inside = ["wake", "breakfast", "relax", "dinner", "winddown", "sleep"].includes(m.act);
    const asleep = m.act === "sleep";
    const lamp = inside && !asleep;

    for (let i = 0; i < 13; i++) px(x - 3 + i * 2, top - 1 - i, w + 6 - i * 4, 1, lit(i % 4 === 3 ? "#b8543f" : "#d2694f"));
    px(x + 38, top - 13, 5, 8, lit("#a9b4c6"));
    px(x, top, w, 30, lit("#f1f4f9"));
    px(x + 2, top + 2, w - 4, 28, lamp ? "#ffe9bd" : asleep ? "#222c5c" : lit("#e6dcc8", light * 0.92));
    px(x + w - 2, GROUND - 19, 2, 19, lamp ? "#ffe9bd" : asleep ? "#5d6a94" : lit("#e6dcc8", light * 0.92));
    // 窓と額
    px(x + 9, top + 5, 11, 8, lit("#f1f4f9", lamp ? 1 : light));
    px(x + 10, top + 6, 9, 6, lit("#9fd0f5"));
    px(x + 14, top + 6, 1, 6, lit("#f1f4f9", lamp ? 1 : light));
    if (lamp) {
      px(x + 34, top + 2, 1, 4, "#8a7350");
      px(x + 32, top + 6, 5, 2, "#ffb84a");
    }

    // ベッド
    const shade = asleep ? 0.62 : lamp ? 1 : light;
    px(x + 4, GROUND - 9, 2, 9, lit("#8a5f3d", shade));
    px(x + 25, GROUND - 6, 1, 6, lit("#8a5f3d", shade));
    px(x + 5, GROUND - 4, 21, 2, lit("#8a5f3d", shade));
    px(x + 6, GROUND - 7, 19, 3, lit("#f7f9fd", shade));
    if (asleep) {
      px(x + 6, GROUND - 10, 5, 4, lit("#3b2a24", 0.9));
      px(x + 8, GROUND - 9, 4, 3, lit("#f2c39d", 0.86));
      const breath = Math.sin(m.t * 1.8) > 0 ? 1 : 0;
      px(x + 12, GROUND - 9 - breath, 13, 5 + breath, lit("#2f77ff", 0.72));
      px(x + 12, GROUND - 9 - breath, 2, 5 + breath, lit("#a9c6ff", 0.8));
      for (let i = 0; i < 3; i++) {
        const f = (m.t * 0.4 + i / 3) % 1;
        drawZ(x + 13 + f * 10 + Math.sin(f * 7) * 1.5, GROUND - 14 - f * 26, `rgba(214,228,255,${Math.sin(f * Math.PI).toFixed(2)})`);
      }
    } else {
      px(x + 13, GROUND - 8, 12, 4, lit("#2f77ff", shade * 0.9));
    }

    // テーブルと椅子
    px(x + 25 + 3, GROUND - 5, 6, 1, lit("#8a5f3d", shade));
    px(x + 28, GROUND - 5, 1, 5, lit("#8a5f3d", shade));
    px(x + 36, GROUND - 8, 11, 2, lit("#b98352", shade));
    px(x + 38, GROUND - 6, 1, 6, lit("#8a5f3d", shade));
    px(x + 45, GROUND - 6, 1, 6, lit("#8a5f3d", shade));
    if (m.act === "breakfast" || m.act === "dinner") drawBowl(x + 39, GROUND - 8, m.t);
  }

  function drawZ(x, y, c) {
    px(x, y, 4, 1, c);
    px(x + 2, y + 1, 1, 1, c);
    px(x + 1, y + 2, 1, 1, c);
    px(x, y + 3, 4, 1, c);
  }

  function drawBowl(x, y, t) {
    px(x, y - 3, 6, 1, "#f7f9fd");
    px(x + 1, y - 2, 4, 2, "#d7dfec");
    px(x + 1, y - 4, 4, 1, "#e58f4e");
    for (let i = 0; i < 2; i++) {
      const f = (t * 0.7 + i * 0.5) % 1;
      px(x + 2 + i * 2 + Math.round(Math.sin(f * 6)), y - 6 - f * 5, 1, 1, `rgba(120,132,160,${(1 - f).toFixed(2)})`);
    }
  }

  function drawOffice(m) {
    const x = at.office;
    const w = 50;
    const top = GROUND - 44;
    const open = ["commute", "work", "lunch", "walk", "meeting", "toPark"].includes(m.act);
    const wall = open ? "#eaf1fb" : lit("#4c5f8c", light);
    px(x, top, w, 44, lit("#c5d0e2"));
    px(x - 1, top - 2, w + 2, 2, lit("#93a3c0"));
    // 上の階
    for (let i = 0; i < 6; i++) {
      const on = light < 0.85 && m.min > 1000 && m.min < 1300 && rnd(i + 3) > 0.4;
      px(x + 4 + i * 7, top + 4, 5, 7, on ? "#ffe39a" : lit("#7fb2e6"));
    }
    px(x, top + 14, w, 1, lit("#93a3c0"));
    // 1階の室内。左右が出入口
    px(x + 2, top + 16, w - 4, 28, wall);
    px(x, GROUND - 19, 2, 19, wall);
    px(x + w - 2, GROUND - 19, 2, 19, wall);
    const shade = open ? 1 : light * 0.8;
    // ホワイトボード
    px(x + 17, top + 18, 17, 8, lit("#8fa0bd", shade));
    px(x + 18, top + 19, 15, 6, lit("#ffffff", shade));
    if (m.act === "meeting") {
      const bars = [4, 7, 10].slice(0, 1 + Math.floor(m.p * 3));
      bars.forEach((len, i) => px(x + 20, top + 20 + i * 2, len, 1, i === 1 ? "#0055ff" : "#9aa8c2"));
    }
    // 机と椅子
    px(x + 13, GROUND - 5, 6, 1, lit("#5b6b8c", shade));
    px(x + 13, GROUND - 5, 1, 5, lit("#5b6b8c", shade));
    px(x + 32, GROUND - 5, 6, 1, lit("#5b6b8c", shade));
    px(x + 37, GROUND - 5, 1, 5, lit("#5b6b8c", shade));
    px(x + 20, GROUND - 8, 11, 2, lit("#b98352", shade));
    px(x + 22, GROUND - 6, 1, 6, lit("#8a5f3d", shade));
    px(x + 28, GROUND - 6, 1, 6, lit("#8a5f3d", shade));

    if (m.act === "lunch") {
      drawBowl(x + 20, GROUND - 8, m.t);
      drawBowl(x + 26, GROUND - 8, m.t + 0.4);
    } else {
      px(x + 23, GROUND - 13, 1, 5, lit("#39445f", shade));
      px(x + 24, GROUND - 9, 5, 1, lit("#39445f", shade));
      if (m.act === "work") px(x + 22, GROUND - 12, 1, 3, "#7fc4ff");
    }
    if (m.act === "lunch") put(coworker.eat[Math.floor(m.t * 1.6 + 1) % 2], x + 36, GROUND, false);
    if (m.act === "meeting") {
      put(coworker.sit[Math.floor(m.t * 2) % 2], x + 36, GROUND, false);
      if (Math.floor(m.t / 1.4) % 2 === 0) drawTalk(x + 34, GROUND - 20);
      else drawTalk(x + 12, GROUND - 20);
    }
  }

  function drawTalk(x, y) {
    px(x - 4, y - 4, 9, 5, "#5b6b8c");
    for (let i = 0; i < 3; i++) px(x - 2 + i * 2, y - 2, 1, 1, "#ffffff");
  }

  function drawPark() {
    at.trees.forEach((x) => drawTree(x, GROUND));
    // 街灯
    px(at.lamp, GROUND - 26, 1, 26, lit("#8794ad"));
    px(at.lamp - 1, GROUND - 28, 3, 2, light < 0.8 ? "#ffe39a" : lit("#dfe6f0"));
    if (light < 0.8) {
      const a = clamp((0.8 - light) / 0.3) * 0.13;
      for (let i = 0; i < 26; i += 2) px(at.lamp - 2 - i / 3, GROUND - 26 + i, 5 + (i * 2) / 3, 2, `rgba(255,222,140,${a.toFixed(2)})`);
    }
    // 鉄棒
    const c = lit("#d5deec", Math.max(light, 0.75));
    px(at.bar - 9, GROUND - 27, 1, 27, c);
    px(at.bar + 9, GROUND - 27, 1, 27, c);
    px(at.bar - 9, GROUND - 27, 19, 1, c);
  }

  // ---------- 人 ----------
  function walkTo(from, to, p) {
    const x = mix(from, to, clamp(p));
    if (p >= 1) return { x, sprite: you.stand, right: to >= from };
    return { x, sprite: you.walk[Math.floor(Math.abs(x - from) / 3.2) % 4], right: to >= from };
  }

  /** いまの行動での位置と姿勢。null なら別に描く（就寝中・懸垂中）。 */
  function pose(m) {
    const type = Math.floor(m.t * 6) % 2;
    const bite = Math.floor(m.t * 1.6) % 2;
    switch (m.act) {
      case "wake":
        return { x: at.table, sprite: you.stretch, right: true };
      case "relax":
        return { x: at.table, sprite: you.sit[0], right: true };
      case "breakfast":
      case "dinner":
        return { x: at.table, sprite: you.eat[bite], right: true };
      case "commute":
        return walkTo(at.table, at.desk, m.p * 1.04);
      case "work":
        return { x: at.desk, sprite: you.sit[m.notice ? 0 : type], right: true };
      case "lunch":
        return { x: at.desk, sprite: you.eat[bite], right: true };
      case "walk":
        return m.p < 0.5 ? walkTo(at.desk, at.far, m.p * 2) : walkTo(at.far, at.desk, m.p * 2 - 1);
      case "meeting":
        return { x: at.desk, sprite: you.sit[Math.floor(m.t * 2 + 1) % 2], right: true };
      case "toPark":
        return walkTo(at.desk, at.bar, m.p * 1.15);
      case "train":
        return null;
      case "goHome":
        return walkTo(at.bar, at.table, m.p * 1.04);
      case "winddown":
        return m.p < 0.5
          ? { x: at.table, sprite: you.stretch, right: true }
          : walkTo(at.table, at.bed + 14, (m.p - 0.5) * 2.4);
      default:
        return null;
    }
  }

  function drawPullUp(m) {
    const barY = GROUND - 27;
    const up = 0.5 - 0.5 * Math.cos(m.p * 8 * Math.PI * 1.25);
    const y = Math.round(mix(barY + 4, barY - 3, up));
    const shoulder = y + 6;
    for (const side of [-1, 1]) {
      const hand = at.bar + side * 5;
      const low = Math.max(barY, shoulder);
      px(side < 0 ? hand : hand - 1, Math.min(barY, shoulder), 1, low - Math.min(barY, shoulder) + 1, YOU.c);
      px(side < 0 ? hand : hand - 1, barY - 1, 1, 2, YOU.f);
    }
    put(you.hang, at.bar, y + you.hang.h);
    return y;
  }

  /** LIFE OS からの通知。ヒーローの提案カードと同じ、白地に青い帯。 */
  function drawNotice(x, y, m) {
    const bob = Math.floor(m.t * 3) % 2;
    const bx = Math.round(clamp(x - 9, 1, W - 20));
    const by = Math.round(y - 13 - bob);
    px(bx, by, 19, 10, "#0055ff");
    px(bx + 3, by + 1, 15, 8, "#ffffff");
    px(bx + 5, by + 3, 6, 1, "#0055ff");
    px(bx + 5, by + 5, 11, 2, "#1c2030");
    px(x - 1, by + 10, 3, 1, "#0055ff");
    px(x, by + 11, 1, 1, "#0055ff");
  }

  function drawPerson(m) {
    const who = pose(m);
    let headY = GROUND - 16;
    let x = at.bar;
    if (m.act === "train") {
      headY = drawPullUp(m);
    } else if (who) {
      put(who.sprite, who.x, GROUND, who.right);
      headY = GROUND - who.sprite.h;
      x = Math.round(who.x);
    } else {
      return;
    }
    if (m.notice) drawNotice(x, headY, m);
  }

  // ---------- 1日のバー ----------
  /** 6:00〜24:00。灰=固定の予定、青=LIFE OSの提案、白=今。 */
  function drawRail(m) {
    const x0 = Math.max(8, at.left + 4);
    const x1 = Math.min(W - 8, at.right - 4);
    const toX = (min) => Math.round(mix(x0, x1, clamp((min - 360) / 1080)));
    px(x0, RAIL_Y + 1, x1 - x0, 1, "#2a3766");
    DAY.forEach((step, i) => {
      const next = DAY[i + 1];
      if (!step.kind || step.from >= 1440) return;
      const end = next ? next.from : 1440;
      const a = toX(step.from);
      const past = m.min >= step.from || m.min > 1440;
      const color = step.kind === "proposed" ? (past ? "#4d8bff" : "#2a56b8") : past ? "#8d9ac0" : "#4a5788";
      px(a, RAIL_Y, Math.max(2, toX(end) - a - 1), 3, color);
    });
    if (m.min <= 1440) {
      const x = toX(m.min);
      px(x - 1, RAIL_Y - 4, 3, 1, "#ffffff");
      px(x, RAIL_Y - 3, 1, 8, "#ffffff");
    }
  }

  function render(rawT) {
    if (!W) resize();
    const m = momentAt(rawT);
    light = skyAt(m.min).light;
    drawBackdrop(m);
    drawSky(m);
    drawFarTown(m);
    drawGround();
    drawPark();
    drawHome(m);
    drawOffice(m);
    drawPerson(m);
    drawRail(m);
    return m;
  }

  return { resize, render };
}

/**
 * フッターのキャンバスと、時刻・行動の表示を初期化する。
 * IntersectionObserver で画面内にある間だけ 15fps で描画し、
 * prefers-reduced-motion では散歩中の1コマを静止表示する。
 */
export function initDayFooter() {
  const canvas = document.getElementById("day-scene");
  const clock = document.getElementById("day-clock");
  const label = document.getElementById("day-label");
  if (!canvas) return;

  const FRAME = 1000 / 15;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scene = createScene(canvas);
  let t = WALK_START - 3; // 午後の仕事中。すぐに 14:30 の散歩の提案が届く。
  let last = 0;
  let raf = 0;
  let visible = false;

  const draw = () => {
    const m = scene.render(t);
    if (clock) clock.textContent = clockText(m.min);
    if (label && label.textContent !== m.label) {
      label.textContent = m.label;
      label.classList.toggle("is-proposed", m.kind === "proposed");
    }
  };

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = now - last;
    if (dt < FRAME - 2) return;
    last = now;
    t += Math.min(dt, 200) / 1000;
    draw();
  };

  const sync = () => {
    cancelAnimationFrame(raf);
    if (still.matches) t = WALK_START + 3;
    draw();
    if (visible && !still.matches) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };

  if (typeof IntersectionObserver === "function") {
    new IntersectionObserver(([entry]) => {
      visible = Boolean(entry && entry.isIntersecting);
      sync();
    }).observe(canvas);
  } else {
    visible = true;
    sync();
  }

  if (typeof still.addEventListener === "function") {
    still.addEventListener("change", sync);
  }

  let width = canvas.clientWidth;
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(() => {
      if (canvas.clientWidth === width) return;
      width = canvas.clientWidth;
      scene.resize();
      draw();
    }).observe(canvas);
  }

  scene.resize();
  draw();
}
