// script.js - Frontend logic for Missionaries & Cannibals

// ─── SOLVER MODE ──────────────────────────────────────────────────────────────

/**
 * Reads inputs, calls /solve endpoint via fetch,
 * and renders the BFS solution on the page.
 */
async function runSolver() {
  const m = parseInt(document.getElementById("solver-m").value);
  const c = parseInt(document.getElementById("solver-c").value);
  const output = document.getElementById("solver-output");

  // Guard against empty / non-numeric inputs
  if (isNaN(m) || isNaN(c) || m < 1 || c < 1) {
    output.innerHTML = `<div class="msg-error">⚠ Please enter valid numbers (min 1) for both fields.</div>`;
    return;
  }

  // Show loading indicator
  output.innerHTML = `<div class="loading">COMPUTING OPTIMAL PATH</div>`;

  try {
    const response = await fetch("/solve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ missionaries: m, cannibals: c })
    });

    const data = await response.json();

    if (data.error) {
      output.innerHTML = `<div class="msg-error">⚠ ${data.error}</div>`;
      return;
    }

    renderSolution(data.solution, m, c);

  } catch (err) {
    output.innerHTML = `<div class="msg-error">⚠ Network error. Is Flask running?</div>`;
  }
}

/**
 * Renders the formatted solution into the solver output div.
 */
function renderSolution(sol, total_m, total_c) {
  const output = document.getElementById("solver-output");

  // Stats header
  let html = `
    <div class="result-header">
      <div class="stat-box">
        <div class="stat-label">Min Steps</div>
        <div class="stat-value">${sol.total_steps}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Path Cost</div>
        <div class="stat-value">${sol.path_cost}</div>
      </div>
    </div>
    <div class="steps-container">
  `;

  // Initial state row
  const s0 = sol.initial_state;
  html += `
    <div class="step-item" style="border-left-color: var(--muted); animation-delay: 0s;">
      <div class="step-num">S0</div>
      <div class="step-body">
        <div class="step-move">📍 INITIAL STATE</div>
        <div class="step-state">
          LEFT: <span>${emojiRow('👨‍🔬', s0.m_left)}${emojiRow('🧟', s0.c_left)}</span>
          &nbsp;|&nbsp;
          RIGHT: <span>${emojiRow('👨‍🔬', s0.m_right)}${emojiRow('🧟', s0.c_right)}</span>
          &nbsp;|&nbsp; Boat: <span>${s0.boat}</span>
        </div>
      </div>
    </div>
  `;

  // Each step
  sol.steps.forEach((step, idx) => {
    const delay = (idx * 0.05).toFixed(2);
    const st = step.state_after;
    const moveDesc = buildMoveDesc(step);

    html += `
      <div class="step-item" style="animation-delay: ${delay}s;">
        <div class="step-num">${step.step}</div>
        <div class="step-body">
          <div class="step-move">${step.direction} &nbsp; ${moveDesc}</div>
          <div class="step-state">
            LEFT: <span>${emojiRow('👨‍🔬', st.m_left)}${emojiRow('🧟', st.c_left)}</span>
            &nbsp;|&nbsp;
            RIGHT: <span>${emojiRow('👨‍🔬', st.m_right)}${emojiRow('🧟', st.c_right)}</span>
            &nbsp;|&nbsp; Boat: <span>${st.boat}</span>
          </div>
        </div>
      </div>
    `;
  });

  html += `</div>`; // .steps-container

  output.innerHTML = html;
}

/** Returns a string of repeated emojis (empty string if count=0). */
function emojiRow(emoji, count) {
  return count > 0 ? emoji.repeat(count) + ' ' : '—';
}

/** Describes what moved this step. */
function buildMoveDesc(step) {
  const parts = [];
  if (step.missionaries_moved > 0) parts.push(`${step.missionaries_moved}👨‍🔬`);
  if (step.cannibals_moved > 0)    parts.push(`${step.cannibals_moved}🧟`);
  return `Send ${parts.join(' + ')} ${step.direction.includes('Right') ? '→' : '←'}`;
}

// ─── CHALLENGE GAME MODE ──────────────────────────────────────────────────────

// Game state
let game = {};

/** Initialise / reset game state. */
function resetGame() {
  const TOTAL = 3;
  game = {
    mLeft: TOTAL, cLeft: TOTAL,
    mRight: 0,    cRight: 0,
    boat: 'left',   // 'left' | 'right'
    moves: 0,
    over: false,
    won: false,
    total: TOTAL
  };
  document.getElementById("game-m").value = 1;
  document.getElementById("game-c").value = 0;
  document.getElementById("go-btn").disabled = false;
  setStatus("ok", "🚤 Make your first move!");
  renderGame();
}

