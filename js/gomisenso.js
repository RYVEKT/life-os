/**
 * フッターのピクセルアニメーション「東京ごみ戦争」(1973.05.22)。
 * 構図: 左(西)=都心・杉並側（東京タワー遠景・清掃工場）、中央=東京湾連絡橋と清掃車列、
 * 中央右=江東区・15号地搬入口の検問バリケードとプラカード隊、右(東)=夢の島（埋立地から緑の公園へ）。
 * 描画はすべて時刻 t(秒) の純関数なので、任意の時点を再現できる。
 * 背景上端色 NIGHT (#0a1230) をフッター背景と同色にして継ぎ目なくつなぐ。
 */

export const LOOP = 64;
const H = 120;
const HORIZON = 66;
const NIGHT = "#0a1230"; // フッター背景と同色

// ---------- math ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const ease = (t, a, b) => {
  const p = ramp(t, a, b);
  return p * p * (3 - 2 * p);
};
const mix = (a, b, p) => a + (b - a) * p;
const rnd = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// ---------- sprites (右向き) ----------
function makeSprite(rows, pal) {
  const w = Math.max(...rows.map((r) => r.length));
  const build = (flip) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = rows.length;
    const g = c.getContext("2d");
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (!pal[ch]) continue;
        g.fillStyle = pal[ch];
        g.fillRect(flip ? w - 1 - x : x, y, 1, 1);
      }
    });
    return c;
  };
  return { r: build(false), l: build(true), w, h: rows.length };
}

// 1970年代・東京都清掃車 (パッカー車 20x11)
const TRUCK_BODY = [
  "..bbbbbbbbbbb.......",
  ".bwwwwwwwwwwwb.bbbb.",
  ".bwwwwwwwwwwwb.bgggb",
  ".bbbbbbbbbbbbb.bgggb",
  "bbbbbbbbbbbbbb.bbbbb",
  "bwwwwwwwwwwwwwbbbbbb",
  "bbbbbbbbbbbbbbbbbbby",
  "kkkkkkkkkkkkkkkkkkkk",
  "..kkk..........kkk..",
  ".ksssk........ksssk.",
  "..kkk..........kkk..",
];

const TRUCK_BODY_ALT = [
  "..bbbbbbbbbbb.......",
  ".bwwwwwwwwwwwb.bbbb.",
  ".bwwwwwwwwwwwb.bgggb",
  ".bbbbbbbbbbbbb.bgggb",
  "bbbbbbbbbbbbbb.bbbbb",
  "bwwwwwwwwwwwwwbbbbbb",
  "bbbbbbbbbbbbbbbbbbby",
  "kkkkkkkkkkkkkkkkkkkk",
  "..kkk..........kkk..",
  ".ksksk........ksksk.",
  "..kkk..........kkk..",
];

// ブルドーザー (18x10)
const DOZER = [
  "......yyyyyy......",
  "......yggggy......",
  "......yggggy....m.",
  "..yyyyyyyyyy....m.",
  ".yyyyyyyyyyyymmmm.",
  ".yyyyyyyyyyyyy..m.",
  ".ykkkkkkkyyyyy..m.",
  "kkkkkkkkkkkkk...mm",
  "ksksksksksksk.....",
  ".kkkkkkkkkkk......",
];

// 江東区民・区議（鉢巻き＋プラカード掲揚）
const PROTESTER_A = [
  "..wwwwwww.",
  "..wrrrrrw.",
  "..wwwwwww.",
  ".....p....",
  "..hh.p....",
  "..ff.p....",
  ".ccccp....",
  ".cccc.....",
  "..tt......",
  ".t..t.....",
  ".k..k.....",
];

const PROTESTER_B = [
  "..........",
  "..wwwwwww.",
  "..wrrrrrw.",
  "..wwwwwww.",
  "..hh.p....",
  "..ff.p....",
  ".ccccp....",
  ".cccc.....",
  "..tt......",
  "..tt......",
  "..kk......",
];

