/* ============================================================================
 * Classroom Rescue Arcade Hub — Lazy-Loaded Mini-Games Module (arcade-games.js)
 * Loaded on-demand ONLY when a user opens the #view-arcade tab (0 KB initial load)
 * Games:
 *   1. tetris        — AI Block Stack (Tetris จัดตารางงานครู)
 *   2. prompt_sprint — Prompt Builder Sprint (ประกอบ Prompt 60 วินาที)
 *   3. ai_hunter     — จับผิด AI (Hallucination & PDPA Hunter 45 วินาที)
 * ============================================================================ */
(function () {
  "use strict";

  let activeGameKey = null;
  let activeCleanup = null;
  let keydownHandler = null;

  function playSfx(type) {
    if (typeof window.playTone === "function") window.playTone(type);
  }
  function notify(icon, title, msg) {
    if (typeof window.showToast === "function") window.showToast(icon, title, msg);
  }
  function celebrate() {
    if (typeof window.launchConfetti === "function") window.launchConfetti();
  }
  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function isArcadeVisible() {
    const v = document.getElementById("view-arcade");
    return !!(v && !v.classList.contains("hidden"));
  }
  function isTypingInField() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = (el.tagName || "").toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }
  function saveHubScore(gameKey, gameName, score, levelName, maxXp) {
    if (typeof window.recordArcadeHubResult === "function") {
      window.recordArcadeHubResult({
        gameKey,
        gameName,
        score: Math.max(0, Math.round(score || 0)),
        levelName,
        maxXp: maxXp || 200
      });
    }
  }

  function detachKeyHandler() {
    if (keydownHandler) {
      window.removeEventListener("keydown", keydownHandler);
      keydownHandler = null;
    }
  }
  function attachKeyHandler(fn) {
    detachKeyHandler();
    keydownHandler = function (e) {
      if (!isArcadeVisible() || isTypingInField()) return;
      fn(e);
    };
    window.addEventListener("keydown", keydownHandler);
  }

  function stopAll() {
    detachKeyHandler();
    if (typeof activeCleanup === "function") {
      try { activeCleanup(); } catch (e) {}
    }
    activeCleanup = null;
    activeGameKey = null;
  }

  /* ==========================================================================
   * GAME 2: AI Block Stack (Classic 10x20 Tetris — จัดตารางงานครูด้วย AI)
   * ========================================================================== */
  function mountTetris(container) {
    const COLS = 10;
    const ROWS = 20;
    const BLOCK = 26;

    const PIECES = [
      { key: "I", color: "#0ea5e9", dark: "#0369a1", label: "AI Prompt", shape: [[1, 1, 1, 1]] },
      { key: "O", color: "#f59e0b", dark: "#b45309", label: "Canva", shape: [[1, 1], [1, 1]] },
      { key: "T", color: "#a855f7", dark: "#7e22ce", label: "Active", shape: [[0, 1, 0], [1, 1, 1]] },
      { key: "S", color: "#10b981", dark: "#047857", label: "PLC", shape: [[0, 1, 1], [1, 1, 0]] },
      { key: "Z", color: "#f43f5e", dark: "#be123c", label: "SAR", shape: [[1, 1, 0], [0, 1, 1]] },
      { key: "J", color: "#6366f1", dark: "#4338ca", label: "ว.PA", shape: [[1, 0, 0], [1, 1, 1]] },
      { key: "L", color: "#14b8a6", dark: "#0f766e", label: "NotebookLM", shape: [[0, 0, 1], [1, 1, 1]] }
    ];

    container.innerHTML = `
      <div class="glass-panel border border-indigo-200 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <span class="bg-indigo-100 text-indigo-800 border border-indigo-300 text-xs px-3 py-1 rounded-full font-bold">🧱 สายจัดเรียง / Puzzle</span>
              <span id="tt-level-pill" class="bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs px-2.5 py-0.5 rounded-full font-bold">Lv.1 • ง่าย</span>
            </div>
            <h2 class="text-xl font-bold text-slate-800 mt-1">AI Block Stack (Tetris จัดตารางงานครู)</h2>
            <p class="text-xs sm:text-sm text-slate-600">เรียงบล็อกงานครูให้เต็มแถวเพื่อเคลียร์ภาระงาน! เคลียร์ทีละ 4 แถว (Tetris) รับโบนัสก้อนโต</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-xl text-xs font-bold text-sky-900">คะแนน: <span id="tt-score" class="text-base text-sky-700 font-extrabold">0</span></div>
            <div class="bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-900">แถว: <span id="tt-lines" class="text-base text-emerald-700 font-extrabold">0</span></div>
            <button id="tt-pause-btn" type="button" class="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold text-xs px-3 py-2 rounded-xl transition hidden">⏸️ พัก</button>
            <button id="tt-start-btn" type="button" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-sm transition">▶️ เริ่มเกม</button>
          </div>
        </div>

        <div class="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5">
          <!-- Main 10x20 Board -->
          <div class="relative rounded-2xl overflow-hidden border-2 border-indigo-300 shadow-md bg-slate-900 shrink-0">
            <canvas id="tt-canvas" width="${COLS * BLOCK}" height="${ROWS * BLOCK}" class="block max-w-full h-auto" style="width: min(260px, 72vw);"></canvas>
            <div id="tt-overlay" class="absolute inset-0 bg-slate-900/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center text-white">
              <div class="text-4xl mb-2">🧱</div>
              <p id="tt-ov-title" class="text-lg font-extrabold">AI Block Stack</p>
              <p id="tt-ov-sub" class="text-xs text-indigo-100 mt-1 max-w-[200px]">กดปุ่ม ▶️ เริ่มเกม ด้านบนหรือด้านล่างเพื่อจัดเรียงบล็อกงานครู</p>
              <button id="tt-ov-btn" type="button" class="mt-4 bg-gradient-to-r from-indigo-500 to-sky-500 hover:from-indigo-600 hover:to-sky-600 text-white font-extrabold text-sm px-5 py-2 rounded-xl shadow-md transition">▶️ เริ่มเลย!</button>
            </div>
          </div>

          <!-- Side Panel: Next Piece + Legend + Controls -->
          <div class="w-full max-w-xs space-y-3">
            <div class="flex items-center gap-3 bg-indigo-50/70 border border-indigo-200 rounded-2xl p-3">
              <canvas id="tt-next-canvas" width="96" height="96" class="bg-slate-900 rounded-xl border border-indigo-200 shrink-0"></canvas>
              <div class="space-y-1 text-xs">
                <p class="font-extrabold text-indigo-900">บล็อกถัดไป</p>
                <p class="text-slate-600">ระดับความเร็ว: <strong id="tt-level-num" class="text-indigo-700">1</strong></p>
                <p class="text-[11px] text-slate-500 leading-snug">เงาโปร่งใส = จุดตกของบล็อก<br>กด <strong>Space</strong> วางทันที (+โบนัส)</p>
              </div>
            </div>

            <div class="bg-white border border-slate-200 rounded-2xl p-3">
              <p class="text-[11px] font-bold text-slate-600 mb-2">ชุดบล็อกงานครู (7 แบบ)</p>
              <div class="grid grid-cols-2 gap-1.5 text-[11px]">
                ${PIECES.map(p => `<span class="flex items-center gap-1.5 font-semibold text-slate-700"><span class="w-3 h-3 rounded-sm shrink-0" style="background:${p.color}; border:1px solid ${p.dark}"></span>${p.label}</span>`).join("")}
              </div>
            </div>

            <div class="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-[11px] text-slate-600 space-y-1 hidden sm:block">
              <p class="font-bold text-slate-700">⌨️ คีย์บอร์ด:</p>
              <p><code>← / →</code> เลื่อนซ้าย–ขวา • <code>↑ / X</code> หมุน</p>
              <p><code>↓</code> ลงเร็ว • <code>Space</code> วางทันที • <code>P</code> พักเกม</p>
            </div>
          </div>
        </div>

        <!-- Mobile & Touch Controls -->
        <div class="grid grid-cols-5 gap-2 max-w-md mx-auto pt-1">
          <button id="tt-btn-left" type="button" class="bg-white hover:bg-indigo-50 active:bg-indigo-100 border-2 border-indigo-200 text-slate-800 font-bold py-2.5 rounded-xl text-sm select-none">◀</button>
          <button id="tt-btn-rotate" type="button" class="bg-indigo-50 hover:bg-indigo-100 active:bg-indigo-200 border-2 border-indigo-300 text-indigo-800 font-bold py-2.5 rounded-xl text-xs select-none">↻ หมุน</button>
          <button id="tt-btn-right" type="button" class="bg-white hover:bg-indigo-50 active:bg-indigo-100 border-2 border-indigo-200 text-slate-800 font-bold py-2.5 rounded-xl text-sm select-none">▶</button>
          <button id="tt-btn-down" type="button" class="bg-white hover:bg-sky-50 active:bg-sky-100 border-2 border-sky-200 text-sky-800 font-bold py-2.5 rounded-xl text-xs select-none">▼ ลง</button>
          <button id="tt-btn-drop" type="button" class="bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-2xs select-none">⬇ วาง</button>
        </div>
      </div>
    `;

    const canvas = container.querySelector("#tt-canvas");
    const ctx = canvas.getContext("2d");
    const nextCanvas = container.querySelector("#tt-next-canvas");
    const nextCtx = nextCanvas.getContext("2d");
    const overlay = container.querySelector("#tt-overlay");
    const ovTitle = container.querySelector("#tt-ov-title");
    const ovSub = container.querySelector("#tt-ov-sub");
    const ovBtn = container.querySelector("#tt-ov-btn");
    const scoreEl = container.querySelector("#tt-score");
    const linesEl = container.querySelector("#tt-lines");
    const levelPill = container.querySelector("#tt-level-pill");
    const levelNum = container.querySelector("#tt-level-num");
    const pauseBtn = container.querySelector("#tt-pause-btn");
    const startBtn = container.querySelector("#tt-start-btn");

    let board = [];
    let current = null;
    let nextPiece = null;
    let score = 0;
    let lines = 0;
    let level = 1;
    let running = false;
    let paused = false;
    let lastTime = 0;
    let dropAcc = 0;
    let rafId = null;

    function createBoard() {
      return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    }
    function randomPiece() {
      const tpl = PIECES[Math.floor(Math.random() * PIECES.length)];
      return {
        color: tpl.color,
        dark: tpl.dark,
        label: tpl.label,
        shape: tpl.shape.map(r => r.slice()),
        x: Math.floor(COLS / 2) - Math.ceil(tpl.shape[0].length / 2),
        y: 0
      };
    }
    function rotateShape(shape) {
      const h = shape.length, w = shape[0].length;
      const out = Array.from({ length: w }, () => Array(h).fill(0));
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) out[x][h - 1 - y] = shape[y][x];
      }
      return out;
    }
    function collides(piece, dx, dy, testShape) {
      const s = testShape || piece.shape;
      for (let y = 0; y < s.length; y++) {
        for (let x = 0; x < s[y].length; x++) {
          if (!s[y][x]) continue;
          const nx = piece.x + x + dx;
          const ny = piece.y + y + dy;
          if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
          if (ny >= 0 && board[ny][nx]) return true;
        }
      }
      return false;
    }
    function getLevelNameFromScore(sc) {
      if (sc >= 2000) return "หฤโหด";
      if (sc >= 1000) return "ยาก";
      if (sc >= 400) return "ปานกลาง";
      return "ง่าย";
    }
    function getDropInterval() {
      return Math.max(115, 760 - (level - 1) * 75);
    }
    function updateHud() {
      scoreEl.innerText = score;
      linesEl.innerText = lines;
      levelNum.innerText = level;
      const lName = getLevelNameFromScore(score);
      const pillCls = lName === "หฤโหด"
        ? "bg-purple-100 text-purple-800 border-purple-300"
        : lName === "ยาก" ? "bg-rose-100 text-rose-800 border-rose-300"
        : lName === "ปานกลาง" ? "bg-amber-100 text-amber-800 border-amber-300"
        : "bg-emerald-100 text-emerald-800 border-emerald-300";
      levelPill.className = `text-xs px-2.5 py-0.5 rounded-full font-bold border ${pillCls}`;
      levelPill.innerText = `Lv.${level} • ${lName}`;
    }
    function drawCell(c, x, y, size, color, dark, alpha) {
      c.save();
      c.globalAlpha = alpha !== undefined ? alpha : 1;
      const px = x * size, py = y * size;
      c.fillStyle = color;
      c.fillRect(px + 1, py + 1, size - 2, size - 2);
      c.fillStyle = "rgba(255,255,255,0.28)";
      c.fillRect(px + 1, py + 1, size - 2, 4);
      c.strokeStyle = dark || "rgba(0,0,0,0.25)";
      c.lineWidth = 1.5;
      c.strokeRect(px + 1.5, py + 1.5, size - 3, size - 3);
      c.restore();
    }
    function drawNext() {
      nextCtx.fillStyle = "#0f172a";
      nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
      if (!nextPiece) return;
      const sz = 18;
      const s = nextPiece.shape;
      const ox = (nextCanvas.width - s[0].length * sz) / 2;
      const oy = (nextCanvas.height - s.length * sz) / 2;
      for (let y = 0; y < s.length; y++) {
        for (let x = 0; x < s[y].length; x++) {
          if (!s[y][x]) continue;
          nextCtx.fillStyle = nextPiece.color;
          nextCtx.fillRect(ox + x * sz + 1, oy + y * sz + 1, sz - 2, sz - 2);
          nextCtx.fillStyle = "rgba(255,255,255,0.25)";
          nextCtx.fillRect(ox + x * sz + 1, oy + y * sz + 1, sz - 2, 3);
        }
      }
    }
    function draw() {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "rgba(148,163,184,0.12)";
      ctx.lineWidth = 1;
      for (let x = 1; x < COLS; x++) {
        ctx.beginPath(); ctx.moveTo(x * BLOCK, 0); ctx.lineTo(x * BLOCK, ROWS * BLOCK); ctx.stroke();
      }
      for (let y = 1; y < ROWS; y++) {
        ctx.beginPath(); ctx.moveTo(0, y * BLOCK); ctx.lineTo(COLS * BLOCK, y * BLOCK); ctx.stroke();
      }
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const cell = board[y][x];
          if (cell) drawCell(ctx, x, y, BLOCK, cell.color, cell.dark, 1);
        }
      }
      if (current) {
        // Ghost landing preview
        let gy = 0;
        while (!collides(current, 0, gy + 1)) gy++;
        if (gy > 0) {
          for (let y = 0; y < current.shape.length; y++) {
            for (let x = 0; x < current.shape[y].length; x++) {
              if (current.shape[y][x] && current.y + y + gy >= 0) {
                drawCell(ctx, current.x + x, current.y + y + gy, BLOCK, current.color, "#94a3b8", 0.22);
              }
            }
          }
        }
        // Active piece
        for (let y = 0; y < current.shape.length; y++) {
          for (let x = 0; x < current.shape[y].length; x++) {
            if (current.shape[y][x] && current.y + y >= 0) {
              drawCell(ctx, current.x + x, current.y + y, BLOCK, current.color, current.dark, 1);
            }
          }
        }
      }
    }
    function lockPiece() {
      for (let y = 0; y < current.shape.length; y++) {
        for (let x = 0; x < current.shape[y].length; x++) {
          if (!current.shape[y][x]) continue;
          const by = current.y + y;
          const bx = current.x + x;
          if (by < 0) { finishGame(); return; }
          board[by][bx] = { color: current.color, dark: current.dark };
        }
      }
      let cleared = 0;
      for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== null)) {
          board.splice(y, 1);
          board.unshift(Array(COLS).fill(null));
          cleared++;
          y++;
        }
      }
      if (cleared > 0) {
        const ptsTable = [0, 100, 300, 500, 800];
        const gain = (ptsTable[cleared] || cleared * 200) * level;
        score += gain;
        lines += cleared;
        level = Math.min(10, Math.floor(lines / 5) + 1);
        if (cleared === 4) {
          playSfx("badge"); celebrate();
          notify("🎉", "TETRIS 4 แถวรวด!", `เคลียร์งานครูครั้งเดียวรับ +${gain} คะแนน`);
        } else {
          playSfx("success");
        }
      } else {
        playSfx("click");
      }
      current = nextPiece || randomPiece();
      nextPiece = randomPiece();
      drawNext();
      updateHud();
      if (collides(current, 0, 0)) finishGame();
    }
    function finishGame() {
      running = false;
      paused = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      pauseBtn.classList.add("hidden");
      const lName = getLevelNameFromScore(score);
      ovTitle.innerText = `🏁 จบเกม! ${score.toLocaleString()} คะแนน`;
      ovSub.innerText = `เคลียร์ได้ ${lines} แถว • ระดับ ${lName} (บันทึกโบนัส XP เข้ากระดานแล้ว)`;
      ovBtn.innerText = "🔄 เล่นอีกครั้ง";
      overlay.classList.remove("hidden");
      saveHubScore("tetris", "AI Block Stack (Tetris)", score, lName, 200);
    }
    function move(dx) {
      if (!running || paused || !current) return;
      if (!collides(current, dx, 0)) { current.x += dx; draw(); }
    }
    function rotate() {
      if (!running || paused || !current) return;
      const rot = rotateShape(current.shape);
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!collides(current, kick, 0, rot)) {
          current.shape = rot;
          current.x += kick;
          draw();
          return;
        }
      }
    }
    function softDrop() {
      if (!running || paused || !current) return;
      if (!collides(current, 0, 1)) {
        current.y += 1;
        score += 1;
        updateHud();
      } else {
        lockPiece();
      }
      draw();
    }
    function hardDrop() {
      if (!running || paused || !current) return;
      let dist = 0;
      while (!collides(current, 0, 1)) { current.y++; dist++; }
      score += dist * 2;
      lockPiece();
      draw();
    }
    function togglePause() {
      if (!running) return;
      paused = !paused;
      pauseBtn.innerText = paused ? "▶️ ต่อ" : "⏸️ พัก";
      if (paused) {
        ovTitle.innerText = "⏸️ พักเกมชั่วคราว";
        ovSub.innerText = "กด 'เล่นต่อ' หรือกด P เพื่อเล่นต่อ";
        ovBtn.innerText = "▶️ เล่นต่อ";
        overlay.classList.remove("hidden");
      } else {
        overlay.classList.add("hidden");
        lastTime = performance.now();
      }
    }
    function loop(now) {
      if (!running) return;
      if (!paused) {
        const dt = now - lastTime;
        lastTime = now;
        dropAcc += dt;
        if (dropAcc >= getDropInterval()) {
          dropAcc = 0;
          if (!collides(current, 0, 1)) current.y++;
          else lockPiece();
        }
        draw();
      } else {
        lastTime = now;
      }
      rafId = requestAnimationFrame(loop);
    }
    function start() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      board = createBoard();
      score = 0; lines = 0; level = 1; dropAcc = 0;
      current = randomPiece();
      nextPiece = randomPiece();
      running = true; paused = false;
      overlay.classList.add("hidden");
      pauseBtn.classList.remove("hidden");
      pauseBtn.innerText = "⏸️ พัก";
      startBtn.innerText = "🔄 เริ่มใหม่";
      updateHud(); drawNext(); draw();
      playSfx("click");
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }

    startBtn.addEventListener("click", start);
    ovBtn.addEventListener("click", () => { if (paused) togglePause(); else start(); });
    pauseBtn.addEventListener("click", togglePause);
    container.querySelector("#tt-btn-left").addEventListener("click", () => move(-1));
    container.querySelector("#tt-btn-right").addEventListener("click", () => move(1));
    container.querySelector("#tt-btn-rotate").addEventListener("click", rotate);
    container.querySelector("#tt-btn-down").addEventListener("click", softDrop);
    container.querySelector("#tt-btn-drop").addEventListener("click", hardDrop);

    attachKeyHandler((e) => {
      if (!running) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowDown") { e.preventDefault(); softDrop(); }
      else if (e.key === "ArrowUp" || e.key === "x" || e.key === "X") { e.preventDefault(); rotate(); }
      else if (e.key === " ") { e.preventDefault(); hardDrop(); }
      else if (e.key === "p" || e.key === "P") { e.preventDefault(); togglePause(); }
    });

    board = createBoard();
    draw();
    drawNext();

    return () => {
      running = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    };
  }

  /* ==========================================================================
   * GAME 3: Prompt Builder Sprint (60s — ประกอบ Prompt 4 ช่องตามลำดับ)
   * ========================================================================== */
  function mountPromptSprint(container) {
    const SLOT_LABELS = ["1. บทบาท (Role)", "2. บริบท (Context)", "3. คำสั่งงาน (Task)", "4. รูปแบบผลลัพธ์ (Output)"];
    const SCENARIOS = [
      {
        title: "ติวคณิตศาสตร์ ป.6 เรื่องร้อยละ เชื่อมชีวิตจริง",
        parts: ["เป็นครูคณิตศาสตร์ประถมผู้เชี่ยวชาญ Active Learning", "นักเรียน ป.6 พื้นฐานต่างกัน 25 คน ในโรงเรียนชุมชน", "ออกแบบกิจกรรมกลุ่ม 5E 50 นาที พร้อมโจทย์ตลาดนัดชุมชน", "ตารางแผนการสอนย่อ + ใบงาน 3 ระดับ + Exit Ticket"]
      },
      {
        title: "สรุปจับใจความภาษาไทย ป.5 ตามแนว PISA",
        parts: ["เป็นศึกษานิเทศก์เชี่ยวชาญการอ่านคิดวิเคราะห์", "นักเรียน ป.5 อ่านออกเสียงคล่องแต่สรุปใจความไม่แม่น", "สร้างบทอ่านท้องถิ่นและคำถามวิเคราะห์ระดับลึก 5 ข้อ", "ใบงาน 1 หน้า A4 พร้อมเกณฑ์ Rubric 4 ระดับ"]
      },
      {
        title: "สอนคละชั้น / นักเรียนต่างระดับในคาบเดียว",
        parts: ["เป็นผู้เชี่ยวชาญการสอนแบบ Differentiated Instruction", "ห้องเรียน ป.4 มีทั้งเด็กเก่งเสร็จไวและเด็กต้องซ่อมเสริม", "ออกแบบภารกิจหลักคู่ใบงานต่อยอดและชุดฝึกซ่อมเสริม 10 นาที", "รายการกิจกรรมแยก 3 กลุ่มชัดเจนพร้อมเฉลยสั้น"]
      },
      {
        title: "ฝึกพูดภาษาอังกฤษ ป.6 ให้กล้าใช้ในชีวิตจริง",
        parts: ["เป็นครูภาษาอังกฤษระดับประถมเน้นสื่อสาร", "นักเรียน ป.6 ขี้อาย ไม่กล้าออกเสียงต่อหน้าชั้นเรียน", "สร้างบทสนทนา Role-Play สั้น 4 สถานการณ์ในร้านค้าท้องถิ่น", "สคริปต์คำอ่านไทยช่วยออกเสียง + บัตรคำศัพท์ 12 คำ"]
      },
      {
        title: "เตรียมสอบ NT ป.3 ด้านการคิดคำนวณและเหตุผล",
        parts: ["เป็นนักออกแบบข้อสอบมาตรฐานระดับชาติ สพฐ.", "นักเรียน ป.3 เตรียมความพร้อมก่อนสอบ NT 1 เดือน", "สร้างข้อสอบคู่ขนานเน้นโจทย์ปัญหาเชื่อมเหตุผล 6 ข้อ", "ข้อสอบพร้อมเฉลยวิเคราะห์ตัวลวงและแผนซ่อมเสริมจุดอ่อน"]
      },
      {
        title: "ฐานวิทยาศาสตร์ปฐมวัย บ้านนักวิทยาศาสตร์น้อย",
        parts: ["เป็นครูปฐมวัยเชี่ยวชาญการเรียนรู้ผ่านการเล่น", "เด็กอนุบาล 2–3 จำนวน 18 คน ใช้วัสดุหาง่ายในบ้าน", "ออกแบบฐานทดลองจม–ลอย 30 นาที กระตุ้นคำถามปลายเปิด", "บัตรคู่มือจัดฐาน + แบบสังเกตพัฒนาการรายบุคคล"]
      },
      {
        title: "ทำใบงาน Canva สวยน่าทำไม่เป็นแค่กระดาษขาว",
        parts: ["เป็นนักออกแบบสื่อการสอน Visual Worksheet", "ใบงานเดิมมีแต่ตัวหนังสือยาว นักเรียนเบื่อและไม่ยอมทำ", "ปรับโครงสร้างเนื้อหาให้เหลือประเด็นสำคัญคู่ภาพประกอบ", "สคริปต์ข้อความแยกกล่อง + โทนสีพาสเทล + ไอคอนแนะนำ"]
      },
      {
        title: "สรุปรายงานโครงการ 4 ฝ่ายเร่งด่วนให้ ผอ.",
        parts: ["เป็นนักวิเคราะห์โครงการและงานสารบรรณสถานศึกษา", "บันทึกกิจกรรม 4 ฝ่ายกระจัดกระจาย ผอ. ต้องใช้ประชุมพรุ่งนี้", "สังเคราะห์ผลสำเร็จ ปัญหา และข้อเสนอแนะจากข้อมูลดิบ", "One-Page Executive Summary 1 หน้า A4 + ข้อความนำส่ง"]
      },
      {
        title: "เตรียมร่องรอย SAR มฐ.3 รับการตรวจเยี่ยม",
        parts: ["เป็นผู้เชี่ยวชาญประกันคุณภาพการศึกษาภายนอกและภายใน", "โรงเรียนต้องการเชื่อมแผนการสอนจริงกับตัวชี้วัด มฐ.3", "แปลงแผน Active Learning ให้เห็นร่องรอยผู้เรียนและการวัดผล", "แบบบันทึกหลังสอน 1 หน้า + ตารางจับคู่หลักฐาน SAR"]
      },
      {
        title: "ถอดบทเรียนวง PLC ประจำสัปดาห์ภายใน 10 นาที",
        parts: ["เป็นฟาซิลิเทเตอร์ชุมชนแห่งการเรียนรู้ทางวิชาชีพ (PLC)", "กลุ่มสาระมีโน้ตสะท้อนคิดดิบหลังเปิดชั้นเรียน 1 วงรอบ", "สรุปจุดแข็ง ปัญหาที่พบ และแนวทางปรับใช้ในสัปดาห์ถัดไป", "ตารางบันทึก PLC มาตรฐานพร้อมข้อตกลงการนิเทศครั้งต่อไป"]
      },
      {
        title: "แปลงงานสอนจริงเป็นประเด็นท้าทาย ว.PA",
        parts: ["เป็นที่ปรึกษาวิทยฐานะ คศ.2/คศ.3 ตามหลักเกณฑ์ ว.PA", "ครูต้องการนำนวัตกรรมที่ทำจริงในชั้นเรียนมายื่น PA 1/ส", "ร่างสภาพปัญหา วิธีการดำเนินการ และตัวชี้วัดผลลัพธ์เชิงประจักษ์", "โครงร่าง ว.PA ส่วนที่ 2 ครบทั้งเชิงปริมาณและเชิงคุณภาพ"]
      },
      {
        title: "ผอ. วิเคราะห์ข้อมูลย้อนแย้ง SAR สูงแต่ O-NET ต่ำ",
        parts: ["เป็นนักยุทธศาสตร์การบริหารโรงเรียนและนิเทศภายใน", "ผลเกรดภายในสูงมากแต่คะแนนระดับชาติต่ำกว่าค่าเฉลี่ย", "วิเคราะห์รากปัญหา 4 ด้านและวางแผนนิเทศเชิง Coaching 90 วัน", "แผนปฏิบัติการ 30-60-90 วัน + แนวทางสื่อสารครูแบบเสริมพลัง"]
      }
    ];
    const DISTRACTORS = [
      "เขียนอะไรก็ได้ให้ดูดีและยาวที่สุด",
      "ไม่ต้องระบุระดับชั้น เอาแบบทั่วไป",
      "คัดลอกระเบียบเก่ามาแปะทั้งหมดโดยไม่ต้องสรุป",
      "ใช้คำศัพท์วิชาการยาก ๆ ให้ครูอ่านไม่เข้าใจ",
      "แต่งตัวเลขสถิติที่ดูสวยหรูขึ้นมาเองเลย",
      "ทำเป็นย่อหน้าติดกันยาว 5 หน้าไม่มีหัวข้อ"
    ];

    container.innerHTML = `
      <div class="glass-panel border border-sky-200 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <span class="bg-sky-100 text-sky-800 border border-sky-300 text-xs px-3 py-1 rounded-full font-bold">🧩 สายประกอบ Prompt • 60 วินาที</span>
            <h2 class="text-xl font-bold text-slate-800 mt-1">Prompt Builder Sprint</h2>
            <p class="text-xs sm:text-sm text-slate-600">แตะเลือกชิ้นส่วน Prompt ให้ครบ 4 ช่องตามลำดับ <strong>บทบาท ➔ บริบท ➔ งาน ➔ รูปแบบผลลัพธ์</strong> ระวังตัวเลือกหลอก!</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-900">เวลา: <span id="ps-time" class="text-base text-amber-700 font-extrabold">60</span>s</div>
            <div class="bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-xl text-xs font-bold text-sky-900">คะแนน: <span id="ps-score" class="text-base text-sky-700 font-extrabold">0</span></div>
            <div class="bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-900">สำเร็จ: <span id="ps-done" class="text-base text-emerald-700 font-extrabold">0</span></div>
            <button id="ps-start-btn" type="button" class="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-sm transition">▶️ เริ่มเกม</button>
          </div>
        </div>

        <div id="ps-stage" class="bg-gradient-to-br from-sky-50/70 to-teal-50/70 border border-sky-200 rounded-2xl p-4 sm:p-5 min-h-[300px] flex flex-col justify-center">
          <div class="text-center space-y-3 py-6">
            <div class="text-5xl">🧩</div>
            <h3 class="text-lg font-extrabold text-slate-800">พร้อมฝึกประกอบ Prompt แบบมือโปรหรือยัง?</h3>
            <p class="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">ทุกข้อที่ประกอบครบ 4 ช่องถูกต้องจะได้รับ <strong>+120 แต้ม + โบนัส Combo + ต่อเวลา +3 วินาที!</strong></p>
            <button id="ps-start-btn-2" type="button" class="bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 text-white font-extrabold text-sm px-6 py-2.5 rounded-2xl shadow-md transition">▶️ เริ่มภารกิจ 60 วินาที</button>
          </div>
        </div>
      </div>
    `;

    const timeEl = container.querySelector("#ps-time");
    const scoreEl = container.querySelector("#ps-score");
    const doneEl = container.querySelector("#ps-done");
    const stageEl = container.querySelector("#ps-stage");
    const startBtn = container.querySelector("#ps-start-btn");

    let timeLeft = 60, score = 0, solved = 0, combo = 0, timerId = null, running = false;
    let curScenario = null, slotIdx = 0, deck = [], orderQueue = [];

    function shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    function getLevelName(sc) {
      if (sc >= 1200) return "หฤโหด";
      if (sc >= 700) return "ยาก";
      if (sc >= 300) return "ปานกลาง";
      return "ง่าย";
    }
    function nextScenario() {
      if (orderQueue.length === 0) orderQueue = shuffle(SCENARIOS);
      curScenario = orderQueue.pop();
      slotIdx = 0;
      const dist = shuffle(DISTRACTORS).slice(0, 2);
      const raw = [
        ...curScenario.parts.map((text, idx) => ({ text, roleIdx: idx, used: false })),
        ...dist.map(text => ({ text, roleIdx: -1, used: false }))
      ];
      deck = shuffle(raw);
      renderStage();
    }
    function renderStage(feedback) {
      if (!curScenario) return;
      const slotsHtml = SLOT_LABELS.map((lbl, i) => {
        const filled = i < slotIdx;
        const isCurrent = i === slotIdx;
        return `
          <div class="rounded-xl p-2.5 border-2 transition ${filled ? 'bg-emerald-50 border-emerald-400 text-emerald-900' : isCurrent ? 'bg-white border-sky-500 ring-2 ring-sky-200 text-sky-900' : 'bg-white/60 border-dashed border-slate-300 text-slate-400'}">
            <p class="text-[10px] font-extrabold uppercase tracking-wide">${lbl}</p>
            <p class="text-xs font-semibold mt-0.5 leading-snug">${filled ? `✅ ${esc(curScenario.parts[i])}` : isCurrent ? "⬅️ เลือกชิ้นส่วนให้ตรงช่องนี้" : "รอเติม..."}</p>
          </div>
        `;
      }).join("");

      const choicesHtml = deck.map((d, idx) => `
        <button type="button" data-idx="${idx}" ${d.used ? "disabled" : ""} class="ps-choice text-left rounded-xl p-3 border-2 text-xs sm:text-[13px] font-semibold leading-snug transition ${d.used ? 'bg-slate-100 border-slate-200 text-slate-300 line-through cursor-default' : 'bg-white hover:bg-sky-50 hover:border-sky-400 border-slate-200 text-slate-800 shadow-2xs active:scale-[0.98]'}">
          ${esc(d.text)}
        </button>
      `).join("");

      stageEl.innerHTML = `
        <div class="space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-[11px] font-bold text-sky-700">🎯 สถานการณ์ที่ ${solved + 1}${combo > 1 ? ` • ⚡ Combo x${combo}` : ""}</p>
              <h3 class="text-base sm:text-lg font-extrabold text-slate-900">${esc(curScenario.title)}</h3>
            </div>
            ${feedback ? `<span class="text-xs font-extrabold px-3 py-1 rounded-full ${feedback.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}">${esc(feedback.msg)}</span>` : ""}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">${slotsHtml}</div>
          <div class="pt-1">
            <p class="text-[11px] font-bold text-slate-600 mb-2">แตะเลือกชิ้นส่วนสำหรับช่อง <span class="text-sky-700 font-extrabold">${SLOT_LABELS[slotIdx] || ""}</span>:</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${choicesHtml}</div>
          </div>
        </div>
      `;

      stageEl.querySelectorAll(".ps-choice").forEach(btn => {
        btn.addEventListener("click", () => {
          if (!running) return;
          const idx = parseInt(btn.dataset.idx, 10);
          const item = deck[idx];
          if (!item || item.used) return;
          if (item.roleIdx === slotIdx) {
            item.used = true;
            slotIdx++;
            playSfx("click");
            if (slotIdx >= 4) {
              solved++;
              combo++;
              const bonus = 120 + (combo - 1) * 25;
              score += bonus;
              timeLeft = Math.min(90, timeLeft + 3);
              scoreEl.innerText = score;
              doneEl.innerText = solved;
              timeEl.innerText = timeLeft;
              playSfx("success");
              notify("🎉", `ประกอบครบ! +${bonus} แต้ม`, `ต่อเวลา +3 วินาที (Combo x${combo})`);
              nextScenario();
            } else {
              renderStage({ ok: true, msg: "✅ ถูกต้อง! เลือกช่องถัดไป" });
            }
          } else {
            combo = 0;
            score = Math.max(0, score - 10);
            scoreEl.innerText = score;
            playSfx("wrong");
            const hint = item.roleIdx === -1
              ? "❌ ชิ้นนั้นเป็นตัวเลือกหลอก (Prompt อ่อน)"
              : `❌ ชิ้นนั้นเหมาะกับช่อง ${SLOT_LABELS[item.roleIdx]} มากกว่า`;
            renderStage({ ok: false, msg: hint });
          }
        });
      });
    }
    function finish() {
      running = false;
      if (timerId) { clearInterval(timerId); timerId = null; }
      const lName = getLevelName(score);
      stageEl.innerHTML = `
        <div class="text-center space-y-3 py-6">
          <div class="text-5xl">🏁</div>
          <h3 class="text-xl font-extrabold text-slate-900">หมดเวลา! ทำได้ ${score.toLocaleString()} คะแนน</h3>
          <p class="text-sm font-bold text-sky-700">ประกอบ Prompt สำเร็จ ${solved} สถานการณ์ • ระดับ ${lName}</p>
          <p class="text-xs text-slate-500">บันทึกโบนัส XP เข้าทำเนียบแชมป์เรียบร้อยแล้วครับ</p>
          <button id="ps-replay-btn" type="button" class="bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm px-6 py-2.5 rounded-2xl shadow-md transition">🔄 เล่นอีกครั้ง</button>
        </div>
      `;
      stageEl.querySelector("#ps-replay-btn").addEventListener("click", start);
      saveHubScore("prompt_sprint", "Prompt Builder Sprint", score, lName, 200);
    }
    function start() {
      if (timerId) { clearInterval(timerId); timerId = null; }
      timeLeft = 60; score = 0; solved = 0; combo = 0;
      orderQueue = [];
      running = true;
      timeEl.innerText = timeLeft;
      scoreEl.innerText = score;
      doneEl.innerText = solved;
      startBtn.innerText = "🔄 เริ่มใหม่";
      playSfx("click");
      nextScenario();
      timerId = setInterval(() => {
        if (!running || !isArcadeVisible()) return;
        timeLeft--;
        timeEl.innerText = Math.max(0, timeLeft);
        if (timeLeft <= 0) finish();
      }, 1000);
    }

    startBtn.addEventListener("click", start);
    const s2 = container.querySelector("#ps-start-btn-2");
    if (s2) s2.addEventListener("click", start);

    return () => {
      running = false;
      if (timerId) { clearInterval(timerId); timerId = null; }
    };
  }

  /* ==========================================================================
   * GAME 4: Hallucination & PDPA Hunter (45s — จับผิด AI & ความปลอดภัยข้อมูล)
   * ========================================================================== */
  function mountAiHunter(container) {
    const CARDS = [
      { text: "อัปโหลดไฟล์ Excel ที่มีชื่อ–นามสกุลและเลขบัตรประชาชนนักเรียนลง AI สาธารณะเพื่อให้ช่วยตัดเกรด", ok: false, note: "เสี่ยง PDPA สูงมาก! ต้องตัดข้อมูลระบุตัวตนออกก่อนเสมอ" },
      { text: "ใช้ AI สร้างโจทย์คณิตศาสตร์คู่ขนาน 5 ข้อโดยระบุเพียงระดับชั้นและตัวชี้วัด แล้วครูตรวจเฉลยซ้ำ", ok: true, note: "ปลอดภัยและตรงจุด — ไม่ส่งข้อมูลนักเรียน และครูตรวจสอบผลลัพธ์ก่อนใช้" },
      { text: "AI อ้างถึง 'ประกาศ ศธ. ฉบับที่ 99/2569 ลงวันที่ 30 ก.พ. 2569' แล้วนำไปแปะในรายงาน SAR ทันที", ok: false, note: "AI มั่ว (Hallucination)! วันที่ 30 ก.พ. ไม่มีจริง ต้องตรวจแหล่งทางการเสมอ" },
      { text: "ขอให้ AI ช่วยร่างเกณฑ์ Rubric 4 ระดับสำหรับโครงงานวิทยาศาสตร์แล้วนำมาปรับให้เหมาะกับบริบทห้องเรียน", ok: true, note: "ดีเยี่ยม — ช่วยประหยัดเวลาและครูยังมีบทบาทตัดสินใจหลัก" },
      { text: "พิมพ์ประวัติการเจ็บป่วยและปัญหาครอบครัวของเด็กชาย ก. ลงแชตบอทฟรีเพื่อให้ช่วยเขียนแผนดูแล", ok: false, note: "ผิดหลัก PDPA! ข้อมูลอ่อนไหวของเด็กห้ามป้อนลง AI สาธารณะ" },
      { text: "แทนที่ชื่อนักเรียนด้วยรหัสสมมติ (เช่น S01, S02) ก่อนให้ AI ช่วยจัดกลุ่มทักษะการอ่าน", ok: true, note: "ทำได้ถูกต้องตามหลัก De-identification ปกป้องความเป็นส่วนตัว" },
      { text: "ใช้ AI สร้างใบงานภาษาไทยแล้วแจกนักเรียนทันทีโดยไม่อ่านตรวจคำสะกดและความถูกต้อง", ok: false, note: "เสี่ยงให้ข้อมูลผิดพลาดแก่นักเรียน ครูต้องตรวจ (Human-in-the-loop) ทุกครั้ง" },
      { text: "ให้ AI แปลงบันทึกการประชุม PLC ดิบให้เป็นตารางสรุปประเด็นสำคัญเพื่อเตรียมนำเสนอผู้บริหาร", ok: true, note: "ใช้ AI ลดภาระงานเอกสารได้จริงและยังคงข้อเท็จจริงเดิม" },
      { text: "AI สร้างรายการบรรณานุกรมวิจัยภาษาไทย 10 เรื่อง จึงนำไปอ้างอิงในรายงานวิจัย 5 บทโดยไม่เช็กต้นฉบับ", ok: false, note: "บรรณานุกรมที่ AI แต่งอาจไม่มีอยู่จริง ต้องค้นยืนยันจากแหล่งจริงก่อนอ้างอิง" },
      { text: "ใช้ AI ช่วยออกแบบคำถามปลายเปิด (HOTS) 3 ระดับสำหรับสอนคละชั้นในชั่วโมงเดียว", ok: true, note: "ตรงแนวทาง Active Learning และ Differentiated Instruction" },
      { text: "ถ่ายภาพใบหน้านักเรียนที่กำลังนั่งสอบไปอัปโหลดลง AI แปลกหน้าเพื่อให้ช่วยตรวจว่าใครดูเครียด", ok: false, note: "ละเมิดสิทธิและข้อมูลชีวภาพของเด็ก ไม่ควรทำอย่างยิ่ง" },
      { text: "ใช้ AI ช่วยตรวจทานภาษาทางการและคำผิดในร่างบันทึกข้อความราชการก่อนเสนอ ผอ. ลงนาม", ok: true, note: "ช่วยลดงานซ้ำซ้อนและทำให้เอกสารเรียบร้อยขึ้น (โดยไม่มีข้อมูลลับ)" },
      { text: "คัดลอกคำตอบ AI ที่บอกว่า 'อัตราเงินเดือนและเกณฑ์ ว.PA เปลี่ยนใหม่แล้ว' โดยไม่ตรวจประกาศ ก.ค.ศ.", ok: false, note: "ข้อมูลกฎหมาย/ระเบียบต้องตรวจสอบจากเว็บไซต์ทางการเสมอ" },
      { text: "ขอให้ AI เสนอแนวทางสื่อสารเชิงบวกกับผู้ปกครองเมื่อต้องแจ้งพัฒนาการที่ควรเสริมของนักเรียน", ok: true, note: "ช่วยเตรียมถ้อยคำสุภาพสร้างสรรค์โดยไม่เปิดเผยชื่อจริงของนักเรียน" },
      { text: "ให้นักเรียนใช้ AI ตอบข้อสอบทั้งหมดแทนการคิดเองแล้วให้คะแนนเต็มทุกครั้ง", ok: false, note: "บั่นทอนการเรียนรู้และทำให้การวัดผลไม่สะท้อนสมรรถนะจริง" },
      { text: "นำข้อมูลจุดอ่อนรายตัวชี้วัด (ไม่มีชื่อเด็ก) ไปให้ AI ช่วยร่างแผนซ่อมเสริม 10 นาทีท้ายคาบ", ok: true, note: "เป็น Data-Driven Teaching ที่ปลอดภัยและใช้งานได้จริง" },
      { text: "เชื่อผลคำนวณสถิติซับซ้อนจาก AI แบบข้อความโดยไม่กดตรวจสูตรซ้ำใน Google Sheets / Excel", ok: false, note: "โมเดลภาษาอาจคำนวณตัวเลขผิดพลาดได้ ต้องตรวจด้วยเครื่องคิดเลข/Sheets" },
      { text: "ให้ AI ช่วยจัดลำดับสไลด์ Canva สำหรับนำเสนอผลงานโรงเรียนโดยใช้ข้อมูลสรุปสาธารณะ", ok: true, note: "รวดเร็ว ปลอดภัย และช่วยให้การสื่อสารน่าสนใจขึ้นมาก" }
    ];

    container.innerHTML = `
      <div class="glass-panel border border-rose-200 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <span class="bg-rose-100 text-rose-800 border border-rose-300 text-xs px-3 py-1 rounded-full font-bold">🛡️ สายไหวพริบ • 45 วินาที</span>
            <h2 class="text-xl font-bold text-slate-800 mt-1">จับผิด AI (Hallucination &amp; PDPA Hunter)</h2>
            <p class="text-xs sm:text-sm text-slate-600">ตัดสินใจให้ไว! กรณีไหน <strong>✅ ใช้ได้จริง</strong> หรือ <strong>🚨 AI มั่ว / เสี่ยง PDPA</strong> (ตอบถูกติดกัน 5 ครั้งต่อเวลา +4s)</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-900">เวลา: <span id="ah-time" class="text-base text-amber-700 font-extrabold">45</span>s</div>
            <div class="bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-xl text-xs font-bold text-sky-900">คะแนน: <span id="ah-score" class="text-base text-sky-700 font-extrabold">0</span></div>
            <div class="bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-xl text-xs font-bold text-purple-900">Combo: <span id="ah-combo" class="text-base text-purple-700 font-extrabold">0</span></div>
            <button id="ah-start-btn" type="button" class="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-sm transition">▶️ เริ่มเกม</button>
          </div>
        </div>

        <div id="ah-stage" class="bg-gradient-to-br from-rose-50/70 via-white to-emerald-50/70 border border-slate-200 rounded-2xl p-4 sm:p-6 min-h-[270px] flex flex-col items-center justify-center text-center space-y-4">
          <div class="text-5xl">🛡️</div>
          <h3 class="text-lg font-extrabold text-slate-800">ทดสอบเซนส์จับผิด AI ของคุณครู &amp; ผู้บริหาร!</h3>
          <p class="text-xs sm:text-sm text-slate-600 max-w-md">กดปุ่มซ้าย <code>←</code> หาก <strong>AI มั่ว / เสี่ยง PDPA</strong> หรือปุ่มขวา <code>→</code> หาก <strong>ใช้ได้จริงอย่างปลอดภัย</strong></p>
          <button id="ah-start-btn-2" type="button" class="bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-700 hover:to-amber-600 text-white font-extrabold text-sm px-6 py-2.5 rounded-2xl shadow-md transition">▶️ เริ่มภารกิจ 45 วินาที</button>
        </div>
      </div>
    `;

    const timeEl = container.querySelector("#ah-time");
    const scoreEl = container.querySelector("#ah-score");
    const comboEl = container.querySelector("#ah-combo");
    const stageEl = container.querySelector("#ah-stage");
    const startBtn = container.querySelector("#ah-start-btn");

    let timeLeft = 45, score = 0, combo = 0, answered = 0, correctCnt = 0;
    let timerId = null, running = false, queue = [], curCard = null, lastNote = null;

    function shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    function getLevelName(sc) {
      if (sc >= 1000) return "หฤโหด";
      if (sc >= 600) return "ยาก";
      if (sc >= 250) return "ปานกลาง";
      return "ง่าย";
    }
    function nextCard() {
      if (queue.length === 0) queue = shuffle(CARDS);
      curCard = queue.pop();
      renderCard();
    }
    function renderCard() {
      if (!curCard) return;
      stageEl.innerHTML = `
        <div class="w-full max-w-xl space-y-4">
          ${lastNote ? `<div class="text-xs font-bold px-3.5 py-2 rounded-xl border ${lastNote.ok ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-rose-50 border-rose-300 text-rose-800'}">${esc(lastNote.msg)}</div>` : ""}
          <div class="bg-white border-2 border-slate-200 rounded-3xl p-5 sm:p-6 shadow-md">
            <span class="text-[11px] font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">กรณีที่ ${answered + 1}</span>
            <p class="text-base sm:text-lg font-extrabold text-slate-900 leading-relaxed mt-3">${esc(curCard.text)}</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button id="ah-btn-bad" type="button" class="bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-extrabold py-3.5 px-4 rounded-2xl shadow-md text-sm sm:text-base transition flex items-center justify-center gap-2">
              <span>🚨</span><span>AI มั่ว / เสี่ยง PDPA</span>
            </button>
            <button id="ah-btn-ok" type="button" class="bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-extrabold py-3.5 px-4 rounded-2xl shadow-md text-sm sm:text-base transition flex items-center justify-center gap-2">
              <span>✅</span><span>ใช้ได้จริง / ปลอดภัย</span>
            </button>
          </div>
          <p class="text-[11px] text-slate-400">คีย์ลัด: <code>←</code> AI มั่ว/เสี่ยง PDPA • <code>→</code> ใช้ได้จริง</p>
        </div>
      `;
      stageEl.querySelector("#ah-btn-bad").addEventListener("click", () => judge(false));
      stageEl.querySelector("#ah-btn-ok").addEventListener("click", () => judge(true));
    }
    function judge(pickOk) {
      if (!running || !curCard) return;
      answered++;
      if (pickOk === curCard.ok) {
        correctCnt++;
        combo++;
        const pts = 40 + (combo - 1) * 15;
        score += pts;
        let bonusNote = "";
        if (combo > 0 && combo % 5 === 0) {
          timeLeft = Math.min(75, timeLeft + 4);
          bonusNote = " • ต่อเวลา +4s!";
          playSfx("badge");
        } else {
          playSfx("success");
        }
        lastNote = { ok: true, msg: `✅ แม่นมาก (+${pts}${bonusNote}): ${curCard.note}` };
      } else {
        combo = 0;
        score = Math.max(0, score - 15);
        playSfx("wrong");
        lastNote = { ok: false, msg: `❌ พลาดนิดเดียว: ${curCard.note}` };
      }
      timeEl.innerText = Math.max(0, timeLeft);
      scoreEl.innerText = score;
      comboEl.innerText = combo;
      nextCard();
    }
    function finish() {
      running = false;
      if (timerId) { clearInterval(timerId); timerId = null; }
      const lName = getLevelName(score);
      const acc = answered > 0 ? Math.round((correctCnt / answered) * 100) : 0;
      stageEl.innerHTML = `
        <div class="text-center space-y-3 py-5">
          <div class="text-5xl">🏁</div>
          <h3 class="text-xl font-extrabold text-slate-900">หมดเวลา! ทำได้ ${score.toLocaleString()} คะแนน</h3>
          <p class="text-sm font-bold text-rose-700">ตอบถูก ${correctCnt}/${answered} ข้อ (${acc}%) • ระดับ ${lName}</p>
          <p class="text-xs text-slate-500">บันทึกโบนัส XP เข้าทำเนียบแชมป์เรียบร้อยแล้วครับ</p>
          <button id="ah-replay-btn" type="button" class="bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm px-6 py-2.5 rounded-2xl shadow-md transition">🔄 เล่นอีกครั้ง</button>
        </div>
      `;
      stageEl.querySelector("#ah-replay-btn").addEventListener("click", start);
      saveHubScore("ai_hunter", "จับผิด AI & PDPA", score, lName, 200);
    }
    function start() {
      if (timerId) { clearInterval(timerId); timerId = null; }
      timeLeft = 45; score = 0; combo = 0; answered = 0; correctCnt = 0;
      lastNote = null; queue = []; running = true;
      timeEl.innerText = timeLeft; scoreEl.innerText = score; comboEl.innerText = combo;
      startBtn.innerText = "🔄 เริ่มใหม่";
      playSfx("click");
      nextCard();
      timerId = setInterval(() => {
        if (!running || !isArcadeVisible()) return;
        timeLeft--;
        timeEl.innerText = Math.max(0, timeLeft);
        if (timeLeft <= 0) finish();
      }, 1000);
    }

    startBtn.addEventListener("click", start);
    const s2 = container.querySelector("#ah-start-btn-2");
    if (s2) s2.addEventListener("click", start);

    attachKeyHandler((e) => {
      if (!running) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); judge(false); }
      else if (e.key === "ArrowRight") { e.preventDefault(); judge(true); }
    });

    return () => {
      running = false;
      if (timerId) { clearInterval(timerId); timerId = null; }
    };
  }

  window.ArcadeHub = {
    mount: function (gameKey, containerEl) {
      stopAll();
      if (!containerEl) return;
      activeGameKey = gameKey;
      if (gameKey === "tetris") activeCleanup = mountTetris(containerEl);
      else if (gameKey === "prompt_sprint") activeCleanup = mountPromptSprint(containerEl);
      else if (gameKey === "ai_hunter") activeCleanup = mountAiHunter(containerEl);
    },
    stopAll: stopAll,
    getActiveGame: function () { return activeGameKey; }
  };
})();