/** Process a single move. */
function makeMove() {
  if (game.over || game.won) { resetGame(); return; }

  const dm = Math.max(0, Math.min(2, parseInt(document.getElementById("game-m").value) || 0));
  const dc = Math.max(0, Math.min(2, parseInt(document.getElementById("game-c").value) || 0));

  // ── Validate move ──
  if (dm + dc < 1 || dm + dc > 2) {
    setStatus("error", "⚠ Boat needs 1 or 2 people!");
    return;
  }
  if (dm < 0 || dc < 0) {
    setStatus("error", "⚠ Negative values not allowed.");
    return;
  }

  // People available on departure bank
  const fromM = game.boat === 'left' ? game.mLeft : game.mRight;
  const fromC = game.boat === 'left' ? game.cLeft : game.cRight;

  if (dm > fromM || dc > fromC) {
    setStatus("error", "⚠ Not enough people on departure bank!");
    return;
  }

  // ── Apply move ──
  if (game.boat === 'left') {
    game.mLeft  -= dm;  game.cLeft  -= dc;
    game.mRight += dm;  game.cRight += dc;
    game.boat = 'right';
  } else {
    game.mRight -= dm;  game.cRight -= dc;
    game.mLeft  += dm;  game.cLeft  += dc;
    game.boat = 'left';
  }
  game.moves++;

  // ── Check validity ──
  if (!isStateValid()) {
    game.over = true;
    // Re-enable button so user can press GO to restart (as the message says)
    document.getElementById("go-btn").disabled = false;
    setStatus("error", "💀 Missionaries eaten! GAME OVER — Press GO to restart.");
    renderGame();
    return;
  }

  // ── Check win ──
  if (game.mRight === game.total && game.cRight === game.total) {
    game.won = true;
    // Re-enable button so user can press GO to play again
    document.getElementById("go-btn").disabled = false;
    setStatus("win", `🏆 YOU WIN! Crossed in ${game.moves} moves. Press GO to play again.`);
    renderGame();
    return;
  }

  setStatus("ok", `🚤 Boat now on ${game.boat.toUpperCase()} bank. Move ${game.moves} done.`);
  renderGame();
}

/** Check if current state is safe (no missionaries eaten). */
function isStateValid() {
  // Left bank
  if (game.mLeft > 0 && game.cLeft > game.mLeft) return false;
  // Right bank
  if (game.mRight > 0 && game.cRight > game.mRight) return false;
  return true;
}

/** Re-render the river display and move counter. */
function renderGame() {
  // Left bank entities
  document.getElementById("left-bank").innerHTML =
    buildBankHTML(game.mLeft, game.cLeft);

  // Right bank entities
  document.getElementById("right-bank").innerHTML =
    buildBankHTML(game.mRight, game.cRight);

  // Boat position
  const boatEl  = document.getElementById("boat-emoji");
  const sideEl  = document.getElementById("boat-side-label");
  sideEl.textContent = game.boat.toUpperCase();
  // Flip emoji direction when on right side
  boatEl.style.transform = game.boat === 'right' ? 'scaleX(-1)' : 'scaleX(1)';

  // Move counter (zero-padded)
  document.getElementById("move-count").textContent =
    String(game.moves).padStart(3, '0');
}

/** Build entity emoji string for one bank. */
function buildBankHTML(m, c) {
  let html = '';
  for (let i = 0; i < m; i++) html += '<span title="Missionary">👨‍🔬</span>';
  for (let i = 0; i < c; i++) html += '<span title="Cannibal">🧟</span>';
  if (!html) html = '<span style="color:#334">—</span>';
  return html;
}

/** Set the game status bar. */
function setStatus(type, msg) {
  const el = document.getElementById("game-status");
  el.className = 'game-status';
  if (type === 'error') el.classList.add('status-error');
  else if (type === 'win') el.classList.add('status-win');
  else el.classList.add('status-ok');
  el.textContent = msg;
}

// ─── Allow Enter key to trigger solver ────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  // Init game on load
  resetGame();

  // Enter key in solver inputs triggers solve
  ["solver-m", "solver-c"].forEach(id => {
    document.getElementById(id).addEventListener("keydown", e => {
      if (e.key === "Enter") runSolver();
    });
  });

  // Enter key in game inputs triggers move
  ["game-m", "game-c"].forEach(id => {
    document.getElementById(id).addEventListener("keydown", e => {
      if (e.key === "Enter") makeMove();
    });
  });
});