// 立ち話・対話する人々（自区内処理の合意）
const CITIZEN_STAND = [
  "..........",
  "..........",
  "..........",
  "..........",
  "..kk......",
  "..ff......",
  ".cccc.....",
  ".cccc.....",
  "..tt......",
  "..tt......",
  "..kk......",
];

// ゴミ袋の山（杉並側・一時堆積用 9x6）
const TRASH_PILE = [
  "...www...",
  "..wwwww..",
  ".wbbwwwb.",
  "wwbbwwbbb",
  "wwwwbbwww",
  "kkkkkkkkk",
];

// 夢の島公園の若木（再生フェーズ用 7x9）
const TREE_SPRITE = [
  "..ggg..",
  ".gGGGg.",
  "gGGgGGg",
  "ggGGGgg",
  ".ggggg.",
  "...m...",
  "...m...",
  "...m...",
  "..mmm..",
];

// ---------- timeline ----------
/** [t, 中空, 地平線, 地面の明るさ] */
const SKY = [
  [0, "#1d3568", "#8da6bd", 0.74],
  [9, "#2d60ae", "#c7dce8", 0.98],
  [28, "#295db8", "#d7e6ec", 1.0],
  [42, "#3f5ba4", "#f2cb8a", 0.94],
  [51, "#5c3e7a", "#f28549", 0.8],
  [58, "#31265b", "#b0455c", 0.58],
  [64, "#131a42", "#28285a", 0.42],
];

// 06:00 -> 20:00 (1973.05.22 東京ごみ戦争・夢の島搬入阻止の一日)
const CLOCK = [
  [0, 360],
  [14, 510],
  [32, 750],
  [48, 990],
  [64, 1200],
];

