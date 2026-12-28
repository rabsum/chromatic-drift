(function () {
  "use strict";

  // Bitmask channels: R=1, G=2, B=4 -> Y=3, M=5, C=6, W=7
  const COLOR_HEX = {
    1: "#ff4f5e",
    2: "#45f08b",
    3: "#ffe156",
    4: "#43a4ff",
    5: "#ff5ee3",
    6: "#43f0ff",
    7: "#ffffff",
  };
  const COLOR_NAME = {
    1: "Red",
    2: "Green",
    3: "Yellow",
    4: "Blue",
    5: "Magenta",
    6: "Cyan",
    7: "White",
  };

  // Directions: 0=N, 1=E, 2=S, 3=W
  const DX = [0, 1, 0, -1];
  const DY = [-1, 0, 1, 0];

  // Mirror types: "/" (rot=0) reflects N<->E, S<->W ; "\" (rot=1) reflects N<->W, S<->E
  function reflect(dir, rot) {
    if (rot % 2 === 0) return [1, 0, 3, 2][dir];
    return [3, 2, 1, 0][dir];
  }

  // Build deterministic solvable 5x5 levels with guaranteed solution paths
  function buildLevel(seed) {
    let s = (seed >>> 0) || 1;
    const rand = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const size = 5;
    const presets = [
      {
        label: "Solar Mix",
        sources: [
          { x: 0, y: 2, dir: 1, color: 1 },
          { x: 2, y: 0, dir: 2, color: 2 },
        ],
        targets: [{ x: 4, y: 2, color: 3 }],
        mirrors: [
          { x: 2, y: 2, rot: 1, kind: "prism" }, // at rot=1 (\): R passes E, G bends E -> Y into (4,2)
        ],
        decoys: [
          { x: 1, y: 1, rot: 0, kind: "mirror" },
          { x: 3, y: 3, rot: 1, kind: "mirror" },
        ],
        solveRot: { "2,2": 1 },
      },
      {
        label: "Triad Focus",
        sources: [
          { x: 0, y: 1, dir: 1, color: 1 },
          { x: 0, y: 3, dir: 1, color: 4 },
        ],
        targets: [{ x: 4, y: 1, color: 5 }],
        mirrors: [
          { x: 2, y: 3, rot: 0, kind: "mirror" }, // B E -> N (rot=0 is '/')
          { x: 2, y: 1, rot: 0, kind: "prism" },  // B N -> E (rot=0 is '/') + R passes E => M!
        ],
        decoys: [{ x: 4, y: 3, rot: 1, kind: "mirror" }],
        solveRot: { "2,3": 0, "2,1": 0 },
      },
      {
        label: "Cyan Relay",
        sources: [
          { x: 0, y: 0, dir: 1, color: 2 },
          { x: 4, y: 4, dir: 3, color: 4 },
        ],
        targets: [{ x: 2, y: 4, color: 6 }],
        mirrors: [
          { x: 2, y: 0, rot: 1, kind: "mirror" }, // G E -> S (\)
          { x: 2, y: 2, rot: 1, kind: "mirror" }, // decoy/no! leave straight pass through!
          { x: 1, y: 4, rot: 0, kind: "mirror" },
        ],
        decoys: [],
        solveRot: { "2,0": 1 },
      },
      {
        label: "White Alignment",
        sources: [
          { x: 0, y: 2, dir: 1, color: 1 },
          { x: 2, y: 0, dir: 2, color: 2 },
          { x: 2, y: 4, dir: 0, color: 4 },
        ],
        targets: [{ x: 4, y: 2, color: 7 }],
        mirrors: [
          { x: 2, y: 2, rot: 1, kind: "cross" }, // merges R+G+B straight/turn into E (rot=1)
          { x: 3, y: 1, rot: 0, kind: "mirror" },
          { x: 1, y: 3, rot: 1, kind: "mirror" },
        ],
        decoys: [],
        solveRot: { "2,2": 1 },
      },
      {
        label: "Dual Receptors",
        sources: [
          { x: 0, y: 1, dir: 1, color: 1 },
          { x: 0, y: 3, dir: 1, color: 2 },
        ],
        targets: [
          { x: 4, y: 1, color: 3 },
          { x: 4, y: 3, color: 3 },
        ],
        mirrors: [
          { x: 2, y: 1, rot: 0, kind: "splitter" }, // vertical/horizontal split+pass
          { x: 2, y: 3, rot: 0, kind: "splitter" },
        ],
        decoys: [{ x: 3, y: 2, rot: 1, kind: "mirror" }],
        solveRot: { "2,1": 0, "2,3": 0 },
      },
      {
        label: "Magenta Bend",
        sources: [
          { x: 0, y: 2, dir: 1, color: 1 },
          { x: 2, y: 4, dir: 0, color: 4 },
        ],
        targets: [{ x: 4, y: 2, color: 5 }],
        mirrors: [
          { x: 2, y: 2, rot: 0, kind: "prism" }, // at rot=0 (/): B N->E, R passes E => M into (4,2)
        ],
        decoys: [
          { x: 1, y: 0, rot: 1, kind: "mirror" },
          { x: 3, y: 4, rot: 0, kind: "mirror" },
        ],
        solveRot: { "2,2": 0 },
      },
      {
        label: "Twin Cyan",
        sources: [
          { x: 0, y: 1, dir: 1, color: 2 },
          { x: 0, y: 3, dir: 1, color: 4 },
        ],
        targets: [
          { x: 4, y: 1, color: 6 },
          { x: 4, y: 3, color: 6 },
        ],
        mirrors: [
          { x: 2, y: 1, rot: 0, kind: "splitter" },
          { x: 2, y: 3, rot: 0, kind: "splitter" },
        ],
        decoys: [{ x: 1, y: 2, rot: 0, kind: "mirror" }],
        solveRot: { "2,1": 0, "2,3": 0 },
      },
      {
        label: "North Star",
        sources: [
          { x: 0, y: 2, dir: 1, color: 1 },
          { x: 4, y: 2, dir: 3, color: 2 },
          { x: 2, y: 4, dir: 0, color: 4 },
        ],
        targets: [{ x: 2, y: 0, color: 7 }],
        mirrors: [
          { x: 2, y: 2, rot: 0, kind: "cross" }, // rot=0 routes R+G+B into North (2,0)
        ],
        decoys: [
          { x: 0, y: 4, rot: 1, kind: "mirror" },
          { x: 4, y: 0, rot: 0, kind: "mirror" },
        ],
        solveRot: { "2,2": 0 },
      },
    ];

    const p = presets[Math.floor(rand() * presets.length)];
    // Cleanly scramble every interactive tile by 1 quarter turn (guaranteed solvable)
    const tiles = {};
    let par = 0;
    const addTile = (m, isCore) => {
      const targetRot = p.solveRot[m.x + "," + m.y];
      let startRot = m.rot;
      if (isCore && targetRot !== undefined) {
        const flip = 1; // rotate 90deg off solved orientation
        startRot = (targetRot + flip) % 2;
        par += 1;
      } else {
        startRot = rand() > 0.5 ? 1 : 0;
      }
      tiles[m.x + "," + m.y] = { x: m.x, y: m.y, rot: startRot, kind: m.kind };
    };
    p.mirrors.forEach((m) => {
      // Remove blocker in Cyan Relay so green beam reaches (2,4) straight
      if (p.label === "Cyan Relay" && m.x === 2 && m.y === 2) return;
      addTile(m, true);
    });
    p.decoys.forEach((d) => addTile(d, false));

    return {
      size,
      label: p.label,
      par: Math.max(1, par),
      sources: p.sources.map((x) => ({ ...x })),
      targets: p.targets.map((x) => ({ ...x })),
      tiles,
    };
  }

  function traceBeams(level) {
    const { size, sources, tiles } = level;
    const segments = [];
    const targetHit = {};
    const queue = [];
    const seen = new Set();

    for (const s of sources) {
      queue.push({ x: s.x, y: s.y, dir: s.dir, color: s.color });
    }

    let steps = 0;
    while (queue.length && steps < 250) {
      steps++;
      const ray = queue.shift();
      const key = `${ray.x},${ray.y},${ray.dir},${ray.color}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const nx = ray.x + DX[ray.dir];
      const ny = ray.y + DY[ray.dir];
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;

      segments.push({ x1: ray.x, y1: ray.y, x2: nx, y2: ny, color: ray.color });

      const tKey = `${nx},${ny}`;
      const hitTarget = level.targets.find((t) => t.x === nx && t.y === ny);
      if (hitTarget) {
        targetHit[tKey] = (targetHit[tKey] || 0) | ray.color;
        continue;
      }

      const tile = tiles[tKey];
      if (!tile) {
        queue.push({ x: nx, y: ny, dir: ray.dir, color: ray.color });
      } else if (tile.kind === "mirror") {
        queue.push({ x: nx, y: ny, dir: reflect(ray.dir, tile.rot), color: ray.color });
      } else if (tile.kind === "prism" || tile.kind === "splitter") {
        // When rot=0 (/): bends ray + transmits straight (50/50 beam splitter/combiner)
        // When rot=1 (\): bends opposite + transmits straight
        if (tile.kind === "prism") {
          // Only transmits straight if moving horizontally; bends vertical
          if (ray.dir === 1 || ray.dir === 3) {
            queue.push({ x: nx, y: ny, dir: ray.dir, color: ray.color });
          } else {
            queue.push({ x: nx, y: ny, dir: reflect(ray.dir, tile.rot), color: ray.color });
          }
        } else {
          // Splitter: emits both straight AND reflected when aligned
          queue.push({ x: nx, y: ny, dir: ray.dir, color: ray.color });
          if (tile.rot % 2 === 0) {
            queue.push({ x: nx, y: ny, dir: ray.dir === 1 || ray.dir === 3 ? 2 : 1, color: ray.color });
            queue.push({ x: nx, y: ny, dir: ray.dir === 1 || ray.dir === 3 ? 0 : 3, color: ray.color });
          } else {
            queue.push({ x: nx, y: ny, dir: reflect(ray.dir, tile.rot), color: ray.color });
          }
        }
      } else if (tile.kind === "cross") {
        // Combiner lens: when rot=1 routes all incoming into East; when rot=0 routes into North
        queue.push({ x: nx, y: ny, dir: tile.rot % 2 === 1 ? 1 : 0, color: ray.color });
      }
    }

    return { segments, targetHit };
  }

  // Audio synthesizer (WebAudio, zero external assets)
  let soundOn = true;
  let audioCtx = null;
  function playTone(freq, dur = 0.08, type = "triangle") {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  // Game state
  const STORE_KEY = "chromatic-drift-stats-v1";
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const movesEl = document.getElementById("moves-val");
  const parEl = document.getElementById("par-val");
  const litEl = document.getElementById("lit-val");
  const goalEl = document.getElementById("goal-val");
  const statusEl = document.getElementById("status");
  const modePill = document.getElementById("mode-pill");
  const btnMode = document.getElementById("btn-mode");
  const btnNext = document.getElementById("btn-next");
  const btnSound = document.getElementById("btn-sound");

  let mode = "daily";
  let practiceIdx = 1;
  let level = null;
  let initialRots = {};
  let history = [];
  let moves = 0;
  let won = false;
  let cursor = { x: 2, y: 2 };

  function loadStats() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY)) || { solved: 0, streak: 0, lastDaily: "" };
    } catch (_) {
      return { solved: 0, streak: 0, lastDaily: "" };
    }
  }
  function saveStats(st) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (_) {}
    document.getElementById("st-solved").textContent = String(st.solved);
    document.getElementById("st-streak").textContent = String(st.streak);
  }

  function dayKey() {
    const d = new Date();
    return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
  }

  function startLevel(newMode) {
    if (newMode) mode = newMode;
    const dayNum = Math.floor(Date.now() / 86400000);
    const seed = mode === "daily" ? (dayNum % 8) + 1 : ((practiceIdx * 7) % 10000) + 2;
    level = buildLevel(seed);
    initialRots = {};
    Object.entries(level.tiles).forEach(([k, v]) => { initialRots[k] = v.rot; });
    history = [];
    moves = 0;
    won = false;
    modePill.textContent = mode === "daily" ? "Daily" : "Practice";
    btnMode.textContent = mode === "daily" ? "Practice" : "Daily";
    document.getElementById("st-level").textContent = mode === "daily" ? `#${(dayNum % 999) + 1}` : `P${practiceIdx}`;
    btnNext.classList.add("hidden");
    statusEl.className = "status-banner";
    statusEl.textContent = `${level.label} — Tap brass optical tiles to align and mix beams.`;
    render();
  }

  function rotateTile(x, y) {
    if (won) return;
    const key = `${x},${y}`;
    const tile = level.tiles[key];
    if (!tile) return;
    history.push(key);
    tile.rot = (tile.rot + 1) % 2;
    moves += 1;
    playTone(320 + tile.rot * 110, 0.06);
    render();
  }

  function render() {
    const w = canvas.width;
    const h = canvas.height;
    const n = level.size;
    const cell = w / n;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#080a0d";
    ctx.fillRect(0, 0, w, h);

    // Optical breadboard grid + mounting holes
    ctx.strokeStyle = "#18202b";
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(w, i * cell); ctx.stroke();
    }
    ctx.fillStyle = "#1f2a38";
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.beginPath();
        ctx.arc((x + 0.5) * cell, (y + 0.5) * cell, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active keyboard focus ring
    ctx.strokeStyle = "rgba(232,185,84,0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(cursor.x * cell + 5, cursor.y * cell + 5, cell - 10, cell - 10);

    // Trace beams with additive blending so R+G=Y, R+B=M, G+B=C, R+G+B=W naturally!
    const { segments, targetHit } = traceBeams(level);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const seg of segments) {
      const col = COLOR_HEX[seg.color] || "#ffffff";
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo((seg.x1 + 0.5) * cell, (seg.y1 + 0.5) * cell);
      ctx.lineTo((seg.x2 + 0.5) * cell, (seg.y2 + 0.5) * cell);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = 0.7;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Draw emitters (sources)
    for (const s of level.sources) {
      const cx = (s.x + 0.5) * cell;
      const cy = (s.y + 0.5) * cell;
      const col = COLOR_HEX[s.color];
      ctx.fillStyle = "#1a222c";
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw optical tiles (mirrors / prisms / combiners / splitters)
    Object.values(level.tiles).forEach((t) => {
      const cx = (t.x + 0.5) * cell;
      const cy = (t.y + 0.5) * cell;
      const r = cell * 0.34;

      ctx.fillStyle = "#141920";
      ctx.strokeStyle = "#3a4554";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - r, cy - r, r * 2, r * 2, 10);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      if (t.kind === "mirror") {
        ctx.rotate(t.rot % 2 === 0 ? -Math.PI / 4 : Math.PI / 4);
        ctx.strokeStyle = "#e8b954";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-r * 0.72, 0); ctx.lineTo(r * 0.72, 0); ctx.stroke();
        ctx.strokeStyle = "#8ee7ff";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-r * 0.65, -4); ctx.lineTo(r * 0.65, -4); ctx.stroke();
      } else if (t.kind === "prism" || t.kind === "splitter") {
        ctx.rotate(t.rot % 2 === 0 ? 0 : Math.PI / 2);
        ctx.fillStyle = "rgba(142,231,255,0.16)";
        ctx.strokeStyle = "#e8b954";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.68);
        ctx.lineTo(r * 0.68, r * 0.58);
        ctx.lineTo(-r * 0.68, r * 0.58);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (t.kind === "cross") {
        ctx.strokeStyle = "#e8b954";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        // Arrow indicating output direction (rot=1 -> E, rot=0 -> N)
        ctx.rotate(t.rot % 2 === 1 ? 0 : -Math.PI / 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(14, 0); ctx.lineTo(6, -8); ctx.moveTo(14, 0); ctx.lineTo(6, 8); ctx.stroke();
      }
      ctx.restore();
    });

    // Draw target receptors
    let litCount = 0;
    for (const tg of level.targets) {
      const cx = (tg.x + 0.5) * cell;
      const cy = (tg.y + 0.5) * cell;
      const key = `${tg.x},${tg.y}`;
      const got = targetHit[key] || 0;
      const matched = got === tg.color;
      if (matched) litCount += 1;

      const col = COLOR_HEX[tg.color];
      ctx.fillStyle = matched ? col : "#10141a";
      ctx.strokeStyle = col;
      ctx.lineWidth = matched ? 5 : 4;
      ctx.shadowColor = matched ? col : "transparent";
      ctx.shadowBlur = matched ? 22 : 0;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = matched ? "#0c0e11" : col;
      ctx.font = "bold 14px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(matched ? "OK" : COLOR_NAME[tg.color][0], cx, cy);
    }

    movesEl.textContent = String(moves);
    parEl.textContent = String(level.par);
    litEl.textContent = String(litCount);
    goalEl.textContent = String(level.targets.length);

    if (!won && litCount === level.targets.length) {
      won = true;
      playTone(523.25, 0.14);
      setTimeout(() => playTone(659.25, 0.16), 110);
      setTimeout(() => playTone(783.99, 0.24), 220);
      const st = loadStats();
      st.solved += 1;
      if (mode === "daily" && st.lastDaily !== dayKey()) {
        st.streak += 1;
        st.lastDaily = dayKey();
      } else if (mode === "practice") {
        st.streak += 1;
      }
      saveStats(st);
      statusEl.className = "status-banner win";
      statusEl.textContent = `Optics aligned in ${moves} move(s) (par ${level.par})!`;
      btnNext.classList.remove("hidden");
    }
  }

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * level.size);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * level.size);
    if (x >= 0 && y >= 0 && x < level.size && y < level.size) {
      cursor = { x, y };
      rotateTile(x, y);
    }
  });

  canvas.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") cursor.x = Math.max(0, cursor.x - 1);
    else if (e.key === "ArrowRight") cursor.x = Math.min(level.size - 1, cursor.x + 1);
    else if (e.key === "ArrowUp") cursor.y = Math.max(0, cursor.y - 1);
    else if (e.key === "ArrowDown") cursor.y = Math.min(level.size - 1, cursor.y + 1);
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); rotateTile(cursor.x, cursor.y); return; }
    else return;
    e.preventDefault();
    render();
  });

  document.getElementById("btn-undo").addEventListener("click", () => {
    if (won || !history.length) return;
    const key = history.pop();
    level.tiles[key].rot = (level.tiles[key].rot + 1) % 2;
    moves = Math.max(0, moves - 1);
    render();
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    Object.entries(initialRots).forEach(([k, v]) => { if (level.tiles[k]) level.tiles[k].rot = v; });
    history = [];
    moves = 0;
    won = false;
    btnNext.classList.add("hidden");
    statusEl.className = "status-banner";
    statusEl.textContent = "Bench reset. Tap any brass optical tile to align beams.";
    render();
  });

  btnMode.addEventListener("click", () => startLevel(mode === "daily" ? "practice" : "daily"));
  btnNext.addEventListener("click", () => { practiceIdx += 1; startLevel("practice"); });
  btnSound.addEventListener("click", () => {
    soundOn = !soundOn;
    btnSound.textContent = soundOn ? "SFX On" : "Muted";
    btnSound.setAttribute("aria-pressed", String(!soundOn));
  });

  document.getElementById("btn-share").addEventListener("click", () => {
    const tag = won ? `Solved ${moves}/${level.par}` : `In progress (${moves} moves)`;
    const txt = `Chromatic Drift (${level.label}) — ${tag}\nR+G=Y  G+B=C  R+B=M  R+G+B=W\nhttps://rabsum.github.io/chromatic-drift/`;
    navigator.clipboard?.writeText(txt).then(
      () => { statusEl.textContent = "Copied share summary to clipboard!"; },
      () => { statusEl.textContent = "Ready to share — copy URL from address bar."; }
    );
  });

  saveStats(loadStats());
  startLevel("daily");
})();
