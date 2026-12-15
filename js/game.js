(function (global) {
  'use strict';

  const PuzzleGeometry = global.PuzzleGeometry;
  const PuzzleStorage = global.PuzzleStorage;
  const PuzzleI18n = global.PuzzleI18n;

  // DOM Elements
  const canvas = document.getElementById('puzzle-canvas');
  const ctx = canvas.getContext('2d');
  const boardContainer = document.getElementById('board-container');

  const btnWelcomeChoose = document.getElementById('btn-welcome-choose');
  const btnStartGame = document.getElementById('btn-start-game');
  const btnCancelSetup = document.getElementById('btn-cancel-setup');
  const setupGridInfo = document.getElementById('setup-grid-info');
  const btnSampleImage = document.getElementById('btn-sample-image');
  const fileInput = document.getElementById('file-input');

  const selectPieceCount = document.getElementById('piece-count');
  const customPieceCount = document.getElementById('custom-piece-count');
  const welcomeToggleRotation = document.getElementById('welcome-toggle-rotation');
  const rotationSpeedInput = document.getElementById('rotation-speed');
  const rotationSpeedLabel = document.getElementById('rotation-speed-label');
  const hintWheelText = document.getElementById('hint-wheel-text');
  const btnNewGame = document.getElementById('btn-new-game');
  const btnPreview = document.getElementById('btn-preview');
  const btnPreviewGrid = document.getElementById('btn-preview-grid');
  const btnCenter = document.getElementById('btn-center');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const zoomLabel = document.getElementById('zoom-label');

  const statsPanel = document.getElementById('stats-panel');
  const statPieces = document.getElementById('stat-pieces');
  const statProgress = document.getElementById('stat-progress');
  const statTimer = document.getElementById('stat-timer');

  const welcomeOverlay = document.getElementById('welcome-overlay');
  const previewBox = document.getElementById('preview-box');
  const previewBody = document.getElementById('preview-body');
  const previewStage = document.getElementById('preview-stage');
  const previewImg = document.getElementById('preview-img');
  const previewGridCanvas = document.getElementById('preview-grid-canvas');
  const btnClosePreview = document.getElementById('btn-close-preview');
  const winBanner = document.getElementById('win-banner');
  const winDetails = document.getElementById('win-details');
  const btnWinAgain = document.getElementById('btn-win-again');
  const btnWinDismiss = document.getElementById('btn-win-dismiss');
  const confirmModal = document.getElementById('confirm-modal');
  const confirmTitle = document.getElementById('confirm-title');
  const confirmMessage = document.getElementById('confirm-message');
  const btnConfirmCancel = document.getElementById('btn-confirm-cancel');
  const btnConfirmNewGame = document.getElementById('btn-confirm-new-game');
  const btnOptions = document.getElementById('btn-options');
  const optionsModal = document.getElementById('options-modal');
  const btnOptionsClose = document.getElementById('btn-options-close');
  const btnOptionsDone = document.getElementById('btn-options-done');
  const btnOptionsReset = document.getElementById('btn-options-reset');
  const optLanguage = document.getElementById('opt-language');
  const optLockLargeUpright = document.getElementById('opt-lock-large-upright');
  const optLargeLockRow = document.getElementById('opt-large-lock-row');
  const optLargeLockMin = document.getElementById('opt-large-lock-min');
  const optWheelZoom = document.getElementById('opt-wheel-zoom');
  const optWheelCooldown = document.getElementById('opt-wheel-cooldown');
  const optWheelCooldownLabel = document.getElementById('opt-wheel-cooldown-label');
  const optSnapMode = document.getElementById('opt-snap-mode');
  const optBoardTheme = document.getElementById('opt-board-theme');
  const dropOverlay = document.getElementById('drop-overlay');

  const ROTATION_STEP_DEG = 5;
  const DEFAULT_ROTATION_SPEED_DEG = 20;
  const DEFAULT_LARGE_LOCK_MIN_PIECES = 5;
  const DEFAULT_WHEEL_COOLDOWN_MS = 1000;
  const DEFAULT_SNAP_MODE = 'standard';
  const DEFAULT_BOARD_THEME = 'wood-dark';

  const SNAP_MODES = {
    strict: { angleDeg: 5, distScale: 0.7, minPx: 7 },
    standard: { angleDeg: 15, distScale: 1.0, minPx: 10 },
    easy: { angleDeg: 25, distScale: 1.35, minPx: 14 }
  };

  const BOARD_THEMES = {
    navy: { dotColor: 'rgba(255, 255, 255, 0.06)' },
    slate: { dotColor: 'rgba(255, 255, 255, 0.08)' },
    felt: { dotColor: 'rgba(255, 255, 255, 0.07)' },
    'wood-light': { dotColor: 'rgba(42, 24, 10, 0.14)' },
    'wood-dark': { dotColor: 'rgba(255, 240, 220, 0.08)' },
    light: { dotColor: 'rgba(15, 23, 42, 0.12)' }
  };

  const ROTATION_SPEED_STORAGE_KEY = 'puzzle_rotation_speed_deg_v2';
  const LARGE_LOCK_ENABLED_STORAGE_KEY = 'puzzle_large_lock_enabled';
  const LARGE_LOCK_MIN_STORAGE_KEY = 'puzzle_large_lock_min_pieces';
  const WHEEL_ZOOM_STORAGE_KEY = 'puzzle_wheel_zoom_enabled';
  const WHEEL_COOLDOWN_STORAGE_KEY = 'puzzle_wheel_cooldown_ms';
  const SNAP_MODE_STORAGE_KEY = 'puzzle_snap_mode';
  const BOARD_THEME_STORAGE_KEY = 'puzzle_board_theme_v2';
  const LANGUAGE_STORAGE_KEY = 'puzzle_language';

  function tr(key, vars) {
    const lang = state ? state.language : 'pl';
    if (PuzzleI18n && typeof PuzzleI18n.t === 'function') {
      return PuzzleI18n.t(lang, key, vars);
    }
    return key;
  }

  // Game State
  const state = {
    sourceImage: null,       // HTMLImageElement or HTMLCanvasElement
    imageDataUrl: null,      // Data URL for persistence across sessions
    sourceCanvas: null,      // Pre-scaled crisp offscreen canvas matching boardW x boardH * scale
    imageScale: 1,
    puzzle: null,            // Output from PuzzleGeometry.generatePuzzle
    serializedPuzzle: null,  // Cached JSON-safe puzzle geometry for fast saving
    rotationEnabled: true,
    language: (PuzzleI18n && typeof PuzzleI18n.detectSystemLanguage === 'function')
      ? PuzzleI18n.detectSystemLanguage()
      : 'en',
    rotationSpeedDeg: DEFAULT_ROTATION_SPEED_DEG,
    lockLargeUpright: true,
    largeLockMinPieces: DEFAULT_LARGE_LOCK_MIN_PIECES,
    wheelZoomEnabled: true,
    wheelCooldownMs: DEFAULT_WHEEL_COOLDOWN_MS,
    snapMode: DEFAULT_SNAP_MODE,
    boardTheme: DEFAULT_BOARD_THEME,
    groups: [],              // Array of { id, x, y, angleDeg, zIndex, pieces, localBounds }
    maxZ: 1,
    nextGroupId: 1,
    camera: { x: 0, y: 0, zoom: 1 },
    dragGroup: null,
    dragOffset: { x: 0, y: 0 },
    dragStartScreen: { x: 0, y: 0 },
    dragMovedPx: 0,
    isPanning: false,
    panButton: -1,
    panLast: { x: 0, y: 0 },
    isMiddleParting: false,
    middleBrushWorld: null,  // { x, y } world cursor position while MMB is held during gameplay
    middleBrushLastTime: 0,
    lastPieceRotateWheelAt: -Infinity,
    lastSnapMergeAt: -Infinity,
    snapFlashes: [],         // [{ group, sides, startTime, duration }]
    scatterAnims: [],        // [{ group, startTime, duration, prevX, prevY, prevAngleDeg, finalX, finalY, finalAngleDeg, tiltAxisX, tiltAxisY, popHeight }]
    winCelebration: null,    // { startTime, duration, maxExpand, startCam, targetCam, camSettled }
    solvedHoverWorld: null,  // { x, y } world cursor position for cursor parting (MMB in-game / hover post-win)
    solvedHoverStates: null, // Array of { amount, ox, oy, rotRad } per piece.id
    partingGroupIds: new Set(),
    solvedHoverAnimating: false,
    solvedHoverLastTime: 0,
    startTime: 0,
    elapsedSeconds: 0,
    timerInterval: null,
    solved: false,
    previewWidth: 240,
    previewHeight: 195,
    previewCustomSized: false,
    previewGridEnabled: false,
    pendingSetup: null,
    needsRender: true
  };

  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = boardContainer.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    if (!previewBox.hidden) {
      applyPreviewSize(state.previewWidth, state.previewHeight);
    }
    state.needsRender = true;
  }

  function openFilePicker() {
    fileInput.value = '';
    fileInput.click();
  }

  function freezeGifToFirstFrame(img, dataUrl, callback) {
    if (typeof dataUrl !== 'string' || !/^data:image\/gif\b/i.test(dataUrl)) {
      callback(img, dataUrl);
      return;
    }
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) {
      callback(img, dataUrl);
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const staticUrl = canvas.toDataURL('image/png');
    const staticImg = new Image();
    staticImg.onload = () => callback(staticImg, staticUrl);
    staticImg.onerror = () => callback(img, staticUrl);
    staticImg.src = staticUrl;
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        freezeGifToFirstFrame(img, reader.result, (resolvedImg, resolvedUrl) => {
          startNewPuzzleWithImage(resolvedImg, resolvedUrl);
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /**
   * Generate a vibrant procedural sample illustration so users can test immediately.
   */
  function generateSampleImage() {
    const off = document.createElement('canvas');
    off.width = 960;
    off.height = 640;
    const g = off.getContext('2d');

    // Sky gradient
    const sky = g.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, '#1e3c72');
    sky.addColorStop(0.55, '#e87a5d');
    sky.addColorStop(1, '#f9c76b');
    g.fillStyle = sky;
    g.fillRect(0, 0, 960, 640);

    // Sun
    const sunGrad = g.createRadialGradient(710, 210, 12, 710, 210, 130);
    sunGrad.addColorStop(0, '#fff7cc');
    sunGrad.addColorStop(0.35, '#ffd166');
    sunGrad.addColorStop(1, 'rgba(255, 160, 80, 0)');
    g.fillStyle = sunGrad;
    g.beginPath();
    g.arc(710, 210, 130, 0, Math.PI * 2);
    g.fill();

    // Distant mountains
    const drawMountain = (points, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, 640);
      points.forEach((pt) => g.lineTo(pt[0], pt[1]));
      g.lineTo(960, 640);
      g.closePath();
      g.fill();
    };

    drawMountain([[0, 390], [160, 260], [320, 360], [510, 210], [690, 340], [840, 250], [960, 330]], '#483b6b');
    drawMountain([[0, 450], [120, 360], [280, 420], [450, 310], [620, 430], [790, 330], [960, 410]], '#2f2951');

    // Lake
    const lake = g.createLinearGradient(0, 440, 0, 640);
    lake.addColorStop(0, '#2a4d69');
    lake.addColorStop(1, '#13263a');
    g.fillStyle = lake;
    g.fillRect(0, 440, 960, 200);

    // Sun reflection in lake
    for (let i = 0; i < 16; i++) {
      const y = 450 + i * 11;
      const w = 95 - i * 3.8;
      g.fillStyle = `rgba(255, 224, 130, ${0.42 - i * 0.02})`;
      g.beginPath();
      g.ellipse(710 + Math.sin(i * 1.4) * 8, y, Math.max(10, w), 3.5, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Sailboat
    g.fillStyle = '#f8f9fa';
    g.beginPath();
    g.moveTo(290, 480);
    g.lineTo(290, 345);
    g.lineTo(365, 470);
    g.closePath();
    g.fill();

    g.fillStyle = '#ffd166';
    g.beginPath();
    g.moveTo(282, 480);
    g.lineTo(282, 370);
    g.lineTo(235, 472);
    g.closePath();
    g.fill();

    g.fillStyle = '#d94e4e';
    g.beginPath();
    g.moveTo(220, 484);
    g.lineTo(375, 484);
    g.lineTo(352, 512);
    g.lineTo(242, 512);
    g.closePath();
    g.fill();

    // Hot air balloons
    const drawBalloon = (bx, by, r, c1, c2) => {
      g.fillStyle = c1;
      g.beginPath();
      g.arc(bx, by, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = c2;
      g.beginPath();
      g.ellipse(bx, by, r * 0.48, r, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.6)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(bx - r * 0.35, by + r * 0.85);
      g.lineTo(bx - 6, by + r * 1.35);
      g.moveTo(bx + r * 0.35, by + r * 0.85);
      g.lineTo(bx + 6, by + r * 1.35);
      g.stroke();
      g.fillStyle = '#6d4c41';
      g.fillRect(bx - 8, by + r * 1.35, 16, 10);
    };

    drawBalloon(210, 160, 34, '#ef476f', '#ffd166');
    drawBalloon(360, 120, 24, '#06d6a0', '#118ab2');
    drawBalloon(520, 185, 18, '#ffd166', '#ef476f');

    const img = new Image();
    const url = off.toDataURL('image/png');
    img.onload = () => startNewPuzzleWithImage(img, url);
    img.src = url;
  }

  function createSourceCanvas(img, boardW, boardH) {
    const targetSrcScale = Math.min(2.2, Math.max(1, Math.min(2400 / boardW, 2400 / boardH)));
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = Math.round(boardW * targetSrcScale);
    srcCanvas.height = Math.round(boardH * targetSrcScale);
    const sCtx = srcCanvas.getContext('2d');
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(img, 0, 0, srcCanvas.width, srcCanvas.height);
    return { srcCanvas, targetSrcScale };
  }

  function computeBoardSizeForTarget(rawW, rawH, targetPieces) {
    const maxLogical = Math.min(1800, Math.max(720, Math.round(Math.sqrt(targetPieces) * 44)));
    const minLogical = 420;
    let boardW, boardH;
    if (rawW >= rawH) {
      boardW = Math.max(minLogical, maxLogical);
      boardH = Math.round(boardW * (rawH / rawW));
    } else {
      boardH = Math.max(minLogical, maxLogical);
      boardW = Math.round(boardH * (rawW / rawH));
    }
    return { boardW, boardH };
  }

  function regeneratePendingGrid() {
    const pending = state.pendingSetup;
    if (!pending) return;

    const img = pending.img;
    const rawW = img.naturalWidth || img.width;
    const rawH = img.naturalHeight || img.height;
    const targetPieces = getTargetPieceCount();
    const { boardW, boardH } = computeBoardSizeForTarget(rawW, rawH, targetPieces);

    const { srcCanvas, targetSrcScale } = createSourceCanvas(img, boardW, boardH);
    const puzzle = PuzzleGeometry.generatePuzzle(boardW, boardH, targetPieces);

    pending.srcCanvas = srcCanvas;
    pending.imageScale = targetSrcScale;
    pending.puzzle = puzzle;

    setupGridInfo.textContent = tr('gridPreviewFmt', {
      cols: puzzle.cols,
      rows: puzzle.rows,
      count: puzzle.pieces.length
    });
    setupGridInfo.hidden = false;
    drawPreviewGrid();
  }

  function enterSetupPreview(img, previewUrl) {
    state.pendingSetup = {
      img,
      imageDataUrl: previewUrl,
      puzzle: null,
      srcCanvas: null,
      imageScale: 1
    };

    winBanner.hidden = true;
    welcomeOverlay.hidden = false;
    welcomeOverlay.classList.add('setup-with-preview');
    btnStartGame.hidden = false;
    btnWelcomeChoose.textContent = tr('changeImageBtn');
    btnWelcomeChoose.classList.remove('btn-primary');
    btnWelcomeChoose.classList.add('btn-secondary');
    btnCancelSetup.hidden = !state.puzzle;

    previewImg.src = previewUrl;
    previewBox.hidden = false;
    if (state.previewCustomSized) {
      applyPreviewSize(state.previewWidth, state.previewHeight);
    } else {
      const initial = computeInitialPreviewSize(img, 320);
      applyPreviewSize(initial.width, initial.height);
    }
    regeneratePendingGrid();
  }

  function startNewPuzzleWithImage(img, previewUrl) {
    enterSetupPreview(img, previewUrl);
  }

  function commitPendingSetup() {
    const pending = state.pendingSetup;
    if (!pending || !pending.puzzle || !pending.srcCanvas) return;

    state.sourceImage = pending.img;
    state.imageDataUrl = pending.imageDataUrl;
    state.sourceCanvas = pending.srcCanvas;
    state.imageScale = pending.imageScale;

    const puzzle = pending.puzzle;
    state.pendingSetup = null;

    welcomeOverlay.hidden = true;
    welcomeOverlay.classList.remove('setup-with-preview');
    btnStartGame.hidden = true;
    btnCancelSetup.hidden = true;
    setupGridInfo.hidden = true;
    btnWelcomeChoose.textContent = tr('chooseImageBtn');
    btnWelcomeChoose.classList.remove('btn-secondary');
    btnWelcomeChoose.classList.add('btn-primary');

    winBanner.hidden = true;
    statsPanel.hidden = false;
    btnNewGame.disabled = false;
    btnPreview.disabled = false;
    btnPreviewGrid.disabled = false;
    btnCenter.disabled = false;
    btnZoomIn.disabled = false;
    btnZoomOut.disabled = false;

    previewImg.src = state.imageDataUrl;
    previewBox.hidden = false;
    btnPreview.classList.add('active');
    if (state.previewCustomSized) {
      applyPreviewSize(state.previewWidth, state.previewHeight);
    } else {
      const initial = computeInitialPreviewSize(state.sourceImage, 240);
      applyPreviewSize(initial.width, initial.height);
    }

    state.puzzle = puzzle;
    state.serializedPuzzle = PuzzleGeometry.serializePuzzle(puzzle);
    state.rotationEnabled = welcomeToggleRotation.checked;
    state.groups = [];
    state.maxZ = 1;
    state.nextGroupId = 1;
    state.dragGroup = null;
    state.snapFlashes = [];
    state.scatterAnims = [];
    state.winCelebration = null;
    resetSolvedHover();
    state.solved = false;

    scatterPieces(puzzle);
    centerView();
    resetTimer(0);
    updateStats();
    drawPreviewGrid();
    state.needsRender = true;
    saveGameNow();
  }

  function cancelPendingSetup() {
    if (!state.pendingSetup) return;
    state.pendingSetup = null;
    welcomeOverlay.hidden = true;
    welcomeOverlay.classList.remove('setup-with-preview');
    btnStartGame.hidden = true;
    btnCancelSetup.hidden = true;
    setupGridInfo.hidden = true;
    btnWelcomeChoose.textContent = tr('chooseImageBtn');
    btnWelcomeChoose.classList.remove('btn-secondary');
    btnWelcomeChoose.classList.add('btn-primary');

    if (state.sourceImage && state.imageDataUrl) {
      previewImg.src = state.imageDataUrl;
      const shouldShowPreview = btnPreview.classList.contains('active');
      previewBox.hidden = !shouldShowPreview;
      applyPreviewSize(state.previewWidth, state.previewHeight);
      drawPreviewGrid();
    } else {
      previewBox.hidden = true;
      drawPreviewGrid();
    }
  }

  function getTargetPieceCount() {
    if (selectPieceCount.value === 'custom') {
      const val = parseInt(customPieceCount.value, 10);
      const clamped = Number.isFinite(val) ? Math.max(4, Math.min(1500, val)) : 80;
      customPieceCount.value = String(clamped);
      return clamped;
    }
    return parseInt(selectPieceCount.value, 10) || 80;
  }

  function buildAndScatterPuzzle() {
    const img = state.sourceImage;
    if (!img) return;

    const rawW = img.naturalWidth || img.width;
    const rawH = img.naturalHeight || img.height;
    const targetPieces = getTargetPieceCount();
    const { boardW, boardH } = computeBoardSizeForTarget(rawW, rawH, targetPieces);

    const { srcCanvas, targetSrcScale } = createSourceCanvas(img, boardW, boardH);
    state.sourceCanvas = srcCanvas;
    state.imageScale = targetSrcScale;

    const puzzle = PuzzleGeometry.generatePuzzle(boardW, boardH, targetPieces);
    state.puzzle = puzzle;
    state.serializedPuzzle = PuzzleGeometry.serializePuzzle(puzzle);
    state.rotationEnabled = welcomeToggleRotation.checked;
    state.groups = [];
    state.maxZ = 1;
    state.nextGroupId = 1;
    state.dragGroup = null;
    state.snapFlashes = [];
    state.scatterAnims = [];
    state.winCelebration = null;
    resetSolvedHover();
    state.solved = false;
    winBanner.hidden = true;

    scatterPieces(puzzle);
    centerView();
    resetTimer(0);
    updateStats();
    drawPreviewGrid();
    state.needsRender = true;
    saveGameNow();
  }

  /**
   * Chaotically scatter pieces across the playfield without grid alignment,
   * allowing organic overlaps and random piles just like a real puzzle dump.
   */
  function scatterPieces(puzzle) {
    const pieces = puzzle.pieces.slice();
    // Fisher-Yates shuffle for random z-order stacking
    for (let i = pieces.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pieces[i];
      pieces[i] = pieces[j];
      pieces[j] = tmp;
    }

    const spreadW = Math.max(puzzle.boardW * 1.45, puzzle.cellW * 4.2);
    const spreadH = Math.max(puzzle.boardH * 1.45, puzzle.cellH * 4.2);

    // Create a few random clump centers for natural messy piles
    const clumpCount = Math.min(7, Math.max(2, Math.round(Math.sqrt(pieces.length) * 0.45)));
    const clumps = [];
    for (let c = 0; c < clumpCount; c++) {
      clumps.push({
        x: (Math.random() - 0.5) * spreadW * 0.78,
        y: (Math.random() - 0.5) * spreadH * 0.78
      });
    }

    pieces.forEach((piece) => {
      let targetCenterX;
      let targetCenterY;

      if (Math.random() < 0.35) {
        // Cluster around a random pile center for realistic overlapping stacks
        const clump = clumps[Math.floor(Math.random() * clumps.length)];
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.sqrt(Math.random()) * Math.min(spreadW, spreadH) * 0.24;
        targetCenterX = clump.x + Math.cos(angle) * radius;
        targetCenterY = clump.y + Math.sin(angle) * radius;
      } else {
        // Free chaotic scatter across the board
        targetCenterX = (Math.random() - 0.5) * spreadW;
        targetCenterY = (Math.random() - 0.5) * spreadH;
      }

      const angleDeg = state.rotationEnabled
        ? Math.floor(Math.random() * (360 / ROTATION_STEP_DEG)) * ROTATION_STEP_DEG
        : 0;
      const rotatedCenter = rotateLocal(piece.centerX, piece.centerY, angleDeg);

      const group = {
        id: state.nextGroupId++,
        x: targetCenterX - rotatedCenter.x,
        y: targetCenterY - rotatedCenter.y,
        angleDeg,
        zIndex: state.maxZ++,
        pieces: [piece],
        localBounds: {
          minX: piece.bbox.x,
          minY: piece.bbox.y,
          maxX: piece.bbox.x + piece.bbox.w,
          maxY: piece.bbox.y + piece.bbox.h
        }
      };
      piece.group = group;
      state.groups.push(group);
    });
  }

  function normalizeAngleDeg(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function angularDistanceDeg(a, b) {
    const diff = Math.abs(normalizeAngleDeg(a - b));
    return diff > 180 ? 360 - diff : diff;
  }

  function isLargeUprightGroup(group) {
    if (!state.lockLargeUpright) return false;
    return Boolean(
      group &&
      group.pieces.length >= state.largeLockMinPieces &&
      angularDistanceDeg(group.angleDeg, 0) < 0.01
    );
  }

  function rotateLocal(lx, ly, angleDeg) {
    const rad = angleDeg * (Math.PI / 180);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return {
      x: c * lx - s * ly,
      y: s * lx + c * ly
    };
  }

  function localToWorld(group, lx, ly) {
    const r = rotateLocal(lx, ly, group.angleDeg);
    return {
      x: group.x + r.x,
      y: group.y + r.y
    };
  }

  function worldToGroupLocal(group, wx, wy) {
    const dx = wx - group.x;
    const dy = wy - group.y;
    const rad = group.angleDeg * (Math.PI / 180);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return {
      x: c * dx + s * dy,
      y: -s * dx + c * dy
    };
  }

  function getRotatedBounds(lb, angleDeg) {
    const rad = angleDeg * (Math.PI / 180);
    const c = Math.cos(rad);
    const s = Math.sin(rad);

    const x1 = c * lb.minX - s * lb.minY;
    const y1 = s * lb.minX + c * lb.minY;
    const x2 = c * lb.maxX - s * lb.minY;
    const y2 = s * lb.maxX + c * lb.minY;
    const x3 = c * lb.maxX - s * lb.maxY;
    const y3 = s * lb.maxX + c * lb.maxY;
    const x4 = c * lb.minX - s * lb.maxY;
    const y4 = s * lb.minX + c * lb.maxY;

    return {
      minX: Math.min(x1, x2, x3, x4),
      minY: Math.min(y1, y2, y3, y4),
      maxX: Math.max(x1, x2, x3, x4),
      maxY: Math.max(y1, y2, y3, y4)
    };
  }

  function getGroupWorldBounds(group) {
    const rb = getRotatedBounds(group.localBounds, group.angleDeg);
    return {
      minX: group.x + rb.minX,
      minY: group.y + rb.minY,
      maxX: group.x + rb.maxX,
      maxY: group.y + rb.maxY
    };
  }

  function computeNextAngleWithCardinalStop(oldAngleDeg, deltaDeg) {
    const old = normalizeAngleDeg(oldAngleDeg);
    if (deltaDeg > 0) {
      const k = Math.floor(old / 90) + 1;
      const distToCardinal = k * 90 - old;
      if (distToCardinal > 0.001 && distToCardinal < deltaDeg) {
        return normalizeAngleDeg(k * 90);
      }
    } else if (deltaDeg < 0) {
      const absDelta = -deltaDeg;
      const prevCardinal = Math.floor((old - 0.001) / 90) * 90;
      const distToCardinal = old - prevCardinal;
      if (distToCardinal > 0.001 && distToCardinal < absDelta) {
        return normalizeAngleDeg(prevCardinal);
      }
    }
    return normalizeAngleDeg(old + deltaDeg);
  }

  function rotateGroupAroundWorldPoint(group, pivotWx, pivotWy, deltaDeg, snapCardinal = true) {
    const localPivot = worldToGroupLocal(group, pivotWx, pivotWy);
    const nextAngle = snapCardinal
      ? computeNextAngleWithCardinalStop(group.angleDeg, deltaDeg)
      : normalizeAngleDeg(group.angleDeg + deltaDeg);
    const rotated = rotateLocal(localPivot.x, localPivot.y, nextAngle);
    group.angleDeg = nextAngle;
    group.x = pivotWx - rotated.x;
    group.y = pivotWy - rotated.y;
    if (state.dragGroup === group) {
      state.dragOffset.x = pivotWx - group.x;
      state.dragOffset.y = pivotWy - group.y;
    }
    state.needsRender = true;
  }

  function centerView() {
    if (!state.groups.length) return;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < state.groups.length; i++) {
      const gb = getGroupWorldBounds(state.groups[i]);
      minX = Math.min(minX, gb.minX);
      minY = Math.min(minY, gb.minY);
      maxX = Math.max(maxX, gb.maxX);
      maxY = Math.max(maxY, gb.maxY);
    }

    const viewW = boardContainer.clientWidth;
    const viewH = boardContainer.clientHeight;
    const worldW = Math.max(1, maxX - minX);
    const worldH = Math.max(1, maxY - minY);
    const padding = 56;

    const zoom = Math.min(
      1.25,
      Math.max(0.06, Math.min((viewW - padding * 2) / worldW, (viewH - padding * 2) / worldH))
    );

    const worldCenterX = (minX + maxX) / 2;
    const worldCenterY = (minY + maxY) / 2;

    state.camera.zoom = zoom;
    state.camera.x = viewW / 2 - worldCenterX * zoom;
    state.camera.y = viewH / 2 - worldCenterY * zoom;

    updateZoomLabel();
    state.needsRender = true;
  }

  function computeSolvedCamera() {
    if (!state.groups.length) return null;
    const gb = getGroupWorldBounds(state.groups[0]);
    const viewW = boardContainer.clientWidth;
    const viewH = boardContainer.clientHeight;
    const worldW = Math.max(1, gb.maxX - gb.minX);
    const worldH = Math.max(1, gb.maxY - gb.minY);
    const padding = Math.max(88, Math.round(Math.min(viewW, viewH) * 0.145));

    const zoom = Math.min(
      1.25,
      Math.max(0.06, Math.min((viewW - padding * 2) / worldW, (viewH - padding * 2) / worldH))
    );
    const worldCenterX = (gb.minX + gb.maxX) / 2;
    const worldCenterY = (gb.minY + gb.maxY) / 2;
    return {
      zoom,
      x: viewW / 2 - worldCenterX * zoom,
      y: viewH / 2 - worldCenterY * zoom
    };
  }

  function setZoomAt(newZoom, screenX, screenY) {
    const clamped = Math.min(6.0, Math.max(0.06, newZoom));
    const worldX = (screenX - state.camera.x) / state.camera.zoom;
    const worldY = (screenY - state.camera.y) / state.camera.zoom;

    state.camera.zoom = clamped;
    state.camera.x = screenX - worldX * clamped;
    state.camera.y = screenY - worldY * clamped;
    updateZoomLabel();
    state.needsRender = true;
    scheduleSave(300);
  }

  function updateZoomLabel() {
    zoomLabel.textContent = `${Math.round(state.camera.zoom * 100)}%`;
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - state.camera.x) / state.camera.zoom,
      y: (sy - state.camera.y) / state.camera.zoom
    };
  }

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function isWorldPointInGroup(g, wx, wy) {
    const local = worldToGroupLocal(g, wx, wy);
    const lx = local.x;
    const ly = local.y;
    if (
      lx < g.localBounds.minX ||
      lx > g.localBounds.maxX ||
      ly < g.localBounds.minY ||
      ly > g.localBounds.maxY
    ) {
      return false;
    }
    for (let j = 0; j < g.pieces.length; j++) {
      const p = g.pieces[j];
      if (
        lx >= p.bbox.x &&
        lx <= p.bbox.x + p.bbox.w &&
        ly >= p.bbox.y &&
        ly <= p.bbox.y + p.bbox.h &&
        ctx.isPointInPath(p.path, lx, ly)
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Pixel-accurate hit-test of pieces across all groups from top to bottom.
   * Uses identity transform on ctx so Path2D matches local board coordinates directly.
   */
  function findTopGroupAtWorld(wx, wy) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    let found = null;

    // state.groups is kept sorted ascending by z-order (last element is on top)
    for (let i = state.groups.length - 1; i >= 0; i--) {
      if (isWorldPointInGroup(state.groups[i], wx, wy)) {
        found = state.groups[i];
        break;
      }
    }

    ctx.restore();
    return found;
  }

  function bringGroupToFront(group) {
    group.zIndex = ++state.maxZ;
    const idx = state.groups.indexOf(group);
    if (idx !== -1 && idx !== state.groups.length - 1) {
      state.groups.splice(idx, 1);
      state.groups.push(group);
    }
  }

  /**
   * Check if dragGroup was released close enough to any matching neighbor group,
   * and permanently merge them (including multi-way bridge merges).
   */
  function trySnapAndMerge(dragGroup) {
    if (!state.puzzle) return false;
    const piecesById = state.puzzle.pieces;
    const snapCfg = SNAP_MODES[state.snapMode] || SNAP_MODES[DEFAULT_SNAP_MODE];
    const baseDist = Math.min(28, state.puzzle.avgCellSize * 0.30) * snapCfg.distScale;
    const snapThreshold = Math.max(snapCfg.minPx, baseDist);
    const snapAngleTol = snapCfg.angleDeg;

    // Find best unmerged matching neighbor group (prefer largest group within snap threshold)
    let bestTarget = null;
    let bestTargetSize = -1;
    let bestDist = Infinity;

    for (let i = 0; i < dragGroup.pieces.length; i++) {
      const piece = dragGroup.pieces[i];
      for (let s = 0; s < piece.sides.length; s++) {
        const nid = piece.sides[s].neighborId;
        if (nid < 0) continue;
        const neighbor = piecesById[nid];
        const neighborGroup = neighbor.group;
        if (!neighborGroup || neighborGroup === dragGroup) continue;
        if (angularDistanceDeg(neighborGroup.angleDeg, dragGroup.angleDeg) > snapAngleTol) continue;

        const posActual = localToWorld(dragGroup, piece.centerX, piece.centerY);
        const posExpected = localToWorld(neighborGroup, piece.centerX, piece.centerY);
        const dist = Math.hypot(posExpected.x - posActual.x, posExpected.y - posActual.y);
        if (dist <= snapThreshold) {
          const nSize = neighborGroup.pieces.length;
          if (nSize > bestTargetSize || (nSize === bestTargetSize && dist < bestDist)) {
            bestTargetSize = nSize;
            bestDist = dist;
            bestTarget = neighborGroup;
          }
        }
      }
    }

    if (!bestTarget) return false;

    // Keep the larger group anchored (rotate/align the smaller group to match the larger one)
    let anchorGroup = dragGroup.pieces.length > bestTarget.pieces.length ? dragGroup : bestTarget;
    const movingGroup = anchorGroup === dragGroup ? bestTarget : dragGroup;

    movingGroup.angleDeg = anchorGroup.angleDeg;
    movingGroup.x = anchorGroup.x;
    movingGroup.y = anchorGroup.y;

    // Collect newly connected internal edges for snap flash feedback
    const flashSides = [];

    const absorbGroup = (target, source) => {
      for (let i = 0; i < source.pieces.length; i++) {
        const p = source.pieces[i];
        for (let s = 0; s < p.sides.length; s++) {
          const nid = p.sides[s].neighborId;
          if (nid >= 0 && piecesById[nid].group === target) {
            flashSides.push(p.sides[s]);
          }
        }
      }
      for (let i = 0; i < source.pieces.length; i++) {
        const p = source.pieces[i];
        p.group = target;
        target.pieces.push(p);
      }
      target.localBounds.minX = Math.min(target.localBounds.minX, source.localBounds.minX);
      target.localBounds.minY = Math.min(target.localBounds.minY, source.localBounds.minY);
      target.localBounds.maxX = Math.max(target.localBounds.maxX, source.localBounds.maxX);
      target.localBounds.maxY = Math.max(target.localBounds.maxY, source.localBounds.maxY);
      const idx = state.groups.indexOf(source);
      if (idx !== -1) state.groups.splice(idx, 1);
    };

    absorbGroup(anchorGroup, movingGroup);

    // Chain-merge any other neighbor groups that also align within tolerance after snapping
    let expanded = true;
    while (expanded) {
      expanded = false;
      for (let i = 0; i < anchorGroup.pieces.length; i++) {
        const piece = anchorGroup.pieces[i];
        for (let s = 0; s < piece.sides.length; s++) {
          const nid = piece.sides[s].neighborId;
          if (nid < 0) continue;
          const otherGroup = piecesById[nid].group;
          if (!otherGroup || otherGroup === anchorGroup) continue;
          if (angularDistanceDeg(otherGroup.angleDeg, anchorGroup.angleDeg) > snapAngleTol) continue;

          const posActual = localToWorld(otherGroup, piece.centerX, piece.centerY);
          const posExpected = localToWorld(anchorGroup, piece.centerX, piece.centerY);
          const dist = Math.hypot(posExpected.x - posActual.x, posExpected.y - posActual.y);
          if (dist <= snapThreshold) {
            if (otherGroup.pieces.length > anchorGroup.pieces.length) {
              anchorGroup.angleDeg = otherGroup.angleDeg;
              anchorGroup.x = otherGroup.x;
              anchorGroup.y = otherGroup.y;
              absorbGroup(otherGroup, anchorGroup);
              anchorGroup = otherGroup;
            } else {
              absorbGroup(anchorGroup, otherGroup);
            }
            expanded = true;
            break;
          }
        }
        if (expanded) break;
      }
    }

    bringGroupToFront(anchorGroup);

    if (flashSides.length) {
      state.snapFlashes.push({
        group: anchorGroup,
        sides: flashSides,
        startTime: performance.now(),
        duration: 420
      });
    }

    updateStats();
    checkVictory();
    state.needsRender = true;
    return true;
  }

  function updateStats() {
    if (!state.puzzle) return;
    const totalPieces = state.puzzle.pieces.length;
    const groupCount = state.groups.length;
    const connectionsMade = totalPieces - groupCount;
    const totalConnectionsNeeded = totalPieces - 1;
    const pct = totalConnectionsNeeded > 0
      ? Math.round((connectionsMade / totalConnectionsNeeded) * 100)
      : 100;

    statPieces.textContent = tr('statsGroupsFmt', { groups: groupCount, total: totalPieces });
    statProgress.textContent = `${pct}%`;
  }

  function straightenGroupToUpright(group) {
    if (!group || group.angleDeg === 0) return;
    const lb = group.localBounds;
    const localCenterX = (lb.minX + lb.maxX) / 2;
    const localCenterY = (lb.minY + lb.maxY) / 2;
    const worldCenter = localToWorld(group, localCenterX, localCenterY);
    rotateGroupAroundWorldPoint(
      group,
      worldCenter.x,
      worldCenter.y,
      -group.angleDeg,
      false
    );
  }

  function resetSolvedHover() {
    state.isMiddleParting = false;
    state.middleBrushWorld = null;
    state.middleBrushLastTime = 0;
    state.solvedHoverWorld = null;
    state.solvedHoverStates = null;
    state.partingGroupIds.clear();
    state.solvedHoverAnimating = false;
    state.solvedHoverLastTime = 0;
  }

  function startWinCelebration(smoothCameraGlide = false) {
    if (!state.puzzle || !state.solved || state.groups.length !== 1) return;
    resetSolvedHover();
    const targetCam = smoothCameraGlide ? computeSolvedCamera() : null;
    const startCam = {
      x: state.camera.x,
      y: state.camera.y,
      zoom: state.camera.zoom
    };
    const pieces = state.puzzle.pieces;
    const avgCell = state.puzzle.avgCellSize || 80;
    const pieceSeeds = new Array(pieces.length);
    for (let i = 0; i < pieces.length; i++) {
      const sign = Math.random() < 0.5 ? -1 : 1;
      const rotDeg = sign * (4 + Math.random() * 11);
      pieceSeeds[i] = {
        spreadScale: 0.78 + Math.random() * 0.50,
        jitterX: (Math.random() - 0.5) * avgCell * 0.28,
        jitterY: (Math.random() - 0.5) * avgCell * 0.28,
        rotRad: rotDeg * (Math.PI / 180),
        startDelay: Math.random() * 0.08,
        endAt: 0.84 + Math.random() * 0.06
      };
    }
    state.winCelebration = {
      startTime: performance.now(),
      duration: 2500,
      maxExpand: 0.30,
      pieceSeeds,
      startCam,
      targetCam: targetCam || startCam,
      camSettled: !smoothCameraGlide
    };
    state.needsRender = true;
  }

  function checkVictory() {
    if (!state.puzzle || state.solved) return;
    if (state.groups.length === 1) {
      state.solved = true;
      state.scatterAnims = [];
      stopTimer();
      straightenGroupToUpright(state.groups[0]);

      previewBox.hidden = true;
      btnPreview.classList.remove('active');
      winBanner.hidden = true;

      startWinCelebration(true);
    }
  }

  function formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function resetTimer(initialSeconds = 0) {
    stopTimer();
    state.elapsedSeconds = initialSeconds;
    state.startTime = Date.now() - initialSeconds * 1000;
    statTimer.textContent = formatTime(state.elapsedSeconds);
    if (state.solved) return;
    state.timerInterval = setInterval(() => {
      if (state.solved) return;
      state.elapsedSeconds = Math.floor((Date.now() - state.startTime) / 1000);
      statTimer.textContent = formatTime(state.elapsedSeconds);
    }, 500);
  }

  let saveTimeoutId = null;

  function saveGameNow() {
    if (!PuzzleStorage || !state.puzzle || !state.imageDataUrl || !state.serializedPuzzle) return;
    if (saveTimeoutId) {
      clearTimeout(saveTimeoutId);
      saveTimeoutId = null;
    }

    const elapsedSeconds = state.solved
      ? state.elapsedSeconds
      : Math.floor((Date.now() - state.startTime) / 1000);

    const payload = {
      version: 1,
      imageDataUrl: state.imageDataUrl,
      puzzle: state.serializedPuzzle,
      rotationEnabled: state.rotationEnabled,
      groups: state.groups.map((g) => ({
        id: g.id,
        x: g.x,
        y: g.y,
        angleDeg: g.angleDeg || 0,
        zIndex: g.zIndex,
        pieceIds: g.pieces.map((p) => p.id),
        localBounds: g.localBounds
      })),
      maxZ: state.maxZ,
      nextGroupId: state.nextGroupId,
      camera: {
        x: state.camera.x,
        y: state.camera.y,
        zoom: state.camera.zoom
      },
      elapsedSeconds,
      solved: state.solved,
      settings: {
        pieceCountSelect: selectPieceCount.value,
        customPieceCount: customPieceCount.value,
        previewOpen: !previewBox.hidden,
        previewWidth: state.previewWidth,
        previewHeight: state.previewHeight,
        previewCustomSized: state.previewCustomSized,
        previewGridOpen: state.previewGridEnabled,
        rotationSpeedDegV2: state.rotationSpeedDeg
      }
    };

    PuzzleStorage.save(payload);
  }

  function scheduleSave(delayMs = 250) {
    if (!PuzzleStorage || !state.puzzle) return;
    if (saveTimeoutId) clearTimeout(saveTimeoutId);
    saveTimeoutId = setTimeout(saveGameNow, delayMs);
  }

  async function restoreSavedGame() {
    if (!PuzzleStorage) {
      welcomeOverlay.hidden = false;
      return;
    }
    const saved = await PuzzleStorage.load();
    if (!saved || !saved.imageDataUrl || !saved.puzzle || !Array.isArray(saved.groups)) {
      welcomeOverlay.hidden = false;
      return;
    }

    const img = new Image();
    img.onload = () => {
      freezeGifToFirstFrame(img, saved.imageDataUrl, (resolvedImg, resolvedUrl) => {
        try {
          if (saved.settings) {
            if (saved.settings.pieceCountSelect) {
              selectPieceCount.value = saved.settings.pieceCountSelect;
            }
            if (saved.settings.customPieceCount) {
              customPieceCount.value = saved.settings.customPieceCount;
            }
            customPieceCount.hidden = selectPieceCount.value !== 'custom';
            const previewOpen = saved.settings.previewOpen !== undefined ? Boolean(saved.settings.previewOpen) : true;
            previewBox.hidden = !previewOpen;
            btnPreview.classList.toggle('active', previewOpen);
            state.previewCustomSized = Boolean(saved.settings.previewCustomSized);
            const initSize = computeInitialPreviewSize(resolvedImg, 240);
            applyPreviewSize(
              saved.settings.previewWidth || initSize.width,
              saved.settings.previewHeight || initSize.height
            );
            state.previewGridEnabled = Boolean(saved.settings.previewGridOpen);
            btnPreviewGrid.classList.toggle('active', state.previewGridEnabled);
            previewGridCanvas.hidden = !state.previewGridEnabled;
            if (saved.settings.rotationSpeedDegV2 !== undefined) {
              try {
                if (localStorage.getItem(ROTATION_SPEED_STORAGE_KEY) === null) {
                  applyRotationSpeed(saved.settings.rotationSpeedDegV2, false);
                }
              } catch (_) {
                applyRotationSpeed(saved.settings.rotationSpeedDegV2, false);
              }
            }
          } else {
            previewBox.hidden = false;
            btnPreview.classList.add('active');
            const initSize = computeInitialPreviewSize(resolvedImg, 240);
            applyPreviewSize(initSize.width, initSize.height);
          }

          syncRotationSetting(Boolean(saved.rotationEnabled));

          const puzzle = PuzzleGeometry.rehydratePuzzle(saved.puzzle);
          const { srcCanvas, targetSrcScale } = createSourceCanvas(resolvedImg, puzzle.boardW, puzzle.boardH);

          state.sourceImage = resolvedImg;
          state.imageDataUrl = resolvedUrl;
          state.sourceCanvas = srcCanvas;
          state.imageScale = targetSrcScale;
          state.puzzle = puzzle;
          state.serializedPuzzle = saved.puzzle;
          state.maxZ = saved.maxZ || 1;
          state.nextGroupId = saved.nextGroupId || 1;
          state.dragGroup = null;
          state.snapFlashes = [];
          state.scatterAnims = [];
          resetSolvedHover();
          state.solved = Boolean(saved.solved);

          const piecesById = puzzle.pieces;
          const restoredGroups = [];
          const sortedSavedGroups = saved.groups.slice().sort((a, b) => a.zIndex - b.zIndex);
          for (let i = 0; i < sortedSavedGroups.length; i++) {
            const sg = sortedSavedGroups[i];
            const groupPieces = [];
            for (let j = 0; j < sg.pieceIds.length; j++) {
              const p = piecesById[sg.pieceIds[j]];
              if (p) groupPieces.push(p);
            }
            if (!groupPieces.length) continue;
            const group = {
              id: sg.id,
              x: sg.x,
              y: sg.y,
              angleDeg: sg.angleDeg !== undefined ? sg.angleDeg : ((sg.rot || 0) * 90),
              zIndex: sg.zIndex,
              pieces: groupPieces,
              localBounds: sg.localBounds
            };
            for (let j = 0; j < groupPieces.length; j++) {
              groupPieces[j].group = group;
            }
            restoredGroups.push(group);
          }
          state.groups = restoredGroups;

          if (saved.camera) {
            state.camera.x = saved.camera.x;
            state.camera.y = saved.camera.y;
            state.camera.zoom = saved.camera.zoom;
          }

          previewImg.src = resolvedUrl;
          welcomeOverlay.hidden = true;
          statsPanel.hidden = false;
          btnNewGame.disabled = false;
          btnPreview.disabled = false;
          btnPreviewGrid.disabled = false;
          btnCenter.disabled = false;
          btnZoomIn.disabled = false;
          btnZoomOut.disabled = false;

          if (state.solved) {
            if (state.groups.length === 1) {
              straightenGroupToUpright(state.groups[0]);
              const cam = computeSolvedCamera();
              if (cam) {
                state.camera.x = cam.x;
                state.camera.y = cam.y;
                state.camera.zoom = cam.zoom;
              }
            }
            previewBox.hidden = true;
            btnPreview.classList.remove('active');
            winBanner.hidden = true;
          } else {
            winBanner.hidden = true;
          }

          updateZoomLabel();
          updateStats();
          resetTimer(saved.elapsedSeconds || 0);
          drawPreviewGrid();
          state.needsRender = true;
        } catch (_) {
          welcomeOverlay.hidden = false;
        }
      });
    };
    img.onerror = () => {
      welcomeOverlay.hidden = false;
      PuzzleStorage.clear();
    };
    img.src = saved.imageDataUrl;
  }

  function stopTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  // =========================================================================
  // Pointer & Mouse Interactions
  // =========================================================================

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  boardContainer.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  window.addEventListener('contextmenu', (e) => {
    if (state.dragGroup || state.isPanning) {
      e.preventDefault();
    }
  });

  function shortestAngleDeltaDeg(fromDeg, toDeg) {
    return ((toDeg - fromDeg + 540) % 360) - 180;
  }

  function evalScatterAnimPose(anim, now) {
    const t = Math.max(0, Math.min(1, (now - anim.startTime) / anim.duration));
    const ease = 1 - Math.pow(1 - t, 3);
    const curX = anim.prevX + (anim.finalX - anim.prevX) * ease;
    const curY = anim.prevY + (anim.finalY - anim.prevY) * ease;
    const deltaDeg = shortestAngleDeltaDeg(anim.prevAngleDeg, anim.finalAngleDeg);
    const curAngleDeg = normalizeAngleDeg(anim.prevAngleDeg + deltaDeg * ease);
    const lift = Math.sin(t * Math.PI) * anim.popHeight;
    const liftScale = 1 + 0.075 * lift;
    return {
      t,
      x: curX,
      y: curY,
      angleDeg: curAngleDeg,
      lift,
      scaleX: liftScale * (1 - 0.16 * lift * anim.tiltAxisX),
      scaleY: liftScale * (1 - 0.16 * lift * anim.tiltAxisY)
    };
  }

  function settleScatterAnimForGroup(group, now) {
    for (let i = state.scatterAnims.length - 1; i >= 0; i--) {
      const anim = state.scatterAnims[i];
      if (anim.group === group) {
        const pose = evalScatterAnimPose(anim, now);
        group.x = pose.x;
        group.y = pose.y;
        group.angleDeg = pose.angleDeg;
        state.scatterAnims.splice(i, 1);
      }
    }
  }

  function groupsVisiblyOverlap(groupA, boundsA, groupB, boundsB) {
    const ix0 = Math.max(boundsA.minX, boundsB.minX);
    const iy0 = Math.max(boundsA.minY, boundsB.minY);
    const ix1 = Math.min(boundsA.maxX, boundsB.maxX);
    const iy1 = Math.min(boundsA.maxY, boundsB.maxY);
    const ow = ix1 - ix0;
    const oh = iy1 - iy0;
    if (ow <= 6 || oh <= 6) return false;

    const cols = Math.max(5, Math.min(12, Math.ceil(ow / 8)));
    const rows = Math.max(5, Math.min(12, Math.ceil(oh / 8)));
    const stepX = ow / cols;
    const stepY = oh / rows;

    for (let r = 0; r < rows; r++) {
      const wy = iy0 + (r + 0.5) * stepY;
      for (let c = 0; c < cols; c++) {
        const wx = ix0 + (c + 0.5) * stepX;
        if (isWorldPointInGroup(groupA, wx, wy) && isWorldPointInGroup(groupB, wx, wy)) {
          return true;
        }
      }
    }
    return false;
  }

  function nudgeOverlappingGroupsOnPickup(pickedGroup) {
    if (!state.puzzle || state.solved || !pickedGroup) return;
    const now = performance.now();
    const pickedBounds = getGroupWorldBounds(pickedGroup);
    const pickedCx = (pickedBounds.minX + pickedBounds.maxX) / 2;
    const pickedCy = (pickedBounds.minY + pickedBounds.maxY) / 2;
    const pickedZ = pickedGroup.zIndex;
    const avgCell = state.puzzle.avgCellSize || 80;

    const candidates = [];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    try {
      for (let i = 0; i < state.groups.length; i++) {
        const other = state.groups[i];
        if (other === pickedGroup || other.zIndex <= pickedZ) continue;
        if (other.pieces.length >= 4 || isLargeUprightGroup(other)) continue;

        const ob = getGroupWorldBounds(other);
        if (!groupsVisiblyOverlap(pickedGroup, pickedBounds, other, ob)) continue;

        const ocx = (ob.minX + ob.maxX) / 2;
        const ocy = (ob.minY + ob.maxY) / 2;
        const distSq = (ocx - pickedCx) * (ocx - pickedCx) + (ocy - pickedCy) * (ocy - pickedCy);
        candidates.push({ other, distSq });
      }
    } finally {
      ctx.restore();
    }

    if (!candidates.length) return;
    candidates.sort((a, b) => a.distSq - b.distSq);

    const limit = Math.min(10, candidates.length);
    for (let i = 0; i < limit; i++) {
      const c = candidates[i];
      const other = c.other;
      settleScatterAnimForGroup(other, now);

      const ob = getGroupWorldBounds(other);
      const ocx = (ob.minX + ob.maxX) / 2;
      const ocy = (ob.minY + ob.maxY) / 2;
      const prevX = other.x;
      const prevY = other.y;
      const prevAngleDeg = other.angleDeg;

      let baseAngle = Math.atan2(ocy - pickedCy, ocx - pickedCx);
      if ((ocx - pickedCx) * (ocx - pickedCx) + (ocy - pickedCy) * (ocy - pickedCy) < 9) {
        baseAngle = Math.random() * Math.PI * 2;
      }
      const pushAngle = baseAngle + (Math.random() - 0.5) * 0.65;
      const pushDist = avgCell * 0.30 * (0.8 + Math.random() * 0.55);

      if (state.rotationEnabled && other.pieces.length === 1) {
        const deltaDeg = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 8);
        rotateGroupAroundWorldPoint(other, ocx, ocy, deltaDeg, false);
      }
      other.x += Math.cos(pushAngle) * pushDist;
      other.y += Math.sin(pushAngle) * pushDist;

      state.scatterAnims.push({
        group: other,
        startTime: now,
        duration: 380 + Math.random() * 110,
        prevX,
        prevY,
        prevAngleDeg,
        finalX: other.x,
        finalY: other.y,
        finalAngleDeg: other.angleDeg,
        tiltAxisX: Math.random() * 0.85 + 0.15,
        tiltAxisY: Math.random() * 0.85 + 0.15,
        popHeight: 1.0
      });
    }
    scheduleSave(300);
  }

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 1) {
      e.preventDefault();
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (!state.puzzle) return;
    const pos = getCanvasCoords(e);

    // Middle button (1): Push puzzles permanently aside like a finger sweep during gameplay
    if (e.button === 1) {
      e.preventDefault();
      if (state.dragGroup || state.isPanning) return;
      if (!state.solved) {
        const now = performance.now();
        while (state.scatterAnims.length) {
          settleScatterAnimForGroup(state.scatterAnims[0].group, now);
        }
        state.isMiddleParting = true;
        state.middleBrushWorld = screenToWorld(pos.x, pos.y);
        state.middleBrushLastTime = now;
        canvas.style.cursor = 'pointer';
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        state.needsRender = true;
      }
      return;
    }

    // Right button (2): Pan the board immediately
    if (e.button === 2) {
      e.preventDefault();
      if (state.dragGroup || state.isMiddleParting) return;
      state.isPanning = true;
      state.panButton = e.button;
      state.panLast = pos;
      canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      return;
    }

    // Left button (0): Drag puzzle piece / group only (no board panning)
    if (e.button === 0) {
      if (state.isMiddleParting) return;
      const world = screenToWorld(pos.x, pos.y);
      const hitGroup = findTopGroupAtWorld(world.x, world.y);
      if (hitGroup) {
        settleScatterAnimForGroup(hitGroup, performance.now());
        nudgeOverlappingGroupsOnPickup(hitGroup);
        state.dragGroup = hitGroup;
        state.dragOffset = {
          x: world.x - hitGroup.x,
          y: world.y - hitGroup.y
        };
        state.dragStartScreen = { x: pos.x, y: pos.y };
        state.dragMovedPx = 0;
        bringGroupToFront(hitGroup);
        canvas.style.cursor = 'grabbing';
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        state.needsRender = true;
      }
    }
  });

  function releaseDraggedGroup() {
    if (!state.dragGroup) return false;
    const releasedGroup = state.dragGroup;
    const wasClick = state.dragMovedPx <= 5;
    state.dragGroup = null;
    if (state.solved) {
      if (wasClick && state.winCelebration === null) {
        startWinCelebration(false);
      }
      canvas.style.cursor = state.winCelebration ? 'default' : 'pointer';
    } else {
      canvas.style.cursor = 'grab';
      trySnapAndMerge(releasedGroup);
    }
    state.needsRender = true;
    return true;
  }

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0 && state.dragGroup) {
      if (releaseDraggedGroup()) {
        saveGameNow();
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!state.puzzle) return;
    const pos = getCanvasCoords(e);

    // Ensure LPM release is caught even if another button is pressed
    if (state.dragGroup && (e.buttons & 1) === 0) {
      if (releaseDraggedGroup()) {
        saveGameNow();
      }
    }

    if (state.isMiddleParting) {
      if ((e.buttons & 4) === 0) {
        state.isMiddleParting = false;
        state.middleBrushWorld = null;
        state.middleBrushLastTime = 0;
        canvas.style.cursor = 'default';
        saveGameNow();
        state.needsRender = true;
      } else {
        state.middleBrushWorld = screenToWorld(pos.x, pos.y);
        state.needsRender = true;
        return;
      }
    }

    if (state.isPanning) {
      const dx = pos.x - state.panLast.x;
      const dy = pos.y - state.panLast.y;
      state.camera.x += dx;
      state.camera.y += dy;
      state.panLast = pos;
      state.needsRender = true;
      return;
    }

    if (state.dragGroup) {
      const world = screenToWorld(pos.x, pos.y);
      state.dragMovedPx = Math.max(
        state.dragMovedPx,
        Math.hypot(pos.x - state.dragStartScreen.x, pos.y - state.dragStartScreen.y)
      );
      state.dragGroup.x = world.x - state.dragOffset.x;
      state.dragGroup.y = world.y - state.dragOffset.y;
      state.needsRender = true;
      return;
    }

    // Hover cursor feedback & post-win parting wake
    if (e.target === canvas) {
      const world = screenToWorld(pos.x, pos.y);
      if (state.solved && !state.winCelebration) {
        state.solvedHoverWorld = world;
        state.solvedHoverAnimating = true;
        state.needsRender = true;
      }
      const hover = findTopGroupAtWorld(world.x, world.y);
      if (hover) {
        canvas.style.cursor = state.solved ? (state.winCelebration ? 'default' : 'pointer') : 'grab';
      } else {
        canvas.style.cursor = 'default';
      }
    } else if (state.solvedHoverWorld) {
      state.solvedHoverWorld = null;
      if (state.solvedHoverStates) {
        state.solvedHoverAnimating = true;
        state.needsRender = true;
      }
    }
  });

  canvas.addEventListener('pointerleave', () => {
    if (state.solvedHoverWorld) {
      state.solvedHoverWorld = null;
      if (state.solvedHoverStates) {
        state.solvedHoverAnimating = true;
        state.needsRender = true;
      }
    }
  });

  function finishPointerAction(e) {
    let changed = false;

    if (state.isMiddleParting && (e.button === 1 || e.type === 'pointercancel')) {
      state.isMiddleParting = false;
      state.middleBrushWorld = null;
      state.middleBrushLastTime = 0;
      canvas.style.cursor = 'default';
      changed = true;
    }

    if (state.isPanning && (e.button === state.panButton || e.type === 'pointercancel')) {
      state.isPanning = false;
      state.panButton = -1;
      canvas.style.cursor = 'default';
      changed = true;
    }

    if (state.dragGroup && (e.button === 0 || e.type === 'pointercancel')) {
      if (releaseDraggedGroup()) {
        changed = true;
      }
    }

    if (changed) {
      saveGameNow();
    }
  }

  window.addEventListener('pointerup', finishPointerAction);
  window.addEventListener('pointercancel', finishPointerAction);

  canvas.addEventListener('wheel', (e) => {
    if (!state.puzzle || e.deltaY === 0) return;
    e.preventDefault();
    const pos = getCanvasCoords(e);
    const now = performance.now();
    if (state.rotationEnabled && !state.solved) {
      const world = screenToWorld(pos.x, pos.y);
      const targetGroup = state.dragGroup || findTopGroupAtWorld(world.x, world.y);
      if (targetGroup && !isLargeUprightGroup(targetGroup)) {
        if (state.wheelCooldownMs > 0 && now - state.lastSnapMergeAt < state.wheelCooldownMs) {
          state.lastPieceRotateWheelAt = now;
          return;
        }
        if (!state.dragGroup) {
          bringGroupToFront(targetGroup);
        }
        const step = e.shiftKey ? 1 : state.rotationSpeedDeg;
        const deltaDeg = (e.deltaY > 0 ? 1 : -1) * step;
        state.lastPieceRotateWheelAt = now;
        rotateGroupAroundWorldPoint(targetGroup, world.x, world.y, deltaDeg, !e.shiftKey);
        if (!state.dragGroup && trySnapAndMerge(targetGroup)) {
          state.lastSnapMergeAt = now;
          saveGameNow();
        } else {
          scheduleSave(250);
        }
        return;
      }
    }
    if (!state.wheelZoomEnabled) {
      return;
    }
    if (state.wheelCooldownMs > 0 && now - state.lastPieceRotateWheelAt < state.wheelCooldownMs) {
      return;
    }
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    setZoomAt(state.camera.zoom * factor, pos.x, pos.y);
  }, { passive: false });

  // =========================================================================
  // Drag & Drop Image File Support
  // =========================================================================

  let dragDepth = 0;
  boardContainer.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    dropOverlay.hidden = false;
  });

  boardContainer.addEventListener('dragover', (e) => {
    e.preventDefault();
  });

  boardContainer.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      dropOverlay.hidden = true;
    }
  });

  boardContainer.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.hidden = true;
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) loadFile(file);
  });

  // =========================================================================
  // Toolbar & Overlay Controls
  // =========================================================================

  btnWelcomeChoose.addEventListener('click', openFilePicker);
  btnSampleImage.addEventListener('click', generateSampleImage);

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) loadFile(file);
  });

  function applyRotationSpeed(deg, persist = true) {
    const parsed = parseInt(deg, 10);
    const clamped = Number.isFinite(parsed)
      ? Math.max(5, Math.min(40, Math.round(parsed / 5) * 5))
      : DEFAULT_ROTATION_SPEED_DEG;
    state.rotationSpeedDeg = clamped;
    rotationSpeedInput.value = String(clamped);
    const mult = clamped / DEFAULT_ROTATION_SPEED_DEG;
    rotationSpeedLabel.textContent = `${Number(mult.toFixed(2))}×`;

    if (persist) {
      try {
        localStorage.setItem(ROTATION_SPEED_STORAGE_KEY, String(clamped));
      } catch (_) {}
      scheduleSave(150);
    }
  }

  function loadStoredRotationSpeed() {
    try {
      const stored = localStorage.getItem(ROTATION_SPEED_STORAGE_KEY);
      if (stored !== null) {
        applyRotationSpeed(stored, false);
        return;
      }
    } catch (_) {}
    applyRotationSpeed(DEFAULT_ROTATION_SPEED_DEG, false);
  }

  function applyLockLargeUpright(enabled, persist = true) {
    state.lockLargeUpright = Boolean(enabled);
    optLockLargeUpright.checked = state.lockLargeUpright;
    optLargeLockMin.disabled = !state.lockLargeUpright;
    optLargeLockRow.classList.toggle('disabled', !state.lockLargeUpright);
    if (persist) {
      try {
        localStorage.setItem(LARGE_LOCK_ENABLED_STORAGE_KEY, state.lockLargeUpright ? '1' : '0');
      } catch (_) {}
    }
  }

  function applyLargeLockMinPieces(rawCount, persist = true, normalizeInput = true) {
    const parsed = parseInt(rawCount, 10);
    const clamped = Number.isFinite(parsed)
      ? Math.max(2, Math.min(1500, parsed))
      : DEFAULT_LARGE_LOCK_MIN_PIECES;
    state.largeLockMinPieces = clamped;
    if (normalizeInput) {
      optLargeLockMin.value = String(clamped);
    }
    if (persist) {
      try {
        localStorage.setItem(LARGE_LOCK_MIN_STORAGE_KEY, String(clamped));
      } catch (_) {}
    }
  }

  function updateWheelHintText() {
    if (state.rotationEnabled && state.wheelZoomEnabled) {
      hintWheelText.textContent = tr('hintWheelBoth');
    } else if (state.rotationEnabled) {
      hintWheelText.textContent = tr('hintWheelRotateOnly');
    } else if (state.wheelZoomEnabled) {
      hintWheelText.textContent = tr('hintWheelZoomOnly');
    } else {
      hintWheelText.textContent = tr('hintWheelDisabled');
    }
  }

  function applyWheelZoomEnabled(enabled, persist = true) {
    state.wheelZoomEnabled = Boolean(enabled);
    optWheelZoom.checked = state.wheelZoomEnabled;
    updateWheelHintText();
    if (persist) {
      try {
        localStorage.setItem(WHEEL_ZOOM_STORAGE_KEY, state.wheelZoomEnabled ? '1' : '0');
      } catch (_) {}
    }
  }

  function applyWheelCooldown(rawMs, persist = true) {
    const parsed = parseInt(rawMs, 10);
    const clamped = Number.isFinite(parsed)
      ? Math.max(0, Math.min(1500, Math.round(parsed / 250) * 250))
      : DEFAULT_WHEEL_COOLDOWN_MS;
    state.wheelCooldownMs = clamped;
    optWheelCooldown.value = String(clamped);
    const secs = clamped / 1000;
    optWheelCooldownLabel.textContent = `${Number(secs.toFixed(2))} s`;
    if (persist) {
      try {
        localStorage.setItem(WHEEL_COOLDOWN_STORAGE_KEY, String(clamped));
      } catch (_) {}
    }
  }

  function applySnapMode(modeKey, persist = true) {
    const validKey = Object.prototype.hasOwnProperty.call(SNAP_MODES, modeKey) ? modeKey : DEFAULT_SNAP_MODE;
    state.snapMode = validKey;
    optSnapMode.value = validKey;
    if (persist) {
      try {
        localStorage.setItem(SNAP_MODE_STORAGE_KEY, validKey);
      } catch (_) {}
    }
  }

  function applyBoardTheme(themeKey, persist = true) {
    const validKey = Object.prototype.hasOwnProperty.call(BOARD_THEMES, themeKey) ? themeKey : DEFAULT_BOARD_THEME;
    state.boardTheme = validKey;
    boardContainer.dataset.theme = validKey;
    const buttons = optBoardTheme.querySelectorAll('.theme-swatch');
    for (let i = 0; i < buttons.length; i++) {
      const isSelected = buttons[i].dataset.theme === validKey;
      buttons[i].classList.toggle('active', isSelected);
      buttons[i].setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    }
    state.needsRender = true;
    if (persist) {
      try {
        localStorage.setItem(BOARD_THEME_STORAGE_KEY, validKey);
      } catch (_) {}
    }
  }

  function refreshDynamicI18nTexts() {
    updateStats();
    updateWheelHintText();
    if (state.pendingSetup && state.pendingSetup.puzzle) {
      const p = state.pendingSetup.puzzle;
      setupGridInfo.textContent = tr('gridPreviewFmt', {
        cols: p.cols,
        rows: p.rows,
        count: p.pieces.length
      });
      btnWelcomeChoose.textContent = tr('changeImageBtn');
    } else {
      btnWelcomeChoose.textContent = tr('chooseImageBtn');
    }
  }

  function applyLanguage(lang, persist = true) {
    const normalized = (PuzzleI18n && typeof PuzzleI18n.normalizeLanguage === 'function')
      ? PuzzleI18n.normalizeLanguage(lang)
      : 'en';
    state.language = normalized;
    if (optLanguage) {
      optLanguage.value = normalized;
    }
    if (PuzzleI18n && typeof PuzzleI18n.applyDom === 'function') {
      PuzzleI18n.applyDom(normalized);
    }
    refreshDynamicI18nTexts();
    if (persist) {
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
      } catch (_) {}
    }
  }

  function resetAllOptionsToDefaults() {
    try {
      localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    } catch (_) {}
    const detectedLang = (PuzzleI18n && typeof PuzzleI18n.detectSystemLanguage === 'function')
      ? PuzzleI18n.detectSystemLanguage()
      : 'en';
    applyLanguage(detectedLang, false);
    applyLockLargeUpright(true, true);
    applyLargeLockMinPieces(DEFAULT_LARGE_LOCK_MIN_PIECES, true, true);
    applyWheelZoomEnabled(true, true);
    applyRotationSpeed(DEFAULT_ROTATION_SPEED_DEG, true);
    applyWheelCooldown(DEFAULT_WHEEL_COOLDOWN_MS, true);
    applySnapMode(DEFAULT_SNAP_MODE, true);
    applyBoardTheme(DEFAULT_BOARD_THEME, true);
  }

  function loadStoredOptions() {
    loadStoredRotationSpeed();
    const detectedLang = (PuzzleI18n && typeof PuzzleI18n.detectSystemLanguage === 'function')
      ? PuzzleI18n.detectSystemLanguage()
      : 'en';
    try {
      const langRaw = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      applyLanguage(langRaw === null ? detectedLang : langRaw, false);
      const lockRaw = localStorage.getItem(LARGE_LOCK_ENABLED_STORAGE_KEY);
      applyLockLargeUpright(lockRaw === null ? true : lockRaw === '1', false);
      const minRaw = localStorage.getItem(LARGE_LOCK_MIN_STORAGE_KEY);
      applyLargeLockMinPieces(minRaw === null ? DEFAULT_LARGE_LOCK_MIN_PIECES : minRaw, false, true);
      const wheelZoomRaw = localStorage.getItem(WHEEL_ZOOM_STORAGE_KEY);
      applyWheelZoomEnabled(wheelZoomRaw === null ? true : wheelZoomRaw === '1', false);
      const cooldownRaw = localStorage.getItem(WHEEL_COOLDOWN_STORAGE_KEY);
      applyWheelCooldown(cooldownRaw === null ? DEFAULT_WHEEL_COOLDOWN_MS : cooldownRaw, false);
      const snapModeRaw = localStorage.getItem(SNAP_MODE_STORAGE_KEY);
      applySnapMode(snapModeRaw === null ? DEFAULT_SNAP_MODE : snapModeRaw, false);
      const themeRaw = localStorage.getItem(BOARD_THEME_STORAGE_KEY);
      applyBoardTheme(themeRaw === null ? DEFAULT_BOARD_THEME : themeRaw, false);
    } catch (_) {
      applyLanguage(detectedLang, false);
      applyLockLargeUpright(true, false);
      applyLargeLockMinPieces(DEFAULT_LARGE_LOCK_MIN_PIECES, false, true);
      applyWheelZoomEnabled(true, false);
      applyWheelCooldown(DEFAULT_WHEEL_COOLDOWN_MS, false);
      applySnapMode(DEFAULT_SNAP_MODE, false);
      applyBoardTheme(DEFAULT_BOARD_THEME, false);
    }
  }

  function syncRotationSetting(enabled) {
    state.rotationEnabled = enabled;
    welcomeToggleRotation.checked = enabled;
    updateWheelHintText();
    rotationSpeedInput.disabled = !enabled;
  }

  rotationSpeedInput.addEventListener('input', () => {
    applyRotationSpeed(rotationSpeedInput.value, true);
  });

  rotationSpeedInput.addEventListener('change', () => {
    applyRotationSpeed(rotationSpeedInput.value, true);
    saveGameNow();
  });

  optLockLargeUpright.addEventListener('change', () => {
    applyLockLargeUpright(optLockLargeUpright.checked, true);
  });

  optLargeLockMin.addEventListener('input', () => {
    const parsed = parseInt(optLargeLockMin.value, 10);
    if (Number.isFinite(parsed) && parsed >= 2) {
      applyLargeLockMinPieces(parsed, true, false);
    }
  });

  optLargeLockMin.addEventListener('change', () => {
    applyLargeLockMinPieces(optLargeLockMin.value, true, true);
  });

  optWheelZoom.addEventListener('change', () => {
    applyWheelZoomEnabled(optWheelZoom.checked, true);
  });

  optWheelCooldown.addEventListener('input', () => {
    applyWheelCooldown(optWheelCooldown.value, true);
  });

  optWheelCooldown.addEventListener('change', () => {
    applyWheelCooldown(optWheelCooldown.value, true);
  });

  optSnapMode.addEventListener('change', () => {
    applySnapMode(optSnapMode.value, true);
  });

  if (optLanguage) {
    optLanguage.addEventListener('change', (e) => {
      applyLanguage(e.target.value, true);
    });
  }

  optBoardTheme.addEventListener('click', (e) => {
    const btn = e.target.closest('.theme-swatch');
    if (!btn || !btn.dataset.theme) return;
    applyBoardTheme(btn.dataset.theme, true);
  });

  btnOptionsReset.addEventListener('click', () => {
    openConfirmModal({
      title: tr('confirmResetTitle'),
      message: tr('confirmResetMessage'),
      confirmLabel: tr('confirmResetBtn'),
      onConfirm: resetAllOptionsToDefaults
    });
  });

  welcomeToggleRotation.addEventListener('change', () => {
    syncRotationSetting(welcomeToggleRotation.checked);
  });

  function resetToWelcomeScreen() {
    stopTimer();
    if (saveTimeoutId) {
      clearTimeout(saveTimeoutId);
      saveTimeoutId = null;
    }

    state.sourceImage = null;
    state.imageDataUrl = null;
    state.sourceCanvas = null;
    state.puzzle = null;
    state.serializedPuzzle = null;
    state.groups = [];
    state.dragGroup = null;
    state.isPanning = false;
    state.panButton = -1;
    state.snapFlashes = [];
    state.scatterAnims = [];
    state.winCelebration = null;
    resetSolvedHover();
    state.solved = false;
    state.previewGridEnabled = false;
    state.pendingSetup = null;

    statsPanel.hidden = true;
    previewBox.hidden = true;
    winBanner.hidden = true;
    confirmModal.hidden = true;
    previewGridCanvas.hidden = true;
    welcomeOverlay.classList.remove('setup-with-preview');
    btnStartGame.hidden = true;
    btnCancelSetup.hidden = true;
    setupGridInfo.hidden = true;
    btnWelcomeChoose.textContent = tr('chooseImageBtn');
    btnWelcomeChoose.classList.remove('btn-secondary');
    btnWelcomeChoose.classList.add('btn-primary');

    btnPreview.classList.remove('active');
    btnPreviewGrid.classList.remove('active');
    btnNewGame.disabled = true;
    btnPreview.disabled = true;
    btnPreviewGrid.disabled = true;
    btnCenter.disabled = true;
    btnZoomIn.disabled = true;
    btnZoomOut.disabled = true;

    welcomeOverlay.hidden = false;
    if (PuzzleStorage) {
      PuzzleStorage.clear();
    }
    state.needsRender = true;
  }

  let pendingConfirmAction = null;

  function openConfirmModal({ title, message, confirmLabel, onConfirm }) {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    btnConfirmNewGame.textContent = confirmLabel;
    pendingConfirmAction = onConfirm;
    confirmModal.hidden = false;
    btnConfirmCancel.focus();
  }

  function closeConfirmModal() {
    confirmModal.hidden = true;
    pendingConfirmAction = null;
  }

  btnNewGame.addEventListener('click', () => {
    if (!state.puzzle) return;
    optionsModal.hidden = true;
    if (state.solved) {
      resetToWelcomeScreen();
      return;
    }
    openConfirmModal({
      title: tr('confirmNewGameTitle'),
      message: tr('confirmNewGameMessage'),
      confirmLabel: tr('confirmNewGameBtn'),
      onConfirm: resetToWelcomeScreen
    });
  });

  btnConfirmCancel.addEventListener('click', closeConfirmModal);

  confirmModal.addEventListener('click', (e) => {
    if (e.target === confirmModal) {
      closeConfirmModal();
    }
  });

  function closeOptionsModal() {
    optionsModal.hidden = true;
  }

  btnOptions.addEventListener('click', () => {
    closeConfirmModal();
    optionsModal.hidden = false;
    btnOptionsDone.focus();
  });

  btnOptionsClose.addEventListener('click', closeOptionsModal);
  btnOptionsDone.addEventListener('click', closeOptionsModal);

  optionsModal.addEventListener('click', (e) => {
    if (e.target === optionsModal) {
      closeOptionsModal();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!confirmModal.hidden) {
        closeConfirmModal();
      } else if (!optionsModal.hidden) {
        closeOptionsModal();
      }
    }
  });

  btnConfirmNewGame.addEventListener('click', () => {
    const action = pendingConfirmAction;
    closeConfirmModal();
    if (action) action();
  });

  btnStartGame.addEventListener('click', commitPendingSetup);
  btnCancelSetup.addEventListener('click', cancelPendingSetup);

  selectPieceCount.addEventListener('change', () => {
    const isCustom = selectPieceCount.value === 'custom';
    customPieceCount.hidden = !isCustom;
    if (isCustom) {
      customPieceCount.focus();
      customPieceCount.select();
    }
    if (state.pendingSetup) {
      regeneratePendingGrid();
    }
  });

  customPieceCount.addEventListener('change', () => {
    if (state.pendingSetup && selectPieceCount.value === 'custom') {
      regeneratePendingGrid();
    }
  });

  btnWinAgain.addEventListener('click', resetToWelcomeScreen);

  btnWinDismiss.addEventListener('click', () => {
    winBanner.hidden = true;
  });

  function getPreviewImageAspect() {
    const img = (state.pendingSetup && state.pendingSetup.img) || state.sourceImage;
    if (img && (img.naturalWidth || img.width) && (img.naturalHeight || img.height)) {
      return (img.naturalWidth || img.width) / (img.naturalHeight || img.height);
    }
    return 1.5;
  }

  function computeInitialPreviewSize(img, targetMaxSide) {
    const header = previewBox.querySelector('.preview-header');
    const headerH = header ? header.offsetHeight : 31;
    const rawW = (img && (img.naturalWidth || img.width)) || 3;
    const rawH = (img && (img.naturalHeight || img.height)) || 2;
    const aspect = rawW / rawH;
    let bodyW, bodyH;
    if (aspect >= 1) {
      bodyW = targetMaxSide;
      bodyH = Math.round(targetMaxSide / aspect);
    } else {
      bodyH = targetMaxSide;
      bodyW = Math.max(150, Math.round(targetMaxSide * aspect));
    }
    return {
      width: bodyW + 2,
      height: bodyH + headerH + 2
    };
  }

  function layoutPreviewStage() {
    if (previewBox.hidden) return;
    const bodyW = previewBody.clientWidth;
    const bodyH = previewBody.clientHeight;
    if (bodyW <= 0 || bodyH <= 0) return;

    const aspect = getPreviewImageAspect();
    let stageW = bodyW;
    let stageH = stageW / aspect;
    if (stageH > bodyH) {
      stageH = bodyH;
      stageW = stageH * aspect;
    }

    previewStage.style.width = `${Math.max(1, Math.round(stageW))}px`;
    previewStage.style.height = `${Math.max(1, Math.round(stageH))}px`;
  }

  function drawPreviewGrid() {
    const activePuzzle = (state.pendingSetup && state.pendingSetup.puzzle) || state.puzzle;
    const showGrid = Boolean(state.pendingSetup) || state.previewGridEnabled;
    previewGridCanvas.hidden = !showGrid;
    if (!previewBox.hidden) {
      layoutPreviewStage();
    }
    if (!showGrid || previewBox.hidden || !activePuzzle) return;

    const w = previewStage.clientWidth;
    const h = previewStage.clientHeight;
    if (w <= 0 || h <= 0) return;

    const scaleX = w / activePuzzle.boardW;
    const scaleY = h / activePuzzle.boardH;
    previewGridCanvas.width = Math.max(1, Math.round(w * dpr));
    previewGridCanvas.height = Math.max(1, Math.round(h * dpr));

    const pCtx = previewGridCanvas.getContext('2d');
    pCtx.save();
    pCtx.setTransform(dpr * scaleX, 0, 0, dpr * scaleY, 0, 0);
    pCtx.lineCap = 'round';
    pCtx.lineJoin = 'round';

    const invScale = 1 / Math.min(scaleX, scaleY);
    const pieces = activePuzzle.pieces;

    // Dark halo pass + crisp light line pass so cut lines read clearly on any image
    pCtx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    pCtx.lineWidth = Math.max(1.2, 2.0 * invScale);
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      for (let s = 0; s < p.sides.length; s++) {
        const side = p.sides[s];
        if (side.neighborId > p.id) {
          pCtx.stroke(side.edgePath);
        }
      }
    }

    pCtx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    pCtx.lineWidth = Math.max(0.6, 0.95 * invScale);
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      for (let s = 0; s < p.sides.length; s++) {
        const side = p.sides[s];
        if (side.neighborId > p.id) {
          pCtx.stroke(side.edgePath);
        }
      }
    }

    pCtx.restore();
  }

  function applyPreviewSize(width, height) {
    const maxBoardW = Math.max(180, boardContainer.clientWidth - 20);
    const maxBoardH = Math.max(150, boardContainer.clientHeight - 20);
    const clampedW = Math.round(Math.max(140, Math.min(width, maxBoardW)));
    const clampedH = Math.round(Math.max(110, Math.min(height, maxBoardH)));
    state.previewWidth = clampedW;
    state.previewHeight = clampedH;
    previewBox.style.width = `${clampedW}px`;
    previewBox.style.height = `${clampedH}px`;
    layoutPreviewStage();
    drawPreviewGrid();
  }

  // Edge & corner resize handles for #preview-box (1:1 per axis, no aspect jump or edge snap)
  let previewResize = null;
  previewBox.querySelectorAll('.preview-resize-handle').forEach((handle) => {
    handle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = previewBox.getBoundingClientRect();
      const mode = handle.getAttribute('data-resize');
      previewResize = {
        mode,
        startX: e.clientX,
        startY: e.clientY,
        startWidth: rect.width,
        startHeight: rect.height
      };
      state.previewCustomSized = true;
      try { handle.setPointerCapture(e.pointerId); } catch (_) {}
    });
  });

  window.addEventListener('pointermove', (e) => {
    if (!previewResize) return;
    const dx = e.clientX - previewResize.startX;
    const dy = e.clientY - previewResize.startY;

    let nextWidth = previewResize.startWidth;
    let nextHeight = previewResize.startHeight;
    if (previewResize.mode === 'left') {
      nextWidth = previewResize.startWidth - dx;
    } else if (previewResize.mode === 'bottom') {
      nextHeight = previewResize.startHeight + dy;
    } else {
      nextWidth = previewResize.startWidth - dx;
      nextHeight = previewResize.startHeight + dy;
    }
    applyPreviewSize(nextWidth, nextHeight);
  });

  window.addEventListener('pointerup', () => {
    if (!previewResize) return;
    previewResize = null;
    saveGameNow();
  });

  window.addEventListener('pointercancel', () => {
    previewResize = null;
  });

  btnPreview.addEventListener('click', () => {
    previewBox.hidden = !previewBox.hidden;
    btnPreview.classList.toggle('active', !previewBox.hidden);
    drawPreviewGrid();
    scheduleSave(100);
  });

  btnPreviewGrid.addEventListener('click', () => {
    state.previewGridEnabled = !state.previewGridEnabled;
    btnPreviewGrid.classList.toggle('active', state.previewGridEnabled);
    if (state.previewGridEnabled && previewBox.hidden) {
      previewBox.hidden = false;
      btnPreview.classList.add('active');
    }
    drawPreviewGrid();
    scheduleSave(100);
  });

  previewImg.addEventListener('load', drawPreviewGrid);

  btnClosePreview.addEventListener('click', () => {
    previewBox.hidden = true;
    btnPreview.classList.remove('active');
    scheduleSave(100);
  });

  btnCenter.addEventListener('click', () => {
    centerView();
    saveGameNow();
  });

  btnZoomIn.addEventListener('click', () => {
    setZoomAt(state.camera.zoom * 1.2, boardContainer.clientWidth / 2, boardContainer.clientHeight / 2);
  });

  btnZoomOut.addEventListener('click', () => {
    setZoomAt(state.camera.zoom / 1.2, boardContainer.clientWidth / 2, boardContainer.clientHeight / 2);
  });

  // =========================================================================
  // Renderer
  // =========================================================================

  function drawBackgroundDots(viewW, viewH) {
    const step = 44 * state.camera.zoom;
    if (step < 14) return;

    const offsetX = ((state.camera.x % step) + step) % step;
    const offsetY = ((state.camera.y % step) + step) % step;

    const themeCfg = BOARD_THEMES[state.boardTheme] || BOARD_THEMES[DEFAULT_BOARD_THEME];
    ctx.fillStyle = themeCfg.dotColor;
    for (let x = offsetX; x < viewW; x += step) {
      for (let y = offsetY; y < viewH; y += step) {
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }

  function evalPieceCelebration(piece, seed, tNorm, maxExpand, boardCx, boardCy) {
    if (!seed || tNorm >= seed.endAt) {
      return { amount: 0, ox: 0, oy: 0, rotRad: 0 };
    }
    const span = Math.max(0.01, seed.endAt - seed.startDelay);
    const u = Math.max(0, Math.min(1, (tNorm - seed.startDelay) / span));
    let amount = 0;
    if (u <= 0) {
      amount = 0;
    } else if (u < 0.44) {
      const p = u / 0.44;
      amount = 1 - Math.pow(1 - p, 3);
    } else if (u < 0.62) {
      amount = 1 + 0.03 * Math.sin(((u - 0.44) / 0.18) * Math.PI);
    } else {
      const p = (u - 0.62) / 0.38;
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      amount = Math.max(0, 1 - ease);
    }
    const expand = maxExpand * amount * seed.spreadScale;
    return {
      amount,
      ox: (piece.centerX - boardCx) * expand + seed.jitterX * amount,
      oy: (piece.centerY - boardCy) * expand + seed.jitterY * amount,
      rotRad: seed.rotRad * amount
    };
  }

  function applyPieceCelebrationTransform(targetCtx, piece, xf) {
    targetCtx.translate(piece.centerX + xf.ox, piece.centerY + xf.oy);
    if (xf.rotRad) targetCtx.rotate(xf.rotRad);
    targetCtx.translate(-piece.centerX, -piece.centerY);
  }

  function computePartingProfile() {
    const pieces = state.puzzle && state.puzzle.pieces ? state.puzzle.pieces : null;
    const n = pieces ? pieces.length : 80;
    const avgCell = (state.puzzle && state.puzzle.avgCellSize) || 80;
    const density = Math.max(
      0,
      Math.min(1, (Math.log(Math.max(12, n)) - Math.log(12)) / (Math.log(1200) - Math.log(12)))
    );
    const minWorldScreenFloor = density > 0.25 ? 110 : 0;
    return {
      density,
      avgCell,
      brushRadius: Math.max(minWorldScreenFloor, avgCell * (0.85 + 2.40 * density)),
      brushSpeed: avgCell * (1.40 + 12.0 * density),
      spinDegPerSec: 10 + 36 * density,
      minSpace: avgCell * (1.02 + 0.34 * density),
      sepSpeed: avgCell * (1.10 + 3.60 * density),
      hoverRadius: Math.max(minWorldScreenFloor, avgCell * (0.75 + 2.50 * density)),
      hoverPushDist: avgCell * (0.06 + 0.44 * density),
      hoverTiltRad: 0.03 + 0.11 * density
    };
  }

  function stepMiddleBrushPhysics(now) {
    if (!state.puzzle || state.solved || !state.isMiddleParting || !state.middleBrushWorld) {
      return;
    }
    const dt = state.middleBrushLastTime
      ? Math.min(0.05, Math.max(0.004, (now - state.middleBrushLastTime) / 1000))
      : 0.016;
    state.middleBrushLastTime = now;

    const hw = state.middleBrushWorld;
    const profile = computePartingProfile();
    const brushRadius = profile.brushRadius;
    const brushSpeed = profile.brushSpeed;
    const activeBoundsRadius = brushRadius * 1.45;
    const nearby = [];

    // 1. Finger-sweep radial push on groups under/near the cursor
    for (let gi = 0; gi < state.groups.length; gi++) {
      const group = state.groups[gi];
      const gb = getGroupWorldBounds(group);
      const cx = (gb.minX + gb.maxX) / 2;
      const cy = (gb.minY + gb.maxY) / 2;
      const dx = cx - hw.x;
      const dy = cy - hw.y;
      const dist = Math.hypot(dx, dy);
      const locked = isLargeUprightGroup(group);

      if (dist < activeBoundsRadius) {
        nearby.push({ group, cx, cy, locked });
      }
      if (locked || dist >= brushRadius) continue;

      const falloff = Math.pow(1 - dist / brushRadius, 1.1);
      let angle;
      if (dist < 6) {
        angle = group.id * 2.39996;
      } else {
        angle = Math.atan2(dy, dx) + ((group.id % 5) - 2) * 0.07;
      }
      const step = brushSpeed * falloff * dt;
      group.x += Math.cos(angle) * step;
      group.y += Math.sin(angle) * step;

      if (state.rotationEnabled && group.pieces.length === 1) {
        const spinDir = group.id % 2 === 0 ? 1 : -1;
        rotateGroupAroundWorldPoint(group, cx, cy, spinDir * profile.spinDegPerSec * falloff * dt, false);
      }
    }

    // 2. Gentle piece-to-piece repulsion among very close nearby groups
    if (nearby.length > 1) {
      const minSpace = profile.minSpace;
      for (let i = 0; i < nearby.length; i++) {
        const a = nearby[i];
        const aBounds = getGroupWorldBounds(a.group);
        a.cx = (aBounds.minX + aBounds.maxX) / 2;
        a.cy = (aBounds.minY + aBounds.maxY) / 2;
      }
      for (let i = 0; i < nearby.length; i++) {
        const a = nearby[i];
        for (let j = i + 1; j < nearby.length; j++) {
          const b = nearby[j];
          if (a.locked && b.locked) continue;
          const dx = b.cx - a.cx;
          const dy = b.cy - a.cy;
          const d = Math.hypot(dx, dy);
          if (d >= minSpace) continue;

          const overlap = (minSpace - d) / minSpace;
          const sepStep = profile.sepSpeed * overlap * dt;
          let nx;
          let ny;
          if (d < 2) {
            const ang = (a.group.id + b.group.id) * 2.39996;
            nx = Math.cos(ang);
            ny = Math.sin(ang);
          } else {
            nx = dx / d;
            ny = dy / d;
          }
          if (!a.locked && !b.locked) {
            const half = sepStep * 0.5;
            a.group.x -= nx * half;
            a.group.y -= ny * half;
            b.group.x += nx * half;
            b.group.y += ny * half;
          } else if (!a.locked) {
            a.group.x -= nx * sepStep;
            a.group.y -= ny * sepStep;
          } else {
            b.group.x += nx * sepStep;
            b.group.y += ny * sepStep;
          }
        }
      }
    }
  }

  function updatePiecePartStates(now) {
    if (!state.puzzle || !state.solved || state.winCelebration || !state.groups.length) {
      return;
    }
    const pieces = state.puzzle.pieces;
    if (!state.solvedHoverStates || state.solvedHoverStates.length !== pieces.length) {
      state.solvedHoverStates = new Array(pieces.length);
      for (let i = 0; i < pieces.length; i++) {
        state.solvedHoverStates[i] = { amount: 0, ox: 0, oy: 0, rotRad: 0 };
      }
    }

    const dt = state.solvedHoverLastTime
      ? Math.min(0.25, Math.max(0.001, (now - state.solvedHoverLastTime) / 1000))
      : 0.016;
    state.solvedHoverLastTime = now;

    const hw = (!state.dragGroup && !state.isPanning && state.solved)
      ? state.solvedHoverWorld
      : null;
    const profile = computePartingProfile();
    const hoverRadius = profile.hoverRadius;
    const pushDist = profile.hoverPushDist;
    const hoverTiltRad = profile.hoverTiltRad;
    const openAlpha = 1 - Math.exp(-18 * dt);
    const closeAlpha = 1 - Math.exp(-6.0 * dt);

    let anyActive = false;
    for (let gi = 0; gi < state.groups.length; gi++) {
      const group = state.groups[gi];
      const wasActive = state.partingGroupIds.has(group.id);
      const hoverLocal = hw ? worldToGroupLocal(group, hw.x, hw.y) : null;

      let insideRange = false;
      if (hoverLocal) {
        const lb = group.localBounds;
        insideRange =
          hoverLocal.x >= lb.minX - hoverRadius &&
          hoverLocal.x <= lb.maxX + hoverRadius &&
          hoverLocal.y >= lb.minY - hoverRadius &&
          hoverLocal.y <= lb.maxY + hoverRadius;
      }

      if (!wasActive && !insideRange) continue;

      let groupActive = false;
      const gPieces = group.pieces;
      for (let pi = 0; pi < gPieces.length; pi++) {
        const piece = gPieces[pi];
        const hs = state.solvedHoverStates[piece.id];
        let tx = 0;
        let ty = 0;
        let tRotRad = 0;
        let tAmount = 0;

        if (insideRange && hoverLocal) {
          const dx = piece.centerX - hoverLocal.x;
          const dy = piece.centerY - hoverLocal.y;
          const dist = Math.hypot(dx, dy);
          if (dist < hoverRadius) {
            const falloff = Math.pow(1 - dist / hoverRadius, 1.4);
            let ux;
            let uy;
            if (dist < 6) {
              const fallbackAngle = piece.id * 2.39996;
              ux = Math.cos(fallbackAngle);
              uy = Math.sin(fallbackAngle);
            } else {
              ux = dx / dist;
              uy = dy / dist;
            }
            tx = ux * pushDist * falloff;
            ty = uy * pushDist * falloff;
            tRotRad = (ux * hoverTiltRad - uy * (hoverTiltRad * 0.55)) * falloff;
            tAmount = falloff;
          }
        }

        const curMag = Math.hypot(hs.ox, hs.oy);
        const tgtMag = Math.hypot(tx, ty);
        const k = tgtMag >= curMag ? openAlpha : closeAlpha;
        hs.ox += (tx - hs.ox) * k;
        hs.oy += (ty - hs.oy) * k;
        hs.rotRad += (tRotRad - hs.rotRad) * k;
        hs.amount += (tAmount - hs.amount) * k;

        if (Math.abs(hs.ox) > 0.15 || Math.abs(hs.oy) > 0.15 || Math.abs(hs.rotRad) > 0.001 || hs.amount > 0.002) {
          groupActive = true;
          anyActive = true;
        } else {
          hs.ox = 0;
          hs.oy = 0;
          hs.rotRad = 0;
          hs.amount = 0;
        }
      }

      if (groupActive) {
        state.partingGroupIds.add(group.id);
      } else {
        state.partingGroupIds.delete(group.id);
      }
    }

    if (!anyActive && !hw) {
      state.solvedHoverAnimating = false;
      state.solvedHoverLastTime = 0;
    } else {
      state.solvedHoverAnimating = anyActive || Boolean(hw);
    }
  }

  function applyGroup3DLift(targetCtx, group, scaleX, scaleY) {
    if (scaleX === 1 && scaleY === 1) return;
    const lb = group.localBounds;
    const lCx = (lb.minX + lb.maxX) / 2;
    const lCy = (lb.minY + lb.maxY) / 2;
    targetCtx.translate(lCx, lCy);
    targetCtx.scale(scaleX, scaleY);
    targetCtx.translate(-lCx, -lCy);
  }

  function render(now) {
    requestAnimationFrame(render);

    if (state.scatterAnims.length) {
      const activeScatter = [];
      for (let i = 0; i < state.scatterAnims.length; i++) {
        const anim = state.scatterAnims[i];
        if (now - anim.startTime < anim.duration) {
          activeScatter.push(anim);
        }
      }
      state.scatterAnims = activeScatter;
    }

    if (!state.solved && state.isMiddleParting && state.groups.length) {
      stepMiddleBrushPhysics(now);
    }

    if (state.solved && !state.winCelebration && state.groups.length && (state.solvedHoverAnimating || state.solvedHoverWorld)) {
      updatePiecePartStates(now);
    }

    const hasAnimations = state.snapFlashes.length > 0 || state.winCelebration !== null || state.scatterAnims.length > 0 || state.solvedHoverAnimating || state.isMiddleParting;
    if (!state.needsRender && !hasAnimations) return;
    state.needsRender = false;

    let celT = 0;
    let celActiveSpread = false;
    let celGlowAlpha = 0;
    const cel = state.winCelebration;
    if (cel) {
      const elapsed = now - cel.startTime;
      if (elapsed >= cel.duration) {
        if (!cel.camSettled && cel.targetCam) {
          state.camera.x = cel.targetCam.x;
          state.camera.y = cel.targetCam.y;
          state.camera.zoom = cel.targetCam.zoom;
          updateZoomLabel();
        }
        state.winCelebration = null;
      } else {
        if (!cel.camSettled && cel.targetCam) {
          const camT = Math.min(1, elapsed / 300);
          const camEase = 1 - Math.pow(1 - camT, 3);
          state.camera.x = cel.startCam.x + (cel.targetCam.x - cel.startCam.x) * camEase;
          state.camera.y = cel.startCam.y + (cel.targetCam.y - cel.startCam.y) * camEase;
          state.camera.zoom = cel.startCam.zoom + (cel.targetCam.zoom - cel.startCam.zoom) * camEase;
          updateZoomLabel();
          if (camT >= 1) {
            cel.camSettled = true;
          }
        }
        celT = Math.max(0, Math.min(1, elapsed / cel.duration));
        if (celT < 0.90) {
          celActiveSpread = true;
        } else {
          celGlowAlpha = Math.sin(((celT - 0.90) / 0.10) * Math.PI) * 0.85;
        }
      }
    }

    const viewW = boardContainer.clientWidth;
    const viewH = boardContainer.clientHeight;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);

    drawBackgroundDots(viewW, viewH);

    if (!state.puzzle || !state.sourceCanvas) {
      ctx.restore();
      return;
    }

    ctx.translate(state.camera.x, state.camera.y);
    ctx.scale(state.camera.zoom, state.camera.zoom);

    const invZoom = 1 / state.camera.zoom;
    const viewPad = 24 * invZoom;
    const viewMinX = -state.camera.x * invZoom - viewPad;
    const viewMinY = -state.camera.y * invZoom - viewPad;
    const viewMaxX = (viewW - state.camera.x) * invZoom + viewPad;
    const viewMaxY = (viewH - state.camera.y) * invZoom + viewPad;

    const srcScale = state.imageScale;
    const srcW = state.sourceCanvas.width;
    const srcH = state.sourceCanvas.height;
    const piecesById = state.puzzle.pieces;
    const pieceScreenSize = state.puzzle.avgCellSize * state.camera.zoom;
    const detailedEdges = pieceScreenSize >= 20;
    const showInternalSeams = pieceScreenSize >= 12;
    const boardCx = state.puzzle.boardW / 2;
    const boardCy = state.puzzle.boardH / 2;
    let scatterMap = null;
    if (state.scatterAnims.length) {
      scatterMap = new Map();
      for (let si = 0; si < state.scatterAnims.length; si++) {
        scatterMap.set(state.scatterAnims[si].group.id, state.scatterAnims[si]);
      }
    }

    for (let gi = 0; gi < state.groups.length; gi++) {
      const group = state.groups[gi];
      const isCelebratingGroup = Boolean(state.winCelebration && state.groups.length === 1 && gi === 0);
      const scatterAnim = scatterMap ? scatterMap.get(group.id) : null;
      let drawX = group.x;
      let drawY = group.y;
      let drawAngleDeg = group.angleDeg;
      let scatterLift = 0;
      let scatterScaleX = 1;
      let scatterScaleY = 1;
      if (scatterAnim) {
        const pose = evalScatterAnimPose(scatterAnim, now);
        drawX = pose.x;
        drawY = pose.y;
        drawAngleDeg = pose.angleDeg;
        scatterLift = pose.lift;
        scatterScaleX = pose.scaleX;
        scatterScaleY = pose.scaleY;
      }

      const wb = getGroupWorldBounds(group);
      if (
        !isCelebratingGroup &&
        !scatterAnim &&
        (wb.maxX < viewMinX ||
        wb.minX > viewMaxX ||
        wb.maxY < viewMinY ||
        wb.minY > viewMaxY)
      ) {
        continue;
      }

      const isDragged = group === state.dragGroup;
      // Map viewport world AABB into group-local bounds for fast piece culling
      const localViewBox = getRotatedBounds(
        {
          minX: viewMinX - drawX,
          minY: viewMinY - drawY,
          maxX: viewMaxX - drawX,
          maxY: viewMaxY - drawY
        },
        -drawAngleDeg
      );
      const isHoverPartingGroup = Boolean(
        !isCelebratingGroup &&
        !scatterAnim &&
        !state.winCelebration &&
        state.solvedHoverStates &&
        state.partingGroupIds.has(group.id)
      );
      const invCullScale = (isCelebratingGroup && celActiveSpread && cel) ? (1 / (1 + cel.maxExpand * 1.35)) : 1;
      const hoverCullPad = isHoverPartingGroup ? Math.max(40, (state.puzzle.avgCellSize || 80) * 0.55) : 0;
      const gMinX = boardCx + (localViewBox.minX - boardCx) * invCullScale - hoverCullPad;
      const gMinY = boardCy + (localViewBox.minY - boardCy) * invCullScale - hoverCullPad;
      const gMaxX = boardCx + (localViewBox.maxX - boardCx) * invCullScale + hoverCullPad;
      const gMaxY = boardCy + (localViewBox.maxY - boardCy) * invCullScale + hoverCullPad;

      // Collect only pieces visible inside the viewport
      const visiblePieces = [];
      for (let pi = 0; pi < group.pieces.length; pi++) {
        const piece = group.pieces[pi];
        const b = piece.bbox;
        if (b.x + b.w < gMinX || b.x > gMaxX || b.y + b.h < gMinY || b.y > gMaxY) {
          continue;
        }
        visiblePieces.push(piece);
      }
      if (!visiblePieces.length) continue;

      const angleRad = drawAngleDeg * (Math.PI / 180);
      const isCelebrationSpread = isCelebratingGroup && celActiveSpread && cel && cel.pieceSeeds;
      const isExpanded = isCelebrationSpread || isHoverPartingGroup;
      let pieceTransforms = null;
      if (isCelebrationSpread) {
        pieceTransforms = new Array(visiblePieces.length);
        for (let pi = 0; pi < visiblePieces.length; pi++) {
          const piece = visiblePieces[pi];
          pieceTransforms[pi] = evalPieceCelebration(
            piece,
            cel.pieceSeeds[piece.id],
            celT,
            cel.maxExpand,
            boardCx,
            boardCy
          );
        }
      } else if (isHoverPartingGroup) {
        pieceTransforms = new Array(visiblePieces.length);
        for (let pi = 0; pi < visiblePieces.length; pi++) {
          pieceTransforms[pi] = state.solvedHoverStates[visiblePieces[pi].id];
        }
      }

      // 1. Fast drop shadow pass in consistent world down-right direction
      if (isDragged || isExpanded || scatterLift > 0.001 || pieceScreenSize >= 10) {
        const shadowDx = isDragged ? 6 : (isExpanded ? 3.4 : (2.2 + 10 * scatterLift));
        const shadowDy = isDragged ? 10 : (isExpanded ? 5.2 : (3.4 + 15 * scatterLift));
        ctx.save();
        ctx.translate(drawX + shadowDx, drawY + shadowDy);
        if (angleRad !== 0) ctx.rotate(angleRad);
        if (scatterLift > 0.001) applyGroup3DLift(ctx, group, scatterScaleX, scatterScaleY);
        const shadowAlpha = isDragged ? 0.42 : (isExpanded ? 0.30 : (0.25 + 0.14 * scatterLift));
        ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
        for (let pi = 0; pi < visiblePieces.length; pi++) {
          const piece = visiblePieces[pi];
          if (isExpanded) {
            const xf = pieceTransforms[pi];
            ctx.save();
            if (xf.amount > 0.0005) applyPieceCelebrationTransform(ctx, piece, xf);
            ctx.fill(piece.path);
            ctx.restore();
          } else {
            ctx.fill(piece.path);
          }
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(drawX, drawY);
      if (angleRad !== 0) ctx.rotate(angleRad);
      if (scatterLift > 0.001) applyGroup3DLift(ctx, group, scatterScaleX, scatterScaleY);

      // 2. Clipped image fill pass
      for (let pi = 0; pi < visiblePieces.length; pi++) {
        const piece = visiblePieces[pi];
        ctx.save();
        if (isExpanded) {
          const xf = pieceTransforms[pi];
          if (xf.amount > 0.0005) applyPieceCelebrationTransform(ctx, piece, xf);
        }
        ctx.clip(piece.path);

        // Expand blit rect slightly by 1.5px to avoid subpixel edge gaps
        const pad = 1.5;
        const bx = Math.max(0, piece.bbox.x - pad);
        const by = Math.max(0, piece.bbox.y - pad);
        const br = Math.min(state.puzzle.boardW, piece.bbox.x + piece.bbox.w + pad);
        const bb = Math.min(state.puzzle.boardH, piece.bbox.y + piece.bbox.h + pad);
        const bw = br - bx;
        const bh = bb - by;

        if (bw > 0 && bh > 0) {
          const sx = Math.max(0, bx * srcScale);
          const sy = Math.max(0, by * srcScale);
          const sw = Math.min(srcW - sx, bw * srcScale);
          const sh = Math.min(srcH - sy, bh * srcScale);

          ctx.drawImage(state.sourceCanvas, sx, sy, sw, sh, bx, by, bw, bh);
        }
        ctx.restore();
      }

      // 3. Edge outlines & bevels
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (isExpanded) {
        for (let pi = 0; pi < visiblePieces.length; pi++) {
          const piece = visiblePieces[pi];
          const xf = pieceTransforms[pi];
          const sepAlpha = Math.min(1, xf.amount / 0.12);
          ctx.save();
          if (xf.amount > 0.0005) applyPieceCelebrationTransform(ctx, piece, xf);
          for (let s = 0; s < piece.sides.length; s++) {
            const side = piece.sides[s];
            const isConnected = side.neighborId >= 0 && piecesById[side.neighborId].group === group;
            if (isConnected && sepAlpha <= 0.01) {
              if (showInternalSeams && piece.id < side.neighborId) {
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
                ctx.lineWidth = Math.max(0.5, 0.7 * invZoom);
                ctx.stroke(side.edgePath);
              }
              continue;
            }
            const edgeFade = isConnected ? sepAlpha : 1;
            if (detailedEdges) {
              ctx.strokeStyle = `rgba(255, 255, 255, ${0.32 * edgeFade})`;
              ctx.lineWidth = Math.max(1.2, 2.0 * invZoom);
              ctx.stroke(side.edgePath);
            }
            ctx.strokeStyle = `rgba(0, 0, 0, ${0.52 * edgeFade})`;
            ctx.lineWidth = Math.max(0.8, 1.0 * invZoom);
            ctx.stroke(side.edgePath);
          }
          ctx.restore();
        }
      } else {
        for (let pi = 0; pi < visiblePieces.length; pi++) {
          const piece = visiblePieces[pi];
          for (let s = 0; s < piece.sides.length; s++) {
            const side = piece.sides[s];
            const isConnected = side.neighborId >= 0 && piecesById[side.neighborId].group === group;

            if (isConnected) {
              if (showInternalSeams && piece.id < side.neighborId) {
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
                ctx.lineWidth = Math.max(0.5, 0.7 * invZoom);
                ctx.stroke(side.edgePath);
              }
              if (celGlowAlpha > 0 && piece.id < side.neighborId) {
                ctx.strokeStyle = `rgba(110, 231, 183, ${celGlowAlpha * 0.65})`;
                ctx.lineWidth = Math.max(1.8, 2.8 * invZoom);
                ctx.stroke(side.edgePath);
              }
            } else {
              if (detailedEdges || isDragged) {
                ctx.strokeStyle = isDragged ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.25)';
                ctx.lineWidth = Math.max(1.2, 2.0 * invZoom);
                ctx.stroke(side.edgePath);
              }

              ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
              ctx.lineWidth = Math.max(0.8, 1.0 * invZoom);
              ctx.stroke(side.edgePath);

              if (celGlowAlpha > 0) {
                ctx.strokeStyle = `rgba(250, 204, 21, ${celGlowAlpha * 0.85})`;
                ctx.lineWidth = Math.max(2.5, 4.0 * invZoom);
                ctx.stroke(side.edgePath);
              }
            }
          }
        }
      }

      ctx.restore();
    }

    // 4. Snap flash animations along newly merged seams
    const remainingFlashes = [];
    for (let fi = 0; fi < state.snapFlashes.length; fi++) {
      const flash = state.snapFlashes[fi];
      const elapsed = now - flash.startTime;
      if (elapsed >= flash.duration) continue;

      const t = elapsed / flash.duration;
      const alpha = (1 - t) * 0.9;

      ctx.save();
      ctx.translate(flash.group.x, flash.group.y);
      if (flash.group.angleDeg) ctx.rotate(flash.group.angleDeg * (Math.PI / 180));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(110, 231, 183, ${alpha})`;
      ctx.lineWidth = Math.max(2.5, (5 - t * 2.5) * invZoom);
      for (let si = 0; si < flash.sides.length; si++) {
        ctx.stroke(flash.sides[si].edgePath);
      }
      ctx.restore();

      remainingFlashes.push(flash);
    }
    state.snapFlashes = remainingFlashes;

    ctx.restore();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveGameNow();
    }
  });
  window.addEventListener('pagehide', saveGameNow);
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  loadStoredOptions();
  restoreSavedGame();
  requestAnimationFrame(render);
})(window);