export function clockAt(t) {
  const ct = ((t % LOOP) + LOOP) % LOOP;
  let i = 0;
  for (let n = 0; n < CLOCK.length - 1; n++) {
    if (ct >= CLOCK[n][0] && ct < CLOCK[n + 1][0]) {
      i = n;
      break;
    }
  }
  const a = CLOCK[i];
  const b = CLOCK[i + 1] || a;
  const m = Math.floor(mix(a[1], b[1], ramp(ct, a[0], b[0])) / 10) * 10;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function skyAt(t) {
  let i = 0;
  while (i < SKY.length - 2 && t >= SKY[i + 1][0]) i++;
  const a = SKY[i];
  const b = SKY[i + 1];
  const p = ramp(t, a[0], b[0]);
  const lerp = (x, y) => rgb(x).map((v, n) => mix(v, rgb(y)[n], p));
  return { mid: lerp(a[1], b[1]), low: lerp(a[2], b[2]), light: mix(a[3], b[3], p) };
}

// ---------- scene ----------
export function createScene(canvas) {
  const g = canvas.getContext("2d");

  const truckBlue = [
    makeSprite(TRUCK_BODY, {
      b: "#2b6cb0",
      w: "#eef3f8",
      g: "#90cdf4",
      y: "#f6e05e",
      k: "#1a202c",
      s: "#a0aec0",
    }),
    makeSprite(TRUCK_BODY_ALT, {
      b: "#2b6cb0",
      w: "#eef3f8",
      g: "#90cdf4",
      y: "#f6e05e",
      k: "#1a202c",
      s: "#cbd5e0",
    }),
  ];

  const truckTeal = [
    makeSprite(TRUCK_BODY, {
      b: "#2c7a7b",
      w: "#edf2f7",
      g: "#b2f5ea",
      y: "#f6e05e",
      k: "#1a202c",
      s: "#a0aec0",
    }),
    makeSprite(TRUCK_BODY_ALT, {
      b: "#2c7a7b",
      w: "#edf2f7",
      g: "#b2f5ea",
      y: "#f6e05e",
      k: "#1a202c",
      s: "#cbd5e0",
    }),
  ];

  const dozerSprite = makeSprite(DOZER, {
    y: "#e2a926",
    g: "#a8d8f0",
    m: "#718096",
    k: "#222630",
    s: "#8e99a8",
  });

  const protesters = [
    { c: "#2f4f8f", r: "#d64545" },
    { c: "#3f624d", r: "#0055ff" },
    { c: "#5a4b3c", r: "#d64545" },
  ].map(({ c, r }) => [
    makeSprite(PROTESTER_A, {
      w: "#f4f5f7",
      r,
      p: "#7a5c3e",
      h: "#f4f5f7",
      f: "#e6b48c",
      c,
      t: "#2d3748",
      k: "#171923",
    }),
    makeSprite(PROTESTER_B, {
      w: "#f4f5f7",
      r,
      p: "#7a5c3e",
      h: "#f4f5f7",
      f: "#e6b48c",
      c,
      t: "#2d3748",
      k: "#171923",
    }),
  ]);

  const citizenA = makeSprite(CITIZEN_STAND, {
    k: "#1b1e2b",
    f: "#e6b48c",
    c: "#35548c",
    t: "#2d3748",
  });
  const citizenB = makeSprite(CITIZEN_STAND, {
    k: "#1b1e2b",
    f: "#e6b48c",
    c: "#4f6d5c",
    t: "#2d3748",
  });

  const trashPile = makeSprite(TRASH_PILE, {
    w: "#e8edf2",
    b: "#8ab4e8",
    k: "#4a5568",
  });

  const treeSprite = makeSprite(TREE_SPRITE, {
    g: "#2f6b44",
    G: "#55a064",
    m: "#5c4028",
  });

  let W = 0;
  let backdrop = document.createElement("canvas");
  let backdropKey = "";

  const px = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  const put = (s, x, y, right = true) => {
    g.drawImage(right ? s.r : s.l, Math.round(x - s.w / 2), Math.round(y - s.h));
  };

  // Road deck height across the scene
  const ROAD_Y = 92;

  // Yumenoshima landfill mound profile on the right (u = 0.66..1.0), rising gently above HORIZON
  const moundY = (x) => {
    const u = x / W;
    if (u < 0.66) return ROAD_Y;
    const s = clamp((u - 0.66) / 0.34);
    const hill = Math.sin(s * Math.PI) * 28;
    const ridge = ease(u, 0.75, 0.98) * 12;
    return Math.round(ROAD_Y - hill - ridge + Math.sin(u * 38) * 0.9);
  };

  function drawBackdrop(t) {
    const key = `${W}:${Math.floor(t * 2)}`;
    if (key === backdropKey) return;
    backdropKey = key;
    backdrop.width = W;
    backdrop.height = H;
    const b = backdrop.getContext("2d");
    const img = b.createImageData(W, H);
    const { mid, low, light } = skyAt(t);
    const top = rgb(NIGHT);
    const BANDS = 9;
    const bands = Array.from({ length: BANDS + 1 }, (_, i) => {
      const p = i / BANDS;
      return top.map((v, n) => (p < 0.5 ? mix(v, mid[n], p * 2) : mix(mid[n], low[n], p * 2 - 1)));
    });
    const lit = (hex) => rgb(hex).map((v, n) => mix(top[n], v, light));

    const WATER_HI = lit("#39628f");
    const WATER_LO = lit("#244269");
    const WATER_GLINT = lit("#e8b684");
    const LAND_DARK = lit("#4a525c");
    const ROAD_TOP = lit("#6e7782");
    const ROAD_BODY = lit("#4c535c");
    const MOUND_TOP = lit("#7c7258");
    const MOUND_MID = lit("#625845");
    const MOUND_LO = lit("#52493a");
    const MOUND_GREEN = lit("#487346");
    const FOREGROUND = lit("#262d38");
    const greenFactor = ease(t, 40, 56);
    const sunsetGlint = ease(t, 40, 48) * (1 - ease(t, 55, 61));

    for (let x = 0; x < W; x++) {
      const u = x / W;
      const my = moundY(x);
      for (let y = 0; y < H; y++) {
        const d = bayer(x, y);
        let c;
        if (y >= ROAD_Y) {
          // Paved bay road runs continuously across the entire scene
          if (y < ROAD_Y + 8) {
            c = y === ROAD_Y ? ROAD_TOP : ROAD_BODY;
          } else if (y < ROAD_Y + 12) {
            c = LAND_DARK;
          } else {
            c = FOREGROUND;
          }
        } else if (u >= 0.66 && y >= my) {
          // Yumenoshima landfill mound behind the road (rises naturally above horizon!)
          const depth = y - my;
          if (depth < 5 && greenFactor > d * 0.85) {
            c = MOUND_GREEN;
          } else if (depth < 7) {
            c = MOUND_TOP;
          } else {
            c = (depth + rnd(x * 3 + y * 5) * 4) > 16 ? MOUND_LO : MOUND_MID;
          }
        } else if (y < HORIZON) {
          const v = clamp(y / HORIZON) * BANDS;
          const i = Math.floor(v);
          c = bands[Math.min(BANDS, i + (v - i > d ? 1 : 0))];
        } else {
          // Tokyo Bay water with crisp horizontal shimmer
          const wp = clamp((y - HORIZON) / (ROAD_Y - HORIZON));
          const rowSeed = rnd(y * 19.3) * 100;
          const shimmer = Math.sin(x * 0.22 + rowSeed + t * 0.8) * 0.5 + 0.5;
          const rowBreak = (y % 3 === 0) && shimmer > 0.82 && wp < 0.7;
          if (sunsetGlint > 0.15 && rowBreak && rnd(x * 0.4 + y * 7) > 0.45) {
            c = WATER_GLINT;
          } else {
            c = wp + shimmer * 0.22 > d ? WATER_LO : WATER_HI;
          }
        }
        const idx = (y * W + x) * 4;
        img.data[idx] = c[0];
        img.data[idx + 1] = c[1];
        img.data[idx + 2] = c[2];
        img.data[idx + 3] = 255;
      }
    }
    b.putImageData(img, 0, 0);
  }

  function drawSkylineAndLandmarks(t) {
    const { light } = skyAt(t);
    const dusk = ease(t, 44, 58);
    const bldgCol = `rgb(${Math.round(mix(18, 48, light))}, ${Math.round(mix(24, 62, light))}, ${Math.round(mix(48, 86, light))})`;
    const bldgFar = `rgb(${Math.round(mix(16, 62, light))}, ${Math.round(mix(22, 76, light))}, ${Math.round(mix(46, 102, light))})`;

    // Stars at night/twilight
    if (dusk > 0.2) {
      for (let i = 0; i < 28; i++) {
        const sx = Math.floor(rnd(i * 3.1) * W);
        const sy = Math.floor(4 + rnd(i * 7.3) * 32);
        const tw = 0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.9);
        if (tw > 0.35) {
          px(sx, sy, 1, 1, `rgba(230, 240, 255, ${(dusk * tw * 0.85).toFixed(2)})`);
        }
      }
    }

    // Far Tokyo skyline blocks (left half)
    for (let i = 0; i < 16; i++) {
      const bx = Math.round(W * (0.01 + i * 0.032));
      const bw = 6 + Math.floor(rnd(i + 5) * 9);
      const bh = 8 + Math.floor(rnd(i + 19) * 18);
      px(bx, HORIZON - bh, bw, bh, bldgFar);
      // Warm lit windows at dusk
      if (dusk > 0.25) {
        for (let wy = HORIZON - bh + 2; wy < HORIZON - 2; wy += 3) {
          for (let wx = bx + 1; wx < bx + bw - 1; wx += 3) {
            if (rnd(wx * 13 + wy * 7) > 0.45) {
              px(wx, wy, 1, 1, `rgba(255, 224, 140, ${(dusk * 0.85).toFixed(2)})`);
            }
          }
        }
      }
    }

    // Iconic 1970s Tokyo Tower silhouette on far left (u = 0.085)
    const tx = Math.round(W * 0.085);
    const tBase = HORIZON;
    for (let dy = 0; dy < 32; dy++) {
      const half = Math.max(1, Math.round((32 - dy) * 0.16));
      const stripe = Math.floor(dy / 5) % 2 === 0;
      const col = stripe
        ? `rgb(${Math.round(mix(90, 195, light))}, ${Math.round(mix(38, 68, light))}, ${Math.round(mix(48, 62, light))})`
        : `rgb(${Math.round(mix(120, 225, light))}, ${Math.round(mix(128, 228, light))}, ${Math.round(mix(150, 234, light))})`;
      px(tx - half, tBase - dy, half * 2 + 1, 1, col);
    }
    px(tx - 3, tBase - 14, 7, 2, bldgCol);
    px(tx, tBase - 38, 1, 7, "#d8dee9");
    if (Math.sin(t * 4.5) > 0) {
      px(tx, tBase - 39, 1, 1, "#ff4d4d");
    }

    // Modern Ward Incineration Plant (清掃工場 — 「自区内処理の原則」の象徴) at u = 0.21
    const plantX = Math.round(W * 0.21);
    const plantActive = ease(t, 33, 40);
    px(plantX - 18, ROAD_Y - 18, 36, 18, bldgCol);
    px(plantX - 16, ROAD_Y - 22, 22, 4, bldgFar);
    for (let wx = plantX - 14; wx <= plantX + 12; wx += 4) {
      const litCol = plantActive > 0.2 || dusk > 0.3 ? "#ffe69c" : "#7c94b8";
      px(wx, ROAD_Y - 13, 2, 3, litCol);
      px(wx, ROAD_Y - 8, 2, 3, litCol);
    }
    const sx = plantX + 10;
    for (let dy = 0; dy < 44; dy++) {
      const w = dy < 16 ? 4 : 3;
      const isRed = Math.floor(dy / 6) % 2 === 0;
      px(sx, ROAD_Y - 18 - dy, w, 1, isRed ? "#c84646" : "#e8edf2");
    }
    if (plantActive > 0.05) {
      for (let i = 0; i < 6; i++) {
        const phase = (t * 0.55 + i * 0.17) % 1;
        const pxX = sx + 1 + phase * 22 + Math.sin(t * 1.4 + i) * 2;
        const pxY = ROAD_Y - 63 - phase * 18;
        const rad = Math.round(2 + phase * 3);
        const alpha = (1 - phase) * plantActive * 0.72;
        px(pxX, pxY, rad, rad - 1, `rgba(235, 244, 255, ${alpha.toFixed(2)})`);
      }
    }

    // Causeway bridge piers in Tokyo Bay (u = 0.29..0.63)
    const pierStart = Math.round(W * 0.29);
    const pierEnd = Math.round(W * 0.62);
    for (let bx = pierStart; bx <= pierEnd; bx += 26) {
      px(bx, ROAD_Y + 8, 3, 18, "#1d2430");
      px(bx + 1, ROAD_Y - 14, 1, 14, "#718096");
      px(bx - 1, ROAD_Y - 14, 4, 1, "#a0aec0");
      if (dusk > 0.2) {
        px(bx, ROAD_Y - 13, 2, 2, `rgba(255, 226, 138, ${dusk.toFixed(2)})`);
        px(bx - 2, ROAD_Y - 11, 6, 4, `rgba(255, 210, 110, ${(dusk * 0.18).toFixed(2)})`);
      }
    }

    // Dashed road centerline across the entire causeway & approach road
    for (let rx = 4; rx < W - 4; rx += 10) {
      px(rx, ROAD_Y + 4, 5, 1, "#cbd5e0");
    }
  }

  function drawCheckpointGate(t) {
    // Gate at u = 0.59 (江東区・夢の島15号埋立地搬入口)
    const gx = Math.round(W * 0.59);
    const blocked = t >= 13 && t < 35;
    const barAngle = blocked
      ? ease(t, 13, 15.5) * (1 - ease(t, 33, 35.5))
      : 0;

    // Gate booth
    px(gx + 4, ROAD_Y - 15, 11, 15, "#e2e8f0");
    px(gx + 3, ROAD_Y - 17, 13, 2, "#2b6cb0");
    px(gx + 6, ROAD_Y - 12, 7, 5, "#90cdf4");
    // Signpost ("15号地")
    px(gx + 17, ROAD_Y - 18, 1, 18, "#a0aec0");
    px(gx + 14, ROAD_Y - 22, 9, 5, "#ffffff");
    px(gx + 15, ROAD_Y - 20, 7, 1, "#0055ff");

    // Signal lamp
    px(gx + 2, ROAD_Y - 14, 2, 2, blocked ? "#e53e3e" : "#38a169");

    // Barrier pole
    const pivotX = gx + 3;
    const pivotY = ROAD_Y - 6;
    const len = 14;
    const rad = mix(-Math.PI / 2, -Math.PI, barAngle);
    for (let i = 0; i < len; i++) {
      const bx = pivotX + Math.cos(rad) * i;
      const by = pivotY + Math.sin(rad) * i;
      px(bx, by, 2, 2, Math.floor(i / 2) % 2 === 0 ? "#ecc94b" : "#1a202c");
    }

    // Koto Ward protesters with placards during blockade (t = 12..36)
    const marchIn = ease(t, 11.5, 15.5);
    const disperse = ease(t, 34, 38);
    const presence = marchIn * (1 - disperse);
    if (presence > 0.02) {
      const count = 4;
      for (let i = 0; i < count; i++) {
        const targetX = gx - 4 - i * 8;
        const pxX = mix(gx + 24, targetX, presence);
        const frame = Math.floor(t * 3 + i) % 2;
        const pSprite = protesters[i % protesters.length][frame];
        put(pSprite, pxX, ROAD_Y + 1, false);
      }
      if (presence > 0.65) {
        const bx = gx - 26;
        const by = ROAD_Y - 16 + (Math.floor(t * 2) % 2);
        px(bx, by, 24, 6, "#f7fafc");
        px(bx + 2, by + 2, 20, 2, "#c53030");
        px(bx + 1, by + 6, 1, 10, "#7a5c3e");
        px(bx + 22, by + 6, 1, 10, "#7a5c3e");
      }
    }

    // Peaceful dialogue / agreement figures at gate during Act 3 (t = 35..46)
    if (t >= 34.5 && t < 48) {
      const fade = ease(t, 34.5, 36.5) * (1 - ease(t, 45, 48));
      if (fade > 0.1) {
        put(citizenA, gx - 4, ROAD_Y + 1, true);
        put(citizenB, gx + 2, ROAD_Y + 1, false);
      }
    }
  }

  function drawTrucks(t) {
    const dusk = ease(t, 44, 58);
    const gateStopX = W * 0.51;
    const blocked = t >= 13.5 && t < 35;

    // 4 queued eastbound trucks + 1 returning westbound truck during blockade
    const truckCount = 4;
    for (let i = 0; i < truckCount; i++) {
      const spritePair = i % 2 === 0 ? truckBlue : truckTeal;
      let x;
      let y = ROAD_Y + 2;
      let facingRight = true;
      let moving = true;

      if (t < 13.5) {
        x = ((t * 14 + i * (W * 0.26)) % (W + 32)) - 16;
      } else if (blocked) {
        const queueTarget = gateStopX - i * 28;
        const approach = ease(t, 13.5, 18.5 + i * 0.8);
        const startX = clamp(queueTarget - 45, -20, gateStopX);
        x = mix(startX, queueTarget, approach);
        moving = approach < 0.98;
      } else {
        const resumeT = t - 35;
        const startQueue = gateStopX - i * 28;
        x = ((startQueue + resumeT * 15) % (W + 36)) - 18;
        moving = true;
      }

      if (x < -22 || x > W + 22) continue;

      const frame = moving ? Math.floor(t * 6 + i) % 2 : 0;
      put(spritePair[frame], x, y, facingRight);

      if (!moving && Math.floor(t * 4 + i) % 3 === 0) {
        px(x - 11, y - 4 - (Math.floor(t * 6 + i) % 3), 2, 2, "rgba(210, 220, 232, 0.55)");
      }

      if (dusk > 0.25) {
        px(x + 10, y - 5, 5, 2, `rgba(255, 236, 153, ${(dusk * 0.65).toFixed(2)})`);
      }
    }

    // Separate westbound turned-back truck in the foreground return lane during peak blockade
    if (t >= 20 && t < 33) {
      const turnP = ease(t, 20, 32);
      const rx = mix(gateStopX - 6, -24, turnP);
      const ry = ROAD_Y + 6;
      const frame = Math.floor(t * 6) % 2;
      put(truckBlue[frame], rx, ry, false);
    }
  }

  function drawSuginamiBags(t) {
    // Temporary uncollected bags on far-left Suginami curbside during blockade (t = 16..38)
    const pileUp = ease(t, 16, 28);
    const cleared = ease(t, 35, 42);
    const level = pileUp * (1 - cleared);
    if (level <= 0.05) return;

    const baseX = Math.round(W * 0.055);
    const count = Math.ceil(level * 3);
    for (let i = 0; i < count; i++) {
      put(trashPile, baseX + i * 11, ROAD_Y + 1, true);
    }
  }

  function drawYumenoshima(t) {
    // Bulldozer working cleanly on the Yumenoshima ridge (u = 0.77..0.89)
    const dozerPatrol = 0.5 + 0.5 * Math.sin(t * 0.42);
    const dx = mix(W * 0.77, W * 0.89, dozerPatrol);
    const facingRight = Math.cos(t * 0.42) >= 0;
    const dy = moundY(dx) + 2;
    put(dozerSprite, dx, dy, facingRight);

    // Green saplings emerging in Act 4 (symbolizing Yumenoshima Park rebirth)
    const rebirth = ease(t, 42, 54);
    if (rebirth > 0.1) {
      const spots = [0.72, 0.8, 0.87, 0.94];
      spots.forEach((u, idx) => {
        if (rebirth > idx * 0.22) {
          const tx = Math.round(W * u);
          const ty = moundY(tx) + 2;
          put(treeSprite, tx, ty, true);
        }
      });
    }
  }

  function drawSeagulls(t) {
    for (let i = 0; i < 6; i++) {
      const speed = 7 + rnd(i + 2) * 5;
      const gx = ((t * speed + rnd(i * 5) * W) % (W + 24)) - 12;
      const gy = 16 + rnd(i * 9) * 28 + Math.sin(t * 1.8 + i) * 2.2;
      const wingUp = Math.floor(t * 4 + i * 1.3) % 2 === 0;
      const col = "#e6eef8";
      px(gx, gy, 1, 1, col);
      px(gx - 1, wingUp ? gy - 1 : gy + 1, 1, 1, col);
      px(gx + 1, wingUp ? gy - 1 : gy + 1, 1, 1, col);
    }
  }

  function resize() {
    const cssW = canvas.clientWidth || 960;
    const cssH = canvas.clientHeight || 360;
    const scale = Math.max(2, Math.round(cssH / H));
    W = Math.max(240, Math.round(cssW / scale));
    canvas.width = W;
    canvas.height = H;
    backdropKey = "";
  }

  function render(rawT) {
    if (!W) resize();
    const t = ((rawT % LOOP) + LOOP) % LOOP;
    drawBackdrop(t);
    g.drawImage(backdrop, 0, 0);
    drawSkylineAndLandmarks(t);
    drawSuginamiBags(t);
    drawYumenoshima(t);
    drawTrucks(t);
    drawCheckpointGate(t);
    drawSeagulls(t);
  }

  return { resize, render };
}

/**
 * フッターのキャンバスと時計表示を初期化する。
 * IntersectionObserver で画面内にある間だけ 15fps で描画し、
 * prefers-reduced-motion では搬入阻止の象徴フレームを静止表示する。
 */
export function initGomisensoFooter() {
  const canvas = document.getElementById("gomisenso");
  const clock = document.getElementById("gomisenso-clock");
  if (!canvas) return;

  const FRAME = 1000 / 15;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scene = createScene(canvas);
  let t = 4;
  let last = 0;
  let raf = 0;
  let visible = false;

  const draw = () => {
    scene.render(t);
    if (clock) clock.textContent = clockAt(t);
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
    if (still.matches) t = 24.0;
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
