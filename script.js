(function () {
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const resetBtn = document.getElementById('reset');
  const resetScoreBtn = document.getElementById('resetScore');
  const changePlayersBtn = document.getElementById('changePlayers');
  const scoreXEl = document.getElementById('scoreX');
  const scoreOEl = document.getElementById('scoreO');
  const scoreDEl = document.getElementById('scoreD');
  const labelXEl = document.getElementById('labelX');
  const labelOEl = document.getElementById('labelO');
  const footerNote = document.getElementById('footerNote');

  const setupOverlay = document.getElementById('setupOverlay');
  const setupForm = document.getElementById('setupForm');
  const modeSetup = document.getElementById('modeSetup');
  const nameXInput = document.getElementById('nameX');
  const nameOInput = document.getElementById('nameO');
  const nameOField = document.getElementById('nameOField');
  const difficultyField = document.getElementById('difficultyField');
  const difficultySelect = document.getElementById('difficulty');
  const gameArea = document.getElementById('gameArea');

  const WIN_LINES = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  let board = Array(9).fill(null);
  let current = 'X';
  let gameOver = false;
  let scores = { X: 0, O: 0, D: 0 };
  let mode = 'pvp';
  let names = { X: 'Player 1', O: 'Player 2' };
  let mistakeChance = 0.35;

  modeSetup.addEventListener('change', () => {
    const isCpu = modeSetup.value === 'cpu';
    nameOField.classList.toggle('hidden', isCpu);
    difficultyField.classList.toggle('hidden', !isCpu);
  });

  setupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    mode = modeSetup.value;
    names.X = nameXInput.value.trim() || 'Player 1';
    names.O = mode === 'cpu' ? 'Computer' : (nameOInput.value.trim() || 'Player 2');
    mistakeChance = parseFloat(difficultySelect.value);

    labelXEl.textContent = names.X;
    labelOEl.textContent = names.O;
    footerNote.textContent = mode === 'cpu'
      ? names.X + ' vs the Computer (' + difficultySelect.options[difficultySelect.selectedIndex].text + ').'
      : names.X + ' vs ' + names.O + '.';

    setupOverlay.classList.add('hidden');
    gameArea.classList.remove('hidden');

    scores = { X: 0, O: 0, D: 0 };
    updateScoreboard();
    newRound();
  });

  changePlayersBtn.addEventListener('click', () => {
    gameArea.classList.add('hidden');
    setupOverlay.classList.remove('hidden');
  });

  const cells = [];
  for (let i = 0; i < 9; i++) {
    const btn = document.createElement('button');
    btn.className = 'cell';
    btn.dataset.index = i;
    btn.addEventListener('click', () => handleMove(i));
    boardEl.appendChild(btn);
    cells.push(btn);
  }

  function handleMove(i) {
    if (gameOver || board[i]) return;
    makeMove(i, current);

    const result = checkResult();
    if (result) {
      finishGame(result);
      return;
    }

    current = current === 'X' ? 'O' : 'X';
    updateStatus();

    if (!gameOver && mode === 'cpu' && current === 'O') {
      setTimeout(cpuMove, 350);
    }
  }

  function makeMove(i, player) {
    board[i] = player;
    cells[i].textContent = player;
    cells[i].classList.add(player.toLowerCase());
    cells[i].disabled = true;
  }

  function checkResult() {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }
    if (board.every(cell => cell)) {
      return { winner: null, line: null };
    }
    return null;
  }

  function finishGame(result) {
    gameOver = true;
    if (result.winner) {
      scores[result.winner]++;
      statusEl.textContent = names[result.winner] + ' wins!';
      statusEl.className = 'win';
      result.line.forEach(idx => cells[idx].classList.add('win-cell'));
    } else {
      scores.D++;
      statusEl.textContent = "It's a draw!";
      statusEl.className = 'draw';
    }
    cells.forEach(c => c.disabled = true);
    updateScoreboard();
  }

  function updateStatus() {
    statusEl.className = '';
    statusEl.textContent = names[current] + "'s turn";
  }

  function updateScoreboard() {
    scoreXEl.textContent = scores.X;
    scoreOEl.textContent = scores.O;
    scoreDEl.textContent = scores.D;
  }

  function cpuMove() {
    if (gameOver) return;
    const move = bestMove();
    if (move === -1) return;
    handleMove(move);
  }

  // Minimax-based AI that occasionally skips the optimal move so games
  // aren't always draws. Higher mistakeChance = more winnable for the human.
  function bestMove() {
    const moves = [];
    for (let i = 0; i < 9; i++) {
      if (!board[i]) {
        board[i] = 'O';
        const score = minimax(board, 0, false);
        board[i] = null;
        moves.push({ score, index: i });
      }
    }
    moves.sort((a, b) => b.score - a.score);

    if (moves.length > 1 && Math.random() < mistakeChance) {
      const pool = moves.slice(1);
      return pool[Math.floor(Math.random() * pool.length)].index;
    }
    return moves[0].index;
  }

  function minimax(b, depth, isMaximizing) {
    const result = checkResultFor(b);
    if (result !== null) {
      if (result === 'O') return 10 - depth;
      if (result === 'X') return depth - 10;
      return 0;
    }

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (!b[i]) {
          b[i] = 'O';
          best = Math.max(best, minimax(b, depth + 1, false));
          b[i] = null;
        }
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (!b[i]) {
          b[i] = 'X';
          best = Math.min(best, minimax(b, depth + 1, true));
          b[i] = null;
        }
      }
      return best;
    }
  }

  function checkResultFor(b) {
    for (const [a, bb, c] of WIN_LINES) {
      if (b[a] && b[a] === b[bb] && b[a] === b[c]) return b[a];
    }
    if (b.every(cell => cell)) return 'draw';
    return null;
  }

  function newRound() {
    board = Array(9).fill(null);
    current = 'X';
    gameOver = false;
    cells.forEach(c => {
      c.textContent = '';
      c.className = 'cell';
      c.disabled = false;
    });
    updateStatus();
  }

  resetBtn.addEventListener('click', newRound);
  resetScoreBtn.addEventListener('click', () => {
    scores = { X: 0, O: 0, D: 0 };
    updateScoreboard();
    newRound();
  });
})();
