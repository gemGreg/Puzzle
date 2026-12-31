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
  const btnShuffle = document.getElementById('btn-shuffle');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const zoomLabel = document.getElementById('zoom-label');
  const zoomDock = document.getElementById('zoom-dock');
  const btnWheelZoomLock = document.getElementById('btn-wheel-zoom-lock');
  const btnMobilePreview = document.getElementById('btn-mobile-preview');
  const zoomSliderWrap = document.getElementById('zoom-slider-wrap');
  const verticalZoomSlider = document.getElementById('vertical-zoom-slider');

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
  const optFlipEnabled = document.getElementById('opt-flip-enabled');
  const optPhysics3D = document.getElementById('opt-physics-3d');
  const optSnapOnRotate = document.getElementById('opt-snap-on-rotate');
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
  const SNAP_ON_ROTATE_STORAGE_KEY = 'puzzle_snap_on_rotate_v1';
  const BOARD_THEME_STORAGE_KEY = 'puzzle_board_theme_v2';
  const LANGUAGE_STORAGE_KEY = 'puzzle_language';
  const FLIP_ENABLED_STORAGE_KEY = 'puzzle_flip_enabled';
  const PHYSICS_3D_STORAGE_KEY = 'puzzle_physics_3d_v1';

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
    wheelZoomEnabled: false,
    flipEnabled: true,
    physics3DEnabled: true,
    snapOnRotate: false,
    wheelCooldownMs: DEFAULT_WHEEL_COOLDOWN_MS,
    snapMode: DEFAULT_SNAP_MODE,
    boardTheme: DEFAULT_BOARD_THEME,
    backingStyle: null,
    groups: [],              // Array of { id, x, y, angleDeg, zIndex, faceDown, pieces, localBounds }
    maxZ: 1,
    nextGroupId: 1,
    camera: { x: 0, y: 0, zoom: 1 },
    dragGroup: null,
    dragPointerId: -1,
    touchRotatePointerId: -1,
    touchRotateLastAngle: 0,
    dragOffset: { x: 0, y: 0 },
    dragStartScreen: { x: 0, y: 0 },
    dragMovedPx: 0,
    dragPrevWorld: null,
    dragPrevTime: 0,
    dragPickupTime: 0,
    dragOrigZ: 0,
    dragHeightW: 0,
    dragHeightLastTime: 0,
    lastCoverPruneAt: 0,
    dragWorldVel: { x: 0, y: 0 },
    dragCoverGroups: [],     // Groups originally on top of dragGroup that still overlap it
    isPanning: false,
    panButton: -1,
    panPointerId: -1,
    panLast: { x: 0, y: 0 },
    isPinching: false,
    pinchLastDist: 0,
    pinchLastMid: null,
    isViewTilting: false,
    viewTiltLast: { x: 0, y: 0 },
    viewTilt: { pitch: 0, yaw: 0, targetPitch: 0, targetYaw: 0, lastTime: 0 },
    light: { dirX: 0.62, dirY: 0.92 },
    isMiddleParting: false,
    middleBrushWorld: null,  // { x, y } world cursor position while MMB is held during gameplay
    middleBrushLastTime: 0,
    lastPieceRotateWheelAt: -Infinity,
    wheelRotateGroup: null,
    wheelRotateTimer: null,
    lastSnapMergeAt: -Infinity,
    snapFlashes: [],         // [{ group, sides, startTime, duration }]
    scatterAnims: [],        // Active rigid-body pickup/tilt physics bodies
    scatterLastTime: 0,
    flipAnims: [],           // [{ group, fromFaceDown, toFaceDown, startTime, duration, axisAngleRad }]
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
    stackDirty: true,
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
      if (previewBox.classList.contains('mobile-half-preview')) {
        applyMobileHalfPreviewSize();
      } else {
        applyPreviewSize(state.previewWidth, state.previewHeight);
      }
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
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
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
    sCtx.fillStyle = '#000000';
    sCtx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(img, 0, 0, srcCanvas.width, srcCanvas.height);
    return { srcCanvas, targetSrcScale };
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) {
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
      } else if (max === gn) {
        h = (bn - rn) / d + 2;
      } else {
        h = (rn - gn) / d + 4;
      }
      h /= 6;
    }
    return { h: h * 360, s, l };
  }

  function computeBackingStyle(srcCanvas) {
    let avgR = 90;
    let avgG = 110;
    let avgB = 130;
    try {
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = 24;
      sampleCanvas.height = 24;
      const sampleCtx = sampleCanvas.getContext('2d');
      sampleCtx.drawImage(srcCanvas, 0, 0, 24, 24);
      const data = sampleCtx.getImageData(0, 0, 24, 24).data;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 20) {
          sumR += data[i];
          sumG += data[i + 1];
          sumB += data[i + 2];
          count++;
        }
      }
      if (count > 0) {
        avgR = sumR / count;
        avgG = sumG / count;
        avgB = sumB / count;
      }
    } catch (_) {}

    const hsl = rgbToHsl(avgR, avgG, avgB);
    let backH;
    let backS;
    if (hsl.s < 0.14) {
      // Grayscale/neutral photos get a distinct saturated terracotta or slate-teal back
      backH = avgR >= avgB ? 194 : 26;
      backS = 0.50;
    } else {
      backH = (hsl.h + 180) % 360;
      backS = Math.max(0.45, Math.min(0.68, 0.58 - hsl.s * 0.10));
    }

    const backL = hsl.l < 0.46
      ? Math.min(0.75, Math.max(0.60, hsl.l + 0.36))
      : Math.max(0.28, Math.min(0.44, hsl.l - 0.30));

    const baseColor = `hsl(${Math.round(backH)}, ${Math.round(backS * 100)}%, ${Math.round(backL * 100)}%)`;
    const innerRim = backL > 0.52 ? 'rgba(0, 0, 0, 0.18)' : 'rgba(255, 255, 255, 0.20)';

    let pattern = null;
    try {
      const patCanvas = document.createElement('canvas');
      patCanvas.width = 16;
      patCanvas.height = 16;
      const patCtx = patCanvas.getContext('2d');
      patCtx.fillStyle = baseColor;
      patCtx.fillRect(0, 0, 16, 16);
      patCtx.strokeStyle = backL > 0.52 ? 'rgba(0, 0, 0, 0.055)' : 'rgba(255, 255, 255, 0.065)';
      patCtx.lineWidth = 1;
      patCtx.beginPath();
      patCtx.moveTo(-4, 16);
      patCtx.lineTo(16, -4);
      patCtx.moveTo(0, 20);
      patCtx.lineTo(20, 0);
      patCtx.stroke();
      patCtx.fillStyle = backL > 0.52 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)';
      patCtx.fillRect(3, 4, 2, 2);
      patCtx.fillRect(11, 12, 2, 2);
      pattern = ctx.createPattern(patCanvas, 'repeat');
    } catch (_) {}

    return { baseColor, pattern, innerRim };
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
    if (zoomDock) zoomDock.hidden = true;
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
    state.backingStyle = computeBackingStyle(pending.srcCanvas);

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
    if (zoomDock) zoomDock.hidden = false;
    btnNewGame.disabled = false;
    btnPreview.disabled = false;
    btnPreviewGrid.disabled = false;
    btnCenter.disabled = false;
    btnShuffle.disabled = false;
    btnZoomIn.disabled = false;
    btnZoomOut.disabled = false;

    previewImg.src = state.imageDataUrl;
    if (window.innerWidth <= 768) {
      previewBox.hidden = true;
      previewBox.classList.remove('mobile-half-preview');
    } else {
      previewBox.hidden = false;
      previewBox.classList.remove('mobile-half-preview');
      if (state.previewCustomSized) {
        applyPreviewSize(state.previewWidth, state.previewHeight);
      } else {
        const initial = computeInitialPreviewSize(state.sourceImage, 240);
        applyPreviewSize(initial.width, initial.height);
      }
    }
    syncPreviewButtons();

    state.puzzle = puzzle;
    state.serializedPuzzle = PuzzleGeometry.serializePuzzle(puzzle);
    state.rotationEnabled = welcomeToggleRotation.checked;
    state.groups = [];
    state.maxZ = 1;
    state.nextGroupId = 1;
    state.dragGroup = null;
    state.dragCoverGroups = [];
    state.snapFlashes = [];
    state.scatterAnims = [];
    state.scatterLastTime = 0;
    state.flipAnims = [];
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
    if (zoomDock && state.puzzle) zoomDock.hidden = false;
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
    state.backingStyle = computeBackingStyle(srcCanvas);

    const puzzle = PuzzleGeometry.generatePuzzle(boardW, boardH, targetPieces);
    state.puzzle = puzzle;
    state.serializedPuzzle = PuzzleGeometry.serializePuzzle(puzzle);
    state.rotationEnabled = welcomeToggleRotation.checked;
    state.groups = [];
    state.maxZ = 1;
    state.nextGroupId = 1;
    state.dragGroup = null;
    state.dragCoverGroups = [];
    state.snapFlashes = [];
    state.scatterAnims = [];
    state.scatterLastTime = 0;
    state.flipAnims = [];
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
        faceDown: state.flipEnabled ? (Math.random() < 0.40) : false,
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
    state.stackDirty = true;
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
      angularDistanceDeg(group.angleDeg, 0) < 1.5
    );
  }

  function ensureGroupTrig(group) {
    const deg = group.angleDeg || 0;
    if (group._trigAngle !== deg) {
      const rad = deg * (Math.PI / 180);
      group._cos = Math.cos(rad);
      group._sin = Math.sin(rad);
      group._trigAngle = deg;
    }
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
    ensureGroupTrig(group);
    const c = group._cos;
    const s = group._sin;
    return {
      x: group.x + c * lx - s * ly,
      y: group.y + s * lx + c * ly
    };
  }

  function worldToGroupLocal(group, wx, wy) {
    ensureGroupTrig(group);
    const dx = wx - group.x;
    const dy = wy - group.y;
    const c = group._cos;
    const s = group._sin;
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
    const pLen = group.pieces.length;
    if (
      group._wb &&
      group._wbX === group.x &&
      group._wbY === group.y &&
      group._wbAngle === group.angleDeg &&
      group._wbCount === pLen
    ) {
      return group._wb;
    }
    ensureGroupTrig(group);
    const c = group._cos;
    const s = group._sin;
    const lb = group.localBounds;
    const x1 = c * lb.minX - s * lb.minY;
    const y1 = s * lb.minX + c * lb.minY;
    const x2 = c * lb.maxX - s * lb.minY;
    const y2 = s * lb.maxX + c * lb.minY;
    const x3 = c * lb.maxX - s * lb.maxY;
    const y3 = s * lb.maxX + c * lb.maxY;
    const x4 = c * lb.minX - s * lb.maxY;
    const y4 = s * lb.minX + c * lb.maxY;
    const wb = group._wb || { minX: 0, minY: 0, maxX: 0, maxY: 0 };
    wb.minX = group.x + Math.min(x1, x2, x3, x4);
    wb.minY = group.y + Math.min(y1, y2, y3, y4);
    wb.maxX = group.x + Math.max(x1, x2, x3, x4);
    wb.maxY = group.y + Math.max(y1, y2, y3, y4);
    group._wb = wb;
    group._wbX = group.x;
    group._wbY = group.y;
    group._wbAngle = group.angleDeg;
    group._wbCount = pLen;
    return wb;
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
    state.stackDirty = true;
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

  const BASE_REST_PITCH = 0;

  function getRestViewPitch() {
    return (state.puzzle && !state.solved) ? BASE_REST_PITCH : 0;
  }

  function isViewTilted() {
    const vt = state.viewTilt;
    const restPitch = getRestViewPitch();
    return state.isViewTilting || Math.abs(vt.pitch - restPitch) > 0.01 || Math.abs(vt.yaw) > 0.01;
  }

  function resetViewTiltImmediate() {
    const restPitch = getRestViewPitch();
    state.isViewTilting = false;
    state.viewTilt.pitch = restPitch;
    state.viewTilt.yaw = 0;
    state.viewTilt.targetPitch = restPitch;
    state.viewTilt.targetYaw = 0;
    state.viewTilt.lastTime = 0;
  }

  function getViewPerspectiveDist(viewH) {
    return Math.max(760, (viewH || 800) * 1.45);
  }

  const CARD_WALL_PALETTE_FRONT = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    const r = Math.round(64 + t * 72);
    const g = Math.round(50 + t * 58);
    const b = Math.round(37 + t * 47);
    return `rgb(${r}, ${g}, ${b})`;
  });
  const CARD_WALL_PALETTE_BACK = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    const r = Math.round(52 + t * 52);
    const g = Math.round(45 + t * 45);
    const b = Math.round(39 + t * 39);
    return `rgb(${r}, ${g}, ${b})`;
  });

  function sampleCubicPoint(c, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    return {
      x: mt2 * mt * c.start.x + 3 * mt2 * t * c.cp1.x + 3 * mt * t2 * c.cp2.x + t2 * t * c.end.x,
      y: mt2 * mt * c.start.y + 3 * mt2 * t * c.cp1.y + 3 * mt * t2 * c.cp2.y + t2 * t * c.end.y
    };
  }

  function getPieceWallEdges(piece) {
    if (piece._wallEdges) return piece._wallEdges;
    const edges = [];
    for (let s = 0; s < piece.sides.length; s++) {
      const side = piece.sides[s];
      const segs = [];
      const cubics = side.cubics;
      const stepsPerCubic = cubics.length <= 1 ? 1 : 4;
      for (let ci = 0; ci < cubics.length; ci++) {
        const c = cubics[ci];
        let prev = c.start;
        for (let st = 1; st <= stepsPerCubic; st++) {
          const cur = st === stepsPerCubic ? c.end : sampleCubicPoint(c, st / stepsPerCubic);
          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          const len = Math.hypot(dx, dy);
          if (len > 0.25) {
            segs.push({
              x0: prev.x,
              y0: prev.y,
              x1: cur.x,
              y1: cur.y,
              nx: dy / len,
              ny: -dx / len
            });
          }
          prev = cur;
        }
      }
      edges.push({ neighborId: side.neighborId, segs });
    }
    piece._wallEdges = edges;
    return edges;
  }

  function getGroupUnifiedPath(group) {
    if (!group || !group.pieces.length) return null;
    if (group.pieces.length === 1) return group.pieces[0].path;
    if (group._unifiedPath && group._unifiedCount === group.pieces.length) {
      return group._unifiedPath;
    }
    const combined = new Path2D();
    for (let i = 0; i < group.pieces.length; i++) {
      combined.addPath(group.pieces[i].path);
    }
    group._unifiedPath = combined;
    group._unifiedCount = group.pieces.length;
    return combined;
  }

  function getGroupOutlinePaths(group, piecesById) {
    if (!group || !group.pieces.length) return null;
    const pLen = group.pieces.length;
    if (group._outlinePaths && group._outlineCount === pLen) {
      return group._outlinePaths;
    }
    const outerPath = new Path2D();
    const innerPath = new Path2D();
    let hasInner = false;
    for (let i = 0; i < pLen; i++) {
      const piece = group.pieces[i];
      for (let s = 0; s < piece.sides.length; s++) {
        const side = piece.sides[s];
        const isConnected = side.neighborId >= 0 && piecesById[side.neighborId].group === group;
        if (isConnected) {
          if (piece.id < side.neighborId) {
            innerPath.addPath(side.edgePath);
            hasInner = true;
          }
        } else {
          outerPath.addPath(side.edgePath);
        }
      }
    }
    const res = { outerPath, innerPath: hasInner ? innerPath : null };
    group._outlinePaths = res;
    group._outlineCount = pLen;
    return res;
  }

  const PIECE_ATLAS_SIZE = 2048;
  const pieceAtlasPages = [];
  let pieceAtlasSource = null;
  let pieceAtlasPuzzle = null;
  let pieceAtlasScale = 1;

  function resetPieceAtlas() {
    pieceAtlasPages.length = 0;
    pieceAtlasSource = null;
    pieceAtlasPuzzle = null;
  }

  function getPieceSprite(piece) {
    if (!state.sourceCanvas || !state.puzzle) return null;
    if (pieceAtlasSource !== state.sourceCanvas || pieceAtlasPuzzle !== state.puzzle) {
      pieceAtlasPages.length = 0;
      pieceAtlasSource = state.sourceCanvas;
      pieceAtlasPuzzle = state.puzzle;
      const avgCell = state.puzzle.avgCellSize || 80;
      const maxScale = Math.max(1, 200 / Math.max(24, avgCell));
      pieceAtlasScale = Math.min(2, Math.max(1, Math.min(state.imageScale || 1, maxScale)));
    }
    if (piece._sprite && piece._spriteSource === state.sourceCanvas) {
      return piece._sprite;
    }

    const s = pieceAtlasScale;
    const pad = 1.5;
    const bx = piece.bbox.x - pad;
    const by = piece.bbox.y - pad;
    const bw = piece.bbox.w + pad * 2;
    const bh = piece.bbox.h + pad * 2;
    const pw = Math.ceil(bw * s);
    const ph = Math.ceil(bh * s);
    if (pw <= 0 || ph <= 0 || pw > PIECE_ATLAS_SIZE - 4 || ph > PIECE_ATLAS_SIZE - 4) {
      return null;
    }

    const slotW = pw + 2;
    const slotH = ph + 2;
    let page = pieceAtlasPages.length ? pieceAtlasPages[pieceAtlasPages.length - 1] : null;
    if (!page || (page.curX + slotW > PIECE_ATLAS_SIZE && page.curY + page.rowH + slotH > PIECE_ATLAS_SIZE)) {
      const c = document.createElement('canvas');
      c.width = PIECE_ATLAS_SIZE;
      c.height = PIECE_ATLAS_SIZE;
      page = { canvas: c, ctx: c.getContext('2d'), curX: 1, curY: 1, rowH: 0 };
      pieceAtlasPages.push(page);
    } else if (page.curX + slotW > PIECE_ATLAS_SIZE) {
      page.curX = 1;
      page.curY += page.rowH + 1;
      page.rowH = 0;
    }

    const ax = page.curX;
    const ay = page.curY;
    page.curX += slotW;
    if (slotH > page.rowH) page.rowH = slotH;

    const pCtx = page.ctx;
    const srcScale = state.imageScale;
    const srcW = state.sourceCanvas.width;
    const srcH = state.sourceCanvas.height;
    const clampBx = Math.max(0, bx);
    const clampBy = Math.max(0, by);
    const clampBr = Math.min(state.puzzle.boardW, bx + bw);
    const clampBb = Math.min(state.puzzle.boardH, by + bh);
    const clampBw = clampBr - clampBx;
    const clampBh = clampBb - clampBy;

    pCtx.save();
    pCtx.translate(ax - bx * s, ay - by * s);
    pCtx.scale(s, s);
    pCtx.clip(piece.path);
    if (clampBw > 0 && clampBh > 0) {
      const sx = Math.max(0, clampBx * srcScale);
      const sy = Math.max(0, clampBy * srcScale);
      const sw = Math.min(srcW - sx, clampBw * srcScale);
      const sh = Math.min(srcH - sy, clampBh * srcScale);
      if (sw > 0 && sh > 0) {
        pCtx.drawImage(state.sourceCanvas, sx, sy, sw, sh, clampBx, clampBy, clampBw, clampBh);
      }
    }
    pCtx.restore();

    const sprite = {
      canvas: page.canvas,
      sx: ax,
      sy: ay,
      sw: pw,
      sh: ph,
      dx: bx,
      dy: by,
      dw: pw / s,
      dh: ph / s
    };
    piece._sprite = sprite;
    piece._spriteSource = state.sourceCanvas;
    return sprite;
  }

  // Exact perspective info (unclamped depth) for culling & tessellation decisions
  function getPerspInfoAt(wx, wy, hWorld, viewW, viewH) {
    const pitch = state.viewTilt.pitch;
    const yaw = state.viewTilt.yaw;
    const zoom = state.camera.zoom;
    const halfW = viewW * 0.5;
    const halfH = viewH * 0.5;
    const D = getViewPerspectiveDist(viewH);
    const px0 = wx * zoom + state.camera.x - halfW;
    const py0 = wy * zoom + state.camera.y - halfH;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const rx = px0 * cosY - py0 * sinY;
    const ry = px0 * sinY + py0 * cosY;
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const zw = hWorld * zoom;
    const dist = D - ry * sinP - zw * cosP;
    const persp = D / Math.max(D * 0.16, dist);
    return {
      x: halfW + rx * persp,
      y: halfH + (ry * cosP - zw * sinP) * persp,
      persp,
      dist,
      D
    };
  }

  function worldToTiltedScreen(wx, wy, viewW, viewH, hWorld = 0) {
    const sx0 = wx * state.camera.zoom + state.camera.x;
    const sy0 = wy * state.camera.zoom + state.camera.y;
    const pitch = state.viewTilt.pitch;
    const yaw = state.viewTilt.yaw;
    if (pitch <= 0.0004 && Math.abs(yaw) <= 0.0004 && Math.abs(hWorld) <= 0.0001) {
      return { x: sx0, y: sy0 };
    }
    const halfW = viewW * 0.5;
    const halfH = viewH * 0.5;
    const cx = sx0 - halfW;
    const cy = sy0 - halfH;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const rx = cx * cosY - cy * sinY;
    const ry = cx * sinY + cy * cosY;
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const zw = hWorld * state.camera.zoom;
    const D = getViewPerspectiveDist(viewH);
    const dist = Math.max(D * 0.16, D - ry * sinP - zw * cosP);
    const persp = D / dist;
    return {
      x: halfW + rx * persp,
      y: halfH + (ry * cosP - zw * sinP) * persp
    };
  }

  function applyPerspectivePlane(
    targetCtx,
    viewW,
    viewH,
    cxW,
    cyW,
    gx,
    gy,
    gAngleRad,
    sXw,
    sYw,
    hCWorld,
    gObj,
    gScatter,
    gFlip,
    gHas3D,
    preMat = null
  ) {
    const pitch = state.viewTilt.pitch;
    const yaw = state.viewTilt.yaw;
    const zoom = state.camera.zoom;
    const halfW = viewW * 0.5;
    const halfH = viewH * 0.5;
    const D = getViewPerspectiveDist(viewH);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const px0 = cxW * zoom + state.camera.x - halfW;
    const py0 = cyW * zoom + state.camera.y - halfH;
    const rx = px0 * cosY - py0 * sinY;
    const ry = px0 * sinY + py0 * cosY;
    const zw = hCWorld * zoom;
    const dist = Math.max(D * 0.16, D - ry * sinP - zw * cosP);
    const persp = D / dist;
    const sxRel = rx * persp;
    const syRel = (ry * cosP - zw * sinP) * persp;

    const drxDx = zoom * cosY;
    const dryDx = zoom * sinY;
    const dzwDx = zoom * sXw;
    const dvyDx = dryDx * cosP - dzwDx * sinP;
    const ddistDx = -dryDx * sinP - dzwDx * cosP;
    const a = persp * drxDx - (sxRel / dist) * ddistDx;
    const b = persp * dvyDx - (syRel / dist) * ddistDx;

    const drxDy = -zoom * sinY;
    const dryDy = zoom * cosY;
    const dzwDy = zoom * sYw;
    const dvyDy = dryDy * cosP - dzwDy * sinP;
    const ddistDy = -dryDy * sinP - dzwDy * cosP;
    const c = persp * drxDy - (sxRel / dist) * ddistDy;
    const d = persp * dvyDy - (syRel / dist) * ddistDy;

    targetCtx.translate(halfW + sxRel, halfH + syRel);
    targetCtx.transform(a, b, c, d, 0, 0);
    if (preMat) {
      targetCtx.transform(preMat[0], preMat[1], preMat[2], preMat[3], 0, 0);
    }
    targetCtx.translate(gx - cxW, gy - cyW);
    if (gAngleRad !== 0) targetCtx.rotate(gAngleRad);
    if (gHas3D) applyGroup3DLift(targetCtx, gObj, gScatter, gFlip);
  }

  function untiltedScreenCoords(sx, sy) {
    const pitch = state.viewTilt.pitch;
    const yaw = state.viewTilt.yaw;
    if (pitch <= 0.0004 && Math.abs(yaw) <= 0.0004) {
      return { x: sx, y: sy };
    }
    const viewW = boardContainer.clientWidth || 1;
    const viewH = boardContainer.clientHeight || 1;
    const halfW = viewW * 0.5;
    const halfH = viewH * 0.5;
    const D = getViewPerspectiveDist(viewH);
    const dxS = sx - halfW;
    const dyS = sy - halfH;
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const denom = Math.max(D * 0.14, cosP * D + dyS * sinP);
    const rx = (dxS * cosP * D) / denom;
    const ry = (dyS * D) / denom;
    const cosY = Math.cos(-yaw);
    const sinY = Math.sin(-yaw);
    return {
      x: halfW + rx * cosY - ry * sinY,
      y: halfH + rx * sinY + ry * cosY
    };
  }

  function setZoomAt(newZoom, screenX, screenY) {
    const clamped = Math.min(6.0, Math.max(0.06, newZoom));
    const base = untiltedScreenCoords(screenX, screenY);
    const worldX = (base.x - state.camera.x) / state.camera.zoom;
    const worldY = (base.y - state.camera.y) / state.camera.zoom;

    state.camera.zoom = clamped;
    state.camera.x = base.x - worldX * clamped;
    state.camera.y = base.y - worldY * clamped;
    updateZoomLabel();
    state.needsRender = true;
    scheduleSave(300);
  }

  const ZOOM_SLIDER_MIN = 0.06;
  const ZOOM_SLIDER_MAX = 6.0;
  const ZOOM_SLIDER_LOG_RATIO = Math.log(ZOOM_SLIDER_MAX / ZOOM_SLIDER_MIN);

  function zoomToSliderValue(zoom) {
    const clamped = Math.min(ZOOM_SLIDER_MAX, Math.max(ZOOM_SLIDER_MIN, zoom));
    return Math.round((Math.log(clamped / ZOOM_SLIDER_MIN) / ZOOM_SLIDER_LOG_RATIO) * 1000);
  }

  function sliderValueToZoom(val) {
    const t = Math.min(1, Math.max(0, Number(val) / 1000));
    return ZOOM_SLIDER_MIN * Math.exp(t * ZOOM_SLIDER_LOG_RATIO);
  }

  function updateZoomLabel() {
    zoomLabel.textContent = `${Math.round(state.camera.zoom * 100)}%`;
    if (verticalZoomSlider) {
      verticalZoomSlider.value = String(zoomToSliderValue(state.camera.zoom));
    }
  }

  function screenToWorld(sx, sy) {
    const base = untiltedScreenCoords(sx, sy);
    return {
      x: (base.x - state.camera.x) / state.camera.zoom,
      y: (base.y - state.camera.y) / state.camera.zoom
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
    ensureGroupTrig(g);
    const dx = wx - g.x;
    const dy = wy - g.y;
    const rawLx = g._cos * dx + g._sin * dy;
    const ly = -g._sin * dx + g._cos * dy;
    const lb = g.localBounds;
    const lx = g.faceDown ? (lb.minX + lb.maxX) - rawLx : rawLx;
    if (lx < lb.minX || lx > lb.maxX || ly < lb.minY || ly > lb.maxY) {
      return false;
    }
    const pieces = g.pieces;
    for (let j = 0; j < pieces.length; j++) {
      const p = pieces[j];
      const b = p.bbox;
      if (
        lx >= b.x &&
        lx <= b.x + b.w &&
        ly >= b.y &&
        ly <= b.y + b.h &&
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
      const g = state.groups[i];
      const wb = getGroupWorldBounds(g);
      if (wx < wb.minX || wx > wb.maxX || wy < wb.minY || wy > wb.maxY) {
        continue;
      }
      if (isWorldPointInGroup(g, wx, wy)) {
        found = g;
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
    if (!state.puzzle || dragGroup.faceDown) return false;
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
        if (!neighborGroup || neighborGroup === dragGroup || neighborGroup.faceDown) continue;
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
          if (!otherGroup || otherGroup === anchorGroup || otherGroup.faceDown) continue;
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
    state.stackDirty = true;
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
      state.flipAnims = [];
      state.dragCoverGroups = [];
      state.groups[0].faceDown = false;
      stopTimer();
      straightenGroupToUpright(state.groups[0]);

      previewBox.hidden = true;
      btnPreview.classList.remove('active');
      btnShuffle.disabled = true;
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
        faceDown: Boolean(g.faceDown),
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
    if (zoomDock) zoomDock.hidden = true;
      return;
    }
    const saved = await PuzzleStorage.load();
    if (!saved || !saved.imageDataUrl || !saved.puzzle || !Array.isArray(saved.groups)) {
      welcomeOverlay.hidden = false;
    if (zoomDock) zoomDock.hidden = true;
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
          state.backingStyle = computeBackingStyle(srcCanvas);
          state.puzzle = puzzle;
          state.serializedPuzzle = saved.puzzle;
          state.maxZ = saved.maxZ || 1;
          state.nextGroupId = saved.nextGroupId || 1;
          state.dragGroup = null;
          state.dragCoverGroups = [];
          state.snapFlashes = [];
          state.scatterAnims = [];
          state.scatterLastTime = 0;
          state.flipAnims = [];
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
              faceDown: state.flipEnabled ? Boolean(sg.faceDown) : false,
              pieces: groupPieces,
              localBounds: sg.localBounds
            };
            for (let j = 0; j < groupPieces.length; j++) {
              groupPieces[j].group = group;
            }
            restoredGroups.push(group);
          }
          state.groups = restoredGroups;
          state.stackDirty = true;

          if (saved.camera) {
            state.camera.x = saved.camera.x;
            state.camera.y = saved.camera.y;
            state.camera.zoom = saved.camera.zoom;
          }

          previewImg.src = resolvedUrl;
          welcomeOverlay.hidden = true;
          statsPanel.hidden = false;
          if (zoomDock) zoomDock.hidden = false;
          btnNewGame.disabled = false;
          btnPreview.disabled = false;
          btnPreviewGrid.disabled = false;
          btnCenter.disabled = false;
          btnShuffle.disabled = Boolean(state.solved);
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
    if (zoomDock) zoomDock.hidden = true;
        }
      });
    };
    img.onerror = () => {
      welcomeOverlay.hidden = false;
    if (zoomDock) zoomDock.hidden = true;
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
    if (state.dragGroup || state.isPanning || state.isViewTilting || isViewTilted()) {
      e.preventDefault();
    }
  });

  function shortestAngleDeltaDeg(fromDeg, toDeg) {
    return ((toDeg - fromDeg + 540) % 360) - 180;
  }

  function buildTiltPose(group, visualAngleDeg, hBase, hTip, tiltX, tiltY, supportedInStack, planeInfo) {
    const tiltMag = Math.min(0.92, Math.hypot(tiltX, tiltY));
    const worldTiltRad = tiltMag > 0.001 ? Math.atan2(tiltY, tiltX) : 0;
    const localTiltRad = worldTiltRad - visualAngleDeg * (Math.PI / 180);
    const hDelta = Math.max(0, hTip - hBase);
    const lift = Math.max(hBase, (hBase + hTip) * 0.5);
    const hasHingeTilt = hDelta > 0.02 && tiltMag > 0.02;
    const baseScale = 1 + 0.068 * hBase;
    const foreshorten = hasHingeTilt
      ? Math.max(0.80, 1 - 0.28 * Math.min(1.1, hDelta) * Math.max(0.35, tiltMag))
      : 1;
    const tipExpand = hasHingeTilt ? (1 + 0.08 * Math.min(1.2, hDelta)) : 1;
    return {
      x: group.x,
      y: group.y,
      angleDeg: visualAngleDeg,
      lift,
      hBase,
      hTip,
      hDelta,
      tiltMag,
      hasHingeTilt,
      liftScale: baseScale,
      scaleX: baseScale * foreshorten * tipExpand,
      scaleY: baseScale * (hasHingeTilt ? (1 + 0.015 * Math.min(1.2, hDelta)) : 1),
      tiltX,
      tiltY,
      tiltDirRad: localTiltRad,
      worldTiltRad,
      supportedInStack: Boolean(supportedInStack),
      pivX: planeInfo ? planeInfo.pivX : undefined,
      pivY: planeInfo ? planeInfo.pivY : undefined,
      zCenter: planeInfo ? planeInfo.zCenter : undefined,
      slopeWx: planeInfo ? planeInfo.slopeWx : undefined,
      slopeWy: planeInfo ? planeInfo.slopeWy : undefined
    };
  }

  function evalScatterAnimPose(body) {
    const visualAngleDeg = normalizeAngleDeg(body.group.angleDeg + (body.wobbleDeg || 0));
    const hBase = Math.max(0, body.z);
    const hTip = Math.max(hBase, body.tipZ || hBase);
    return buildTiltPose(
      body.group,
      visualAngleDeg,
      hBase,
      hTip,
      body.tiltX,
      body.tiltY,
      Boolean(body.supportedByDrag || body.supportedByCover)
    );
  }

  function evalRestSurfaceZAtPoint(lower, wx, wy, lowerBounds, layerThickness) {
    const rp = lower.restPose;
    if (!rp) return layerThickness;
    if (rp.slopeWx !== undefined) {
      const zBottom = Math.max(0, rp.zCenter + rp.slopeWx * (wx - rp.pivX) + rp.slopeWy * (wy - rp.pivY));
      return Math.min(4.5, zBottom + layerThickness);
    }
    if (!rp.hasHingeTilt || rp.hDelta <= 0.005) {
      return Math.min(4.5, rp.hBase + layerThickness);
    }
    const cx = (lowerBounds.minX + lowerBounds.maxX) / 2;
    const cy = (lowerBounds.minY + lowerBounds.maxY) / 2;
    const halfSpan = Math.max(12, 0.5 * (
      Math.abs(Math.cos(rp.worldTiltRad)) * (lowerBounds.maxX - lowerBounds.minX) +
      Math.abs(Math.sin(rp.worldTiltRad)) * (lowerBounds.maxY - lowerBounds.minY)
    ));
    const proj = (wx - cx) * Math.cos(rp.worldTiltRad) + (wy - cy) * Math.sin(rp.worldTiltRad);
    const frac = Math.max(0, Math.min(1, (proj + halfSpan) / (2 * halfSpan)));
    const localZ = rp.hBase + rp.hDelta * frac;
    return Math.min(4.5, localZ + layerThickness);
  }

  function updateRestingPileSupport() {
    if (!state.puzzle || !state.groups.length) return;
    if (state.solved) {
      for (let i = 0; i < state.groups.length; i++) {
        state.groups[i].restPose = null;
      }
      return;
    }

    const n = state.groups.length;
    if (!state.physics3DEnabled || n > 400) {
      for (let i = 0; i < n; i++) {
        state.groups[i].restPose = null;
      }
      return;
    }
    const avgCell = state.puzzle.avgCellSize || 80;
    const cellSize = Math.max(24, avgCell * 1.45);
    const CARD_LAYER_Z = 0.28;
    const grid = new Map();
    const boundsList = new Array(n);
    const useFineSamples = n <= 250;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    try {
      for (let i = 0; i < n; i++) {
        const g = state.groups[i];
        const gb = getGroupWorldBounds(g);
        boundsList[i] = gb;

        if (g === state.dragGroup) {
          g.restPose = null;
          continue;
        }

        const gx0 = Math.floor(gb.minX / cellSize);
        const gx1 = Math.floor(gb.maxX / cellSize);
        const gy0 = Math.floor(gb.minY / cellSize);
        const gy1 = Math.floor(gb.maxY / cellSize);

        // Gather lower overlapping groups from spatial hash cells
        const lowers = [];
        const seen = new Set();
        for (let gx = gx0; gx <= gx1; gx++) {
          for (let gy = gy0; gy <= gy1; gy++) {
            const key = (gx + 50000) * 100000 + (gy + 50000);
            const cell = grid.get(key);
            if (!cell) continue;
            for (let k = 0; k < cell.length; k++) {
              const li = cell[k];
              if (seen.has(li)) continue;
              seen.add(li);
              const lb = boundsList[li];
              if (
                lb.maxX > gb.minX + 1.5 && lb.minX < gb.maxX - 1.5 &&
                lb.maxY > gb.minY + 1.5 && lb.minY < gb.maxY - 1.5
              ) {
                lowers.push(li);
              }
            }
          }
        }

        if (!lowers.length) {
          g.restPose = null;
        } else {
          const gw = gb.maxX - gb.minX;
          const gh = gb.maxY - gb.minY;
          const gcx = (gb.minX + gb.maxX) / 2;
          const gcy = (gb.minY + gb.maxY) / 2;

          // Sample heightfield points inside g's silhouette AND exact pairwise AABB overlaps
          const sampleCoords = [];
          const gridSteps = useFineSamples ? [0.08, 0.29, 0.5, 0.71, 0.92] : [0.15, 0.5, 0.85];
          for (let r = 0; r < gridSteps.length; r++) {
            const py = gb.minY + gh * gridSteps[r];
            for (let c = 0; c < gridSteps.length; c++) {
              const px = gb.minX + gw * gridSteps[c];
              if (isWorldPointInGroup(g, px, py)) {
                sampleCoords.push({ x: px, y: py });
              }
            }
          }
          const maxPieceCenters = Math.min(g.pieces.length, 6);
          for (let pc = 0; pc < maxPieceCenters; pc++) {
            const p = g.pieces[pc];
            sampleCoords.push(localToWorld(g, p.centerX, p.centerY));
          }
          const overlapSteps = [0.12, 0.37, 0.63, 0.88];
          for (let l = 0; l < lowers.length; l++) {
            const li = lowers[l];
            const lb = boundsList[li];
            const ix0 = Math.max(gb.minX, lb.minX);
            const iy0 = Math.max(gb.minY, lb.minY);
            const ix1 = Math.min(gb.maxX, lb.maxX);
            const iy1 = Math.min(gb.maxY, lb.maxY);
            const iw = ix1 - ix0;
            const ih = iy1 - iy0;
            if (iw <= 1.5 || ih <= 1.5) continue;
            const lowerGroup = state.groups[li];
            for (let r = 0; r < overlapSteps.length; r++) {
              const py = iy0 + ih * overlapSteps[r];
              for (let c = 0; c < overlapSteps.length; c++) {
                const px = ix0 + iw * overlapSteps[c];
                if (isWorldPointInGroup(g, px, py) && isWorldPointInGroup(lowerGroup, px, py)) {
                  sampleCoords.push({ x: px, y: py });
                }
              }
            }
          }
          if (!sampleCoords.length && g.pieces.length) {
            const wp = localToWorld(g, g.pieces[0].centerX, g.pieces[0].centerY);
            sampleCoords.push(wp);
          }

          let hMin = Infinity;
          let hMax = 0;
          let sumZ = 0;
          let sumX = 0;
          let sumY = 0;
          let bestZPt = null;
          const zs = new Array(sampleCoords.length);

          for (let s = 0; s < sampleCoords.length; s++) {
            const pt = sampleCoords[s];
            let maxAtPt = 0;
            for (let l = 0; l < lowers.length; l++) {
              const li = lowers[l];
              const lb = boundsList[li];
              if (pt.x < lb.minX || pt.x > lb.maxX || pt.y < lb.minY || pt.y > lb.maxY) continue;
              const lowerGroup = state.groups[li];
              if (isWorldPointInGroup(lowerGroup, pt.x, pt.y)) {
                const surfZ = evalRestSurfaceZAtPoint(lowerGroup, pt.x, pt.y, lb, CARD_LAYER_Z);
                if (surfZ > maxAtPt) maxAtPt = surfZ;
              }
            }
            zs[s] = maxAtPt;
            if (maxAtPt < hMin) hMin = maxAtPt;
            if (maxAtPt > hMax) {
              hMax = maxAtPt;
              bestZPt = pt;
            }
            sumZ += maxAtPt;
            sumX += pt.x;
            sumY += pt.y;
          }

          if (hMax <= 0.005 || !sampleCoords.length) {
            g.restPose = null;
          } else {
            const count = sampleCoords.length;
            const meanZ = sumZ / count;
            const meanX = sumX / count;
            const meanY = sumY / count;
            let gradX = 0;
            let gradY = 0;
            for (let s = 0; s < count; s++) {
              const dz = zs[s] - meanZ;
              gradX += (sampleCoords[s].x - meanX) * dz;
              gradY += (sampleCoords[s].y - meanY) * dz;
            }
            let gradLen = Math.hypot(gradX, gradY);
            let dirX = 0;
            let dirY = 0;
            if (gradLen > 1e-4) {
              dirX = gradX / gradLen;
              dirY = gradY / gradLen;
            } else if (bestZPt && (hMax - hMin) > 0.01) {
              const dx = bestZPt.x - meanX;
              const dy = bestZPt.y - meanY;
              const dl = Math.hypot(dx, dy);
              if (dl > 1) {
                dirX = dx / dl;
                dirY = dy / dl;
              }
            }

            let hBase = hMax;
            let hTip = hMax;
            let zCenter = hMax;
            let slopeWx = 0;
            let slopeWy = 0;

            if (hMin < hMax - 0.02 && Math.hypot(dirX, dirY) > 0.5) {
              let uMin = Infinity;
              let uMax = -Infinity;
              let uPiv = Infinity;
              let minHighU = Infinity;
              let maxHighU = -Infinity;
              const us = new Array(count);
              for (let s = 0; s < count; s++) {
                const u = (sampleCoords[s].x - meanX) * dirX + (sampleCoords[s].y - meanY) * dirY;
                us[s] = u;
                if (u < uMin) uMin = u;
                if (u > uMax) uMax = u;
                if (zs[s] >= hMax - 0.02 && u < uPiv) uPiv = u;
                if (zs[s] >= hMax * 0.72) {
                  if (u < minHighU) minHighU = u;
                  if (u > maxHighU) maxHighU = u;
                }
              }

              const span = Math.max(avgCell, uMax - uMin);
              const spanCenterBridge = minHighU < -span * 0.12 && maxHighU > span * 0.12;
              if (!spanCenterBridge && Number.isFinite(uPiv) && (uPiv - uMin) > 4) {
                const slabWorldEst = Math.max(3.6, Math.min(4.0, avgCell * 0.036) * 1.65);
                const maxPhysicalSlope = (0.85 * CARD_LAYER_Z) / slabWorldEst;
                let slope = Math.min(
                  maxPhysicalSlope,
                  (hMax - Math.max(0, hMin)) / Math.max(avgCell * 0.25, uPiv - uMin)
                );
                for (let s = 0; s < count; s++) {
                  if (us[s] < uPiv - 1.5) {
                    const bound = (hMax - zs[s]) / (uPiv - us[s]);
                    if (bound < slope) slope = bound;
                  }
                }
                if (uMax > uPiv + 2 && slope > 0) {
                  const maxTipRise = Math.max(CARD_LAYER_Z * 2.0, hMax * 1.35);
                  const maxTipSlope = maxTipRise / (uMax - uPiv);
                  if (maxTipSlope < slope) slope = maxTipSlope;
                }
                slope = Math.max(0, slope);
                zCenter = Math.max(0, hMax - slope * uPiv);
                hBase = Math.max(0, zCenter + slope * uMin);
                hTip = Math.max(hBase, zCenter + slope * uMax);
                slopeWx = dirX * slope;
                slopeWy = dirY * slope;
              }
            }

            const tiltMag = (hTip - hBase) > 0.01 ? Math.min(0.88, (hTip - hBase) * 0.98) : 0;
            g.restPose = buildTiltPose(
              g,
              g.angleDeg,
              hBase,
              hTip,
              dirX * tiltMag,
              dirY * tiltMag,
              true,
              { pivX: meanX, pivY: meanY, zCenter, slopeWx, slopeWy }
            );
          }
        }

        // Insert current group into spatial grid for higher groups
        for (let gx = gx0; gx <= gx1; gx++) {
          for (let gy = gy0; gy <= gy1; gy++) {
            const key = (gx + 50000) * 100000 + (gy + 50000);
            let cell = grid.get(key);
            if (!cell) {
              cell = [];
              grid.set(key, cell);
            }
            cell.push(i);
          }
        }
      }
    } finally {
      ctx.restore();
    }
  }

  function evalFlipAnimPose(anim, now) {
    const t = Math.max(0, Math.min(1, (now - anim.startTime) / anim.duration));
    const u = anim.quickStart
      ? (1 - Math.pow(1 - t, 2.35))
      : (t < 0.5 ? 2.6 * t * t : 1 - Math.pow(-2 * t + 2, 2.2) / 2);
    const theta = anim.startTheta + (anim.targetTheta - anim.startTheta) * u;
    const rawCos = Math.cos(theta);
    const absCos = Math.abs(rawCos);
    const signedScaleX = (rawCos >= 0 ? 1 : -1) * Math.max(0.08, absCos);
    const edgeFactor = Math.abs(Math.sin(theta));
    const lift = Math.sin(u * Math.PI);
    const liftScale = 1 + 0.14 * lift;
    const visualFaceDown = rawCos < 0;
    return {
      t,
      theta,
      scaleWidth: Math.max(0.08, absCos),
      signedScaleX,
      edgeFactor,
      lift,
      liftScale,
      visualFaceDown
    };
  }

  function startGroupFlip(group, fromFaceDown, toFaceDown, duration = 340) {
    if (!group) return;
    const now = performance.now();
    let startTheta = fromFaceDown ? Math.PI : 0;
    for (let i = state.flipAnims.length - 1; i >= 0; i--) {
      if (state.flipAnims[i].group === group) {
        startTheta = evalFlipAnimPose(state.flipAnims[i], now).theta;
        state.flipAnims.splice(i, 1);
      }
    }
    const targetTheta = toFaceDown ? Math.PI : 0;
    group.faceDown = Boolean(toFaceDown);
    state.flipAnims.push({
      group,
      startTheta,
      targetTheta,
      quickStart: !toFaceDown,
      startTime: now,
      duration,
      hitGroupIds: new Set()
    });
    state.needsRender = true;
  }

  function settleScatterAnimForGroup(group) {
    for (let i = state.scatterAnims.length - 1; i >= 0; i--) {
      const body = state.scatterAnims[i];
      if (body.group === group) {
        state.scatterAnims.splice(i, 1);
      }
    }
    if (!state.scatterAnims.length) {
      state.scatterLastTime = 0;
    }
  }

  function findOverlapContact(groupA, boundsA, groupB, boundsB) {
    const ix0 = Math.max(boundsA.minX, boundsB.minX);
    const iy0 = Math.max(boundsA.minY, boundsB.minY);
    const ix1 = Math.min(boundsA.maxX, boundsB.maxX);
    const iy1 = Math.min(boundsA.maxY, boundsB.maxY);
    const ow = ix1 - ix0;
    const oh = iy1 - iy0;
    if (ow <= 1.5 || oh <= 1.5) return null;

    const cols = Math.max(4, Math.min(8, Math.ceil(ow / 10)));
    const rows = Math.max(4, Math.min(8, Math.ceil(oh / 10)));
    const stepX = ow / cols;
    const stepY = oh / rows;

    let sumX = 0;
    let sumY = 0;
    let hits = 0;

    for (let r = 0; r < rows; r++) {
      const wy = iy0 + (r + 0.5) * stepY;
      for (let c = 0; c < cols; c++) {
        const wx = ix0 + (c + 0.5) * stepX;
        if (isWorldPointInGroup(groupA, wx, wy) && isWorldPointInGroup(groupB, wx, wy)) {
          sumX += wx;
          sumY += wy;
          hits++;
        }
      }
    }
    if (hits === 0) return null;
    return {
      hits,
      cx: sumX / hits,
      cy: sumY / hits,
      ratio: hits / (cols * rows)
    };
  }

  function groupsVisiblyOverlap(groupA, boundsA, groupB, boundsB) {
    return Boolean(findOverlapContact(groupA, boundsA, groupB, boundsB));
  }

  function ensurePhysicsBody(group, lockedPosition, chainDepth = 0) {
    for (let i = 0; i < state.scatterAnims.length; i++) {
      if (state.scatterAnims[i].group === group) {
        const existing = state.scatterAnims[i];
        if (lockedPosition) existing.lockedPosition = true;
        existing.chainDepth = Math.min(existing.chainDepth, chainDepth);
        return existing;
      }
    }
    const rp = group.restPose;
    const body = {
      group,
      vx: 0,
      vy: 0,
      vAngleDeg: 0,
      wobbleDeg: 0,
      vWobbleDeg: 0,
      z: rp ? rp.hBase : 0,
      vz: 0,
      tipZ: rp ? rp.hTip : 0,
      vTipZ: 0,
      tiltX: rp ? rp.tiltX : 0,
      tiltY: rp ? rp.tiltY : 0,
      vTiltX: 0,
      vTiltY: 0,
      bounces: 0,
      chainDepth,
      lockedPosition: Boolean(lockedPosition),
      canRotate: Boolean(state.rotationEnabled && !lockedPosition && group.pieces.length < 4 && !isLargeUprightGroup(group)),
      minZFloor: group.zIndex,
      hitCooldowns: new Map()
    };
    state.scatterAnims.push(body);
    return body;
  }

  function pruneDragCoverGroups() {
    if (!state.dragGroup || !state.dragCoverGroups.length) return;
    const dragBounds = getGroupWorldBounds(state.dragGroup);
    const remaining = [];
    const remainingBounds = [];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    try {
      // Iterate in ascending zIndex order; keep cg if it overlaps dragGroup OR any kept lower cover group
      for (let i = 0; i < state.dragCoverGroups.length; i++) {
        const cg = state.dragCoverGroups[i];
        if (!cg || cg === state.dragGroup || state.groups.indexOf(cg) === -1) continue;
        const cgBounds = getGroupWorldBounds(cg);
        let keep = groupsVisiblyOverlap(state.dragGroup, dragBounds, cg, cgBounds);
        if (!keep) {
          for (let k = 0; k < remaining.length; k++) {
            if (groupsVisiblyOverlap(remaining[k], remainingBounds[k], cg, cgBounds)) {
              keep = true;
              break;
            }
          }
        }
        if (keep) {
          remaining.push(cg);
          remainingBounds.push(cgBounds);
        }
      }
    } finally {
      ctx.restore();
    }
    state.dragCoverGroups = remaining;
  }

  function stepPickupPhysics(now) {
    if (!state.puzzle || state.solved || (!state.scatterAnims.length && !state.flipAnims.length)) {
      state.scatterLastTime = 0;
      return;
    }

    const dt = state.scatterLastTime
      ? Math.min(0.033, Math.max(0.002, (now - state.scatterLastTime) / 1000))
      : 0.016;
    state.scatterLastTime = now;

    if (now - state.dragPrevTime > 45) {
      const velDecay = Math.exp(-12 * dt);
      state.dragWorldVel.x *= velDecay;
      state.dragWorldVel.y *= velDecay;
    }

    const avgCell = state.puzzle.avgCellSize || 80;
    const halfCell = Math.max(12, avgCell * 0.5);
    const bodyMap = new Map();
    for (let i = 0; i < state.scatterAnims.length; i++) {
      bodyMap.set(state.scatterAnims[i].group.id, state.scatterAnims[i]);
    }

    // 0. Flip sweep collisions: a piece flipping 180° swings high up and knocks overlapping/adjacent pieces aside
    if (state.flipAnims.length) {
      const coverSetFlip = state.dragCoverGroups.length ? new Set(state.dragCoverGroups) : null;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      try {
        for (let fi = 0; fi < state.flipAnims.length; fi++) {
          const fa = state.flipAnims[fi];
          const fp = evalFlipAnimPose(fa, now);
          if (fp.t >= 0.78 || fp.edgeFactor < 0.16) continue;
          const fGroup = fa.group;
          const fb = getGroupWorldBounds(fGroup);
          const fCx = (fb.minX + fb.maxX) / 2;
          const fCy = (fb.minY + fb.maxY) / 2;
          const pad = avgCell * (0.24 + 0.14 * fp.edgeFactor);
          const fHalfSpan = Math.max(fb.maxX - fb.minX, fb.maxY - fb.minY) * 0.5;

          for (let gi = 0; gi < state.groups.length; gi++) {
            const other = state.groups[gi];
            if (other === fGroup || other === state.dragGroup) continue;
            if (fa.hitGroupIds && fa.hitGroupIds.has(other.id)) continue;

            const ob = getGroupWorldBounds(other);
            if (
              ob.maxX < fb.minX - pad || ob.minX > fb.maxX + pad ||
              ob.maxY < fb.minY - pad || ob.minY > fb.maxY + pad
            ) {
              continue;
            }

            // If dragging/flipping a buried piece, don't launch pieces lying deep underneath it
            const directContact = findOverlapContact(fGroup, fb, other, ob);
            if (
              fGroup === state.dragGroup &&
              (!coverSetFlip || !coverSetFlip.has(other)) &&
              other.zIndex < state.dragOrigZ &&
              directContact &&
              directContact.ratio >= 0.30
            ) {
              continue;
            }

            const ocx = (ob.minX + ob.maxX) / 2;
            const ocy = (ob.minY + ob.maxY) / 2;
            const oHalfSpan = Math.max(ob.maxX - ob.minX, ob.maxY - ob.minY) * 0.5;
            const centerDist = Math.hypot(ocx - fCx, ocy - fCy);
            if (!directContact && centerDist > fHalfSpan + oHalfSpan + pad * 0.5) continue;

            if (fa.hitGroupIds) fa.hitGroupIds.add(other.id);

            let nx = ocx - fCx;
            let ny = ocy - fCy;
            let nLen = Math.hypot(nx, ny);
            if (nLen < 3) {
              const randA = Math.random() * Math.PI * 2;
              nx = Math.cos(randA);
              ny = Math.sin(randA);
            } else {
              nx /= nLen;
              ny /= nLen;
            }

            const canDisplace = other.pieces.length < 4 && !isLargeUprightGroup(other);
            const oBody = ensurePhysicsBody(other, !canDisplace, 0);
            bodyMap.set(other.id, oBody);

            if (canDisplace) {
              const invMass = 1 / (0.85 + 0.45 * (other.pieces.length - 1));
              const maxRange = fHalfSpan + oHalfSpan + pad;
              const proximity = Math.max(0.25, 1 - (centerDist / Math.max(1, maxRange)) * 0.65);
              const slapSpeed = avgCell * (0.95 + 0.45 * fp.edgeFactor) * proximity * invMass;
              oBody.vx += nx * slapSpeed;
              oBody.vy += ny * slapSpeed;
              oBody.vz = Math.max(oBody.vz, (2.6 + 1.2 * fp.edgeFactor) * proximity);
              oBody.tipZ = Math.max(oBody.tipZ, 0.72 * proximity);
              oBody.vTipZ = Math.max(oBody.vTipZ, 1.8 * proximity);
              oBody.vTiltX += -nx * 1.2 * proximity;
              oBody.vTiltY += -ny * 1.2 * proximity;
              if (oBody.canRotate) {
                const contactX = directContact ? directContact.cx : (fCx + nx * fHalfSpan * 0.6);
                const contactY = directContact ? directContact.cy : (fCy + ny * fHalfSpan * 0.6);
                const tau = ((contactX - ocx) * ny - (contactY - ocy) * nx) / halfCell;
                const spinDir = Math.abs(tau) > 0.15 ? tau : (Math.random() < 0.5 ? -0.6 : 0.6);
                oBody.vAngleDeg = Math.max(-185, Math.min(185, oBody.vAngleDeg + spinDir * 120 * invMass));
              }
              if (state.flipEnabled && other.pieces.length === 1 && !other.faceDown && directContact && directContact.ratio > 0.45) {
                if (Math.random() < 0.16) {
                  startGroupFlip(other, false, true, 390);
                }
              }
            } else {
              // Large groups never lift or tilt when hit by a flipping piece; apply only a very slight flat nudge
              const tinyScale = Math.min(1, 3 / Math.max(3, other.pieces.length));
              const tinySpeed = avgCell * (0.28 + 0.14 * fp.edgeFactor) * tinyScale;
              oBody.lockedPosition = false;
              oBody.canRotate = false;
              oBody.vx += nx * tinySpeed;
              oBody.vy += ny * tinySpeed;
            }
          }
        }
      } finally {
        ctx.restore();
      }
    }

    // 1. Live support, 3D tilt, and drag-friction coupling while dragGroup is under cover groups
    for (let i = 0; i < state.scatterAnims.length; i++) {
      state.scatterAnims[i].supportedByDrag = false;
      state.scatterAnims[i].supportedByCover = false;
    }

    if (state.physics3DEnabled && state.dragGroup && state.dragCoverGroups.length) {
      const dragBounds = getGroupWorldBounds(state.dragGroup);
      const dragCx = (dragBounds.minX + dragBounds.maxX) / 2;
      const dragCy = (dragBounds.minY + dragBounds.maxY) / 2;
      const dragSpeed = Math.hypot(state.dragWorldVel.x, state.dragWorldVel.y);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      try {
        for (let i = 0; i < state.dragCoverGroups.length; i++) {
          const cg = state.dragCoverGroups[i];
          if (cg.pieces.length >= 4 || isLargeUprightGroup(cg)) continue;
          const body = bodyMap.get(cg.id);
          if (!body) continue;
          const cb = getGroupWorldBounds(cg);
          const ocx = (cb.minX + cb.maxX) / 2;
          const ocy = (cb.minY + cb.maxY) / 2;
          const contact = findOverlapContact(state.dragGroup, dragBounds, cg, cb);

          if (!contact) {
            // Check if cg is stacked on top of an earlier active cover piece in dragCoverGroups
            let lowerCover = null;
            let lowerContact = null;
            for (let k = i - 1; k >= 0; k--) {
              const lc = state.dragCoverGroups[k];
              const lb = getGroupWorldBounds(lc);
              const lHit = findOverlapContact(lc, lb, cg, cb);
              if (lHit) {
                lowerCover = lc;
                lowerContact = lHit;
                break;
              }
            }
            if (!lowerCover || !lowerContact) continue;
            const lowerBody = bodyMap.get(lowerCover.id);
            const lowerTip = lowerBody ? Math.max(lowerBody.z, lowerBody.tipZ) : 0.6;
            body.supportedByCover = true;
            body.chainDepth = 0;
            const leverX = lowerContact.cx - ocx;
            const leverY = lowerContact.cy - ocy;
            const leverLen = Math.hypot(leverX, leverY);
            const targetBaseZ = lowerContact.ratio > 0.65 ? lowerTip * 0.7 : 0;
            const targetTipZ = lowerTip + 0.28;
            body.z += (targetBaseZ - body.z) * Math.min(1, 14 * dt);
            body.tipZ += (targetTipZ - body.tipZ) * Math.min(1, 14 * dt);
            body.vz = 0;
            body.vTipZ = 0;
            if (leverLen > 2) {
              const tx = (leverX / leverLen) * 0.45;
              const ty = (leverY / leverLen) * 0.45;
              body.tiltX += (tx - body.tiltX) * Math.min(1, 14 * dt);
              body.tiltY += (ty - body.tiltY) * Math.min(1, 14 * dt);
            }
            if (!body.lockedPosition && lowerBody) {
              body.vx += (lowerBody.vx - body.vx) * Math.min(1, 4.5 * dt);
              body.vy += (lowerBody.vy - body.vy) * Math.min(1, 4.5 * dt);
            }
            continue;
          }

          body.supportedByDrag = true;
          body.chainDepth = 0;
          const leverX = contact.cx - ocx;
          const leverY = contact.cy - ocy;
          const leverLen = Math.hypot(leverX, leverY);

          // Keep resting edge anchored on the table (z=0) unless piece sits mostly atop higher dragGroup
          const targetBaseZ = contact.ratio > 0.65
            ? ((contact.ratio - 0.65) / 0.35) * 0.78
            : 0;
          const targetTipZ = body.lockedPosition
            ? (0.96 + 0.22 * contact.ratio)
            : (0.90 + 0.22 * contact.ratio);
          body.z += (targetBaseZ - body.z) * Math.min(1, 14 * dt);
          body.tipZ += (targetTipZ - body.tipZ) * Math.min(1, 14 * dt);
          body.vz = 0;
          body.vTipZ = 0;

          // Live 3D tilt edge tracks where dragGroup supports underneath cg
          const tiltScale = body.lockedPosition ? 0.65 : 0.48;
          let tx = 0;
          let ty = 0;
          if (leverLen > 2) {
            tx = (leverX / leverLen) * tiltScale;
            ty = (leverY / leverLen) * tiltScale;
          } else {
            tx = tiltScale * 0.65;
            ty = tiltScale * 0.35;
          }
          body.tiltX += (tx - body.tiltX) * Math.min(1, 14 * dt);
          body.tiltY += (ty - body.tiltY) * Math.min(1, 14 * dt);

          // Interactive motion response ONLY when dragGroup actually moves
          if (dragSpeed > 8) {
            const dropFloorZ = body.group.restPose ? body.group.restPose.hBase : 0;
      if (state.physics3DEnabled && body.isDropAnim && body.z <= dropFloorZ + 0.35 && !body.dropCollided) {
        body.dropCollided = true;
        if (state.groups.length <= 400) {
          state.stackDirty = true;
        }
        if (!body.lockedPosition && state.groups.length <= 400) {
          const gIdx = state.groups.indexOf(body.group);
          const aBounds = getGroupWorldBounds(body.group);
          const aCx = (aBounds.minX + aBounds.maxX) * 0.5;
          const aCy = (aBounds.minY + aBounds.maxY) * 0.5;
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          try {
            for (let gi = 0; gi < gIdx; gi++) {
              const lower = state.groups[gi];
              if (lower === state.dragGroup) continue;
              const lBounds = getGroupWorldBounds(lower);
              if (
                lBounds.maxX < aBounds.minX || lBounds.minX > aBounds.maxX ||
                lBounds.maxY < aBounds.minY || lBounds.minY > aBounds.maxY
              ) {
                continue;
              }
              const hit = findOverlapContact(body.group, aBounds, lower, lBounds);
              if (!hit) continue;
              let dx = aCx - hit.cx;
              let dy = aCy - hit.cy;
              let dl = Math.hypot(dx, dy);
              if (dl < 2) {
                const ang = Math.random() * Math.PI * 2;
                dx = Math.cos(ang);
                dy = Math.sin(ang);
                dl = 1;
              }
              const nx = dx / dl;
              const ny = dy / dl;
              const slideSpeed = avgCell * (0.55 + 0.55 * hit.ratio);
              body.vx += nx * slideSpeed;
              body.vy += ny * slideSpeed;
              body.vTiltX += -nx * 1.4;
              body.vTiltY += -ny * 1.4;
              if (body.canRotate) {
                body.vAngleDeg += (Math.random() - 0.5) * 90;
              }
              break;
            }
          } finally {
            ctx.restore();
          }
        }
      }

      if (!body.lockedPosition) {
              const pieceCount = cg.pieces.length;
              const invMass = 1 / (0.85 + 0.45 * (pieceCount - 1));

              // Relative velocity between moving bottom piece and resting top piece
              const relVx = state.dragWorldVel.x - body.vx;
              const relVy = state.dragWorldVel.y - body.vy;

              // Sliding friction at the contact patch (table resists motion strongly so pieces don't float away)
              const frictionGain = Math.min(0.85, 0.28 + 0.55 * contact.ratio) * invMass;
              body.vx += relVx * frictionGain * dt * 2.4;
              body.vy += relVy * frictionGain * dt * 2.4;

              if (body.canRotate) {
                // Torque = r x F_friction where r = (contact - center) and F is along relVel
                const dragTau = (leverX * relVy - leverY * relVx) / halfCell;
                const spinPush = Math.max(-180, Math.min(180, dragTau * 0.75 * invMass));
                body.vAngleDeg += spinPush * dt;
              }

              // Wedge push applies when moving piece pushes INTO/UNDER cg (not when pulling cleanly away)
              let outX = ocx - dragCx;
              let outY = ocy - dragCy;
              let outLen = Math.hypot(outX, outY);
              if (outLen < 3) {
                outX = -state.dragWorldVel.y / dragSpeed;
                outY = state.dragWorldVel.x / dragSpeed;
              } else {
                outX /= outLen;
                outY /= outLen;
              }
              const intoDot = Math.max(0, (state.dragWorldVel.x * outX + state.dragWorldVel.y * outY) / dragSpeed);
              const wedgeAccel = Math.min(dragSpeed * (0.28 + 1.35 * intoDot), avgCell * 4.2) * invMass;
              body.vx += outX * wedgeAccel * dt;
              body.vy += outY * wedgeAccel * dt;

              // Rapid drag pull under a perched single piece can tip it cleanly upside down
              if (
                state.flipEnabled &&
                pieceCount === 1 &&
                !cg.faceDown &&
                dragSpeed > avgCell * 4.5 &&
                contact.ratio >= 0.25 &&
                contact.ratio <= 0.72 &&
                Math.hypot(body.tiltX, body.tiltY) > 0.35 &&
                (!body.flipCheckCooldown || now > body.flipCheckCooldown)
              ) {
                body.flipCheckCooldown = now + 260;
                if (Math.random() < 0.18) {
                  startGroupFlip(cg, false, true, 390);
                  body.vz = Math.max(body.vz, 3.0);
                }
              }
            } else if (!isLargeUprightGroup(cg)) {
              const dragTau = (leverX * state.dragWorldVel.y - leverY * state.dragWorldVel.x) / halfCell;
              body.vWobbleDeg += Math.max(-75, Math.min(75, dragTau * 0.35)) * dt;
            }
          }
        }
      } finally {
        ctx.restore();
      }
    }

    // 2. Integrate ballistic Z-hop (when unsupported), tilt spring, air/table friction, and angular spin
    const G_Z = 16.5;
    for (let i = 0; i < state.scatterAnims.length; i++) {
      const body = state.scatterAnims[i];

      if (!state.physics3DEnabled) {
        body.z = 0;
        body.vz = 0;
        body.tipZ = 0;
        body.vTipZ = 0;
        body.tiltX = 0;
        body.tiltY = 0;
        body.vTiltX = 0;
        body.vTiltY = 0;
        body.wobbleDeg = 0;
        body.vWobbleDeg = 0;
      } else if (!body.supportedByDrag && !body.supportedByCover) {
        const rp = body.group.restPose;
        const floorZ = rp ? rp.hBase : 0;
        const floorTipZ = rp ? rp.hTip : 0;

        body.vz -= G_Z * dt;
        body.z += body.vz * dt;
        if (body.z <= floorZ) {
          if (body.vz < -1.6 && body.bounces < 1) {
            body.z = floorZ;
            body.vz = -body.vz * 0.24;
            body.bounces++;
            body.vTiltX += (Math.random() - 0.5) * 0.45;
            body.vTiltY += (Math.random() - 0.5) * 0.45;
          } else {
            body.z = floorZ;
            body.vz = 0;
          }
        }
        body.vTipZ -= G_Z * dt;
        body.tipZ += body.vTipZ * dt;
        if (body.tipZ <= Math.max(body.z, floorTipZ)) {
          const tipTarget = Math.max(body.z, floorTipZ);
          if (body.vTipZ < -1.6 && body.bounces < 1) {
            body.tipZ = tipTarget;
            body.vTipZ = -body.vTipZ * 0.24;
            body.bounces++;
          } else {
            body.tipZ = tipTarget;
            body.vTipZ = 0;
          }
        }
      }

      const dropFloorZ = body.group.restPose ? body.group.restPose.hBase : 0;
      if (state.physics3DEnabled && body.isDropAnim && body.z <= dropFloorZ + 0.35 && !body.dropCollided) {
        body.dropCollided = true;
        if (state.groups.length <= 400) {
          state.stackDirty = true;
        }
        if (!body.lockedPosition && state.groups.length <= 400) {
          const gIdx = state.groups.indexOf(body.group);
          const aBounds = getGroupWorldBounds(body.group);
          const aCx = (aBounds.minX + aBounds.maxX) * 0.5;
          const aCy = (aBounds.minY + aBounds.maxY) * 0.5;
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          try {
            for (let gi = 0; gi < gIdx; gi++) {
              const lower = state.groups[gi];
              if (lower === state.dragGroup) continue;
              const lBounds = getGroupWorldBounds(lower);
              if (
                lBounds.maxX < aBounds.minX || lBounds.minX > aBounds.maxX ||
                lBounds.maxY < aBounds.minY || lBounds.minY > aBounds.maxY
              ) {
                continue;
              }
              const hit = findOverlapContact(body.group, aBounds, lower, lBounds);
              if (!hit) continue;
              let dx = aCx - hit.cx;
              let dy = aCy - hit.cy;
              let dl = Math.hypot(dx, dy);
              if (dl < 2) {
                const ang = Math.random() * Math.PI * 2;
                dx = Math.cos(ang);
                dy = Math.sin(ang);
                dl = 1;
              }
              const nx = dx / dl;
              const ny = dy / dl;
              const slideSpeed = avgCell * (0.55 + 0.55 * hit.ratio);
              body.vx += nx * slideSpeed;
              body.vy += ny * slideSpeed;
              body.vTiltX += -nx * 1.4;
              body.vTiltY += -ny * 1.4;
              if (body.canRotate) {
                body.vAngleDeg += (Math.random() - 0.5) * 90;
              }
              break;
            }
          } finally {
            ctx.restore();
          }
        }
      }

      if (!body.lockedPosition) {
        const isAirborne = body.z > 0.02;
        const linDrag = Math.exp((body.supportedByDrag ? -11.5 : (isAirborne ? -5.5 : -16.5)) * dt);
        const angDrag = Math.exp((body.supportedByDrag ? -11.0 : (isAirborne ? -5.8 : -17.0)) * dt);

        body.group.x += body.vx * dt;
        body.group.y += body.vy * dt;

        if (body.canRotate && Math.abs(body.vAngleDeg) > 0.2) {
          const gb = getGroupWorldBounds(body.group);
          const gcx = (gb.minX + gb.maxX) / 2;
          const gcy = (gb.minY + gb.maxY) / 2;
          rotateGroupAroundWorldPoint(body.group, gcx, gcy, body.vAngleDeg * dt, false);
        }

        body.vx *= linDrag;
        body.vy *= linDrag;
        body.vAngleDeg *= angDrag;

        // Crisp Coulomb dry friction when touching the table so pieces stop firmly instead of swimming
        if (!isAirborne) {
          const curSpeed = Math.hypot(body.vx, body.vy);
          const frictionDrop = avgCell * (body.supportedByDrag ? 2.2 : 3.8) * dt;
          if (curSpeed <= frictionDrop) {
            body.vx = 0;
            body.vy = 0;
          } else if (curSpeed > 0.001) {
            const k = (curSpeed - frictionDrop) / curSpeed;
            body.vx *= k;
            body.vy *= k;
          }
          const angDrop = (body.supportedByDrag ? 110 : 180) * dt;
          if (Math.abs(body.vAngleDeg) <= angDrop) {
            body.vAngleDeg = 0;
          } else {
            body.vAngleDeg -= Math.sign(body.vAngleDeg) * angDrop;
          }
        }
      }

      if (state.physics3DEnabled) {
        const wobbleK = 38;
        const wobbleDamp = 9.0;
        body.vWobbleDeg += (-wobbleK * body.wobbleDeg - wobbleDamp * body.vWobbleDeg) * dt;
        body.wobbleDeg += body.vWobbleDeg * dt;

        if (!body.supportedByDrag && !body.supportedByCover) {
          const rp = body.group.restPose;
          const targetTiltX = rp ? rp.tiltX : 0;
          const targetTiltY = rp ? rp.tiltY : 0;
          const tiltK = (body.z > (rp ? rp.hBase : 0) + 0.02) ? 15 : 38;
          const tiltDamp = (body.z > (rp ? rp.hBase : 0) + 0.02) ? 5.0 : 9.2;
          body.vTiltX += (-tiltK * (body.tiltX - targetTiltX) - tiltDamp * body.vTiltX) * dt;
          body.vTiltY += (-tiltK * (body.tiltY - targetTiltY) - tiltDamp * body.vTiltY) * dt;
          body.tiltX += body.vTiltX * dt;
          body.tiltY += body.vTiltY * dt;
        } else {
          body.vTiltX *= Math.exp(-8 * dt);
          body.vTiltY *= Math.exp(-8 * dt);
        }
      }
    }

    // 3. Neighbor-to-neighbor sliding collisions (skipped on very large boards > 400 pieces)
    if (state.groups.length <= 400) {
      const dragCoversSet = state.dragCoverGroups.length ? new Set(state.dragCoverGroups) : null;
      const dragBoundsForSkip = state.dragGroup ? getGroupWorldBounds(state.dragGroup) : null;
      const minTriggerSpeed = avgCell * 0.26;
      const minTriggerRelVn = avgCell * 0.22;
      const activeCount = state.scatterAnims.length;

      // Build lightweight spatial hash when multiple bodies are active on non-trivial boards
      let slideGrid = null;
      const slideCellSize = Math.max(32, avgCell * 1.5);
      if (activeCount >= 2 && state.groups.length >= 24) {
        slideGrid = new Map();
        for (let gi = 0; gi < state.groups.length; gi++) {
          const g = state.groups[gi];
          if (g === state.dragGroup || g.pieces.length >= 4 || isLargeUprightGroup(g)) continue;
          const gb = getGroupWorldBounds(g);
          const gx0 = Math.floor(gb.minX / slideCellSize);
          const gx1 = Math.floor(gb.maxX / slideCellSize);
          const gy0 = Math.floor(gb.minY / slideCellSize);
          const gy1 = Math.floor(gb.maxY / slideCellSize);
          for (let gx = gx0; gx <= gx1; gx++) {
            for (let gy = gy0; gy <= gy1; gy++) {
              const key = (gx + 50000) * 100000 + (gy + 50000);
              let bucket = slideGrid.get(key);
              if (!bucket) {
                bucket = [];
                slideGrid.set(key, bucket);
              }
              bucket.push(g);
            }
          }
        }
      }

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      try {
        const seenGroups = slideGrid ? new Set() : null;
        for (let i = 0; i < activeCount; i++) {
          const aBody = state.scatterAnims[i];
          if (aBody.lockedPosition || aBody.z > 0.90 || aBody.chainDepth >= 2) continue;
          const speedA = Math.hypot(aBody.vx, aBody.vy);
          if (speedA < minTriggerSpeed) continue;

          const aBounds = getGroupWorldBounds(aBody.group);
          const aCx = (aBounds.minX + aBounds.maxX) / 2;
          const aCy = (aBounds.minY + aBounds.maxY) / 2;
          const invMa = 1 / (0.85 + 0.45 * (aBody.group.pieces.length - 1));
          const chainAtten = aBody.chainDepth === 0 ? 0.56 : 0.30;
          let hitsThisStep = 0;

          let candidateList = state.groups;
          if (slideGrid) {
            seenGroups.clear();
            candidateList = [];
            const gx0 = Math.floor(aBounds.minX / slideCellSize);
            const gx1 = Math.floor(aBounds.maxX / slideCellSize);
            const gy0 = Math.floor(aBounds.minY / slideCellSize);
            const gy1 = Math.floor(aBounds.maxY / slideCellSize);
            for (let gx = gx0; gx <= gx1; gx++) {
              for (let gy = gy0; gy <= gy1; gy++) {
                const bucket = slideGrid.get((gx + 50000) * 100000 + (gy + 50000));
                if (!bucket) continue;
                for (let bi = 0; bi < bucket.length; bi++) {
                  const cand = bucket[bi];
                  if (seenGroups.has(cand)) continue;
                  seenGroups.add(cand);
                  candidateList.push(cand);
                }
              }
            }
          }

          for (let gi = 0; gi < candidateList.length && hitsThisStep < 2; gi++) {
            const bGroup = candidateList[gi];
            if (bGroup === aBody.group || bGroup === state.dragGroup) continue;
            if (!slideGrid && (bGroup.pieces.length >= 4 || isLargeUprightGroup(bGroup))) continue;

            const bBounds = getGroupWorldBounds(bGroup);
            if (
              bBounds.maxX < aBounds.minX || bBounds.minX > aBounds.maxX ||
              bBounds.maxY < aBounds.minY || bBounds.minY > aBounds.maxY
            ) {
              continue;
            }

            // Never disturb pieces resting underneath the currently grabbed piece
            if (
              dragBoundsForSkip &&
              (!dragCoversSet || !dragCoversSet.has(bGroup)) &&
              bBounds.maxX > dragBoundsForSkip.minX && bBounds.minX < dragBoundsForSkip.maxX &&
              bBounds.maxY > dragBoundsForSkip.minY && bBounds.minY < dragBoundsForSkip.maxY &&
              bGroup.zIndex < state.dragOrigZ
            ) {
              continue;
            }

            const existingB = bodyMap.get(bGroup.id);
            // When both are already active & separated vertically, allow natural overlap instead of phantom hits
            if (existingB && Math.abs(aBody.z - existingB.z) > 0.65 && Math.abs(aBody.tipZ - existingB.tipZ) > 0.70) {
              continue;
            }

            const contact = findOverlapContact(aBody.group, aBounds, bGroup, bBounds);
            if (!contact) continue;

            const bCx = (bBounds.minX + bBounds.maxX) / 2;
            const bCy = (bBounds.minY + bBounds.maxY) / 2;
            let nx = bCx - aCx;
            let ny = bCy - aCy;
            let nLen = Math.hypot(nx, ny);
            if (nLen < 2) {
              nx = speedA > 1 ? aBody.vx / speedA : 1;
              ny = speedA > 1 ? aBody.vy / speedA : 0;
            } else {
              nx /= nLen;
              ny /= nLen;
            }

            const bVx = existingB ? existingB.vx : 0;
            const bVy = existingB ? existingB.vy : 0;
            const relVn = (aBody.vx - bVx) * nx + (aBody.vy - bVy) * ny;

            if (relVn > minTriggerRelVn && !(aBody.hitCooldowns.get(bGroup.id) > now)) {
              aBody.hitCooldowns.set(bGroup.id, now + 150);
              const bBody = existingB || ensurePhysicsBody(bGroup, false, aBody.chainDepth + 1);
              bBody.hitCooldowns.set(aBody.group.id, now + 150);
              bodyMap.set(bGroup.id, bBody);

              const invMb = 1 / (0.85 + 0.45 * (bGroup.pieces.length - 1));
              const restitution = 0.12;
              const impulseMag = ((1 + restitution) * relVn) / (invMa + invMb);

              // A loses full collision momentum; B receives damped momentum due to table friction
              aBody.vx -= impulseMag * invMa * nx * 0.85;
              aBody.vy -= impulseMag * invMa * ny * 0.85;
              bBody.vx += impulseMag * invMb * nx * chainAtten;
              bBody.vy += impulseMag * invMb * ny * chainAtten;
              if (state.physics3DEnabled && relVn > avgCell * 0.75) {
                bBody.tipZ = Math.max(bBody.tipZ, Math.min(0.40, (relVn / avgCell) * 0.25));
              }

              const leverAx = contact.cx - aCx;
              const leverAy = contact.cy - aCy;
              const leverBx = contact.cx - bCx;
              const leverBy = contact.cy - bCy;

              if (aBody.canRotate) {
                const tauA = (leverAx * (-ny) - leverAy * (-nx)) / halfCell;
                aBody.vAngleDeg += tauA * Math.min(75, relVn * 0.32) * invMa;
              }
              if (bBody.canRotate) {
                const tauB = (leverBx * ny - leverBy * nx) / halfCell;
                bBody.vAngleDeg += tauB * Math.min(80, relVn * 0.36) * chainAtten * invMb;
              }
              hitsThisStep++;
            } else if (existingB && contact.ratio > 0.08 && contact.ratio <= 0.45 && speedA > minTriggerSpeed * 1.15) {
              const invMb = 1 / (0.85 + 0.45 * (bGroup.pieces.length - 1));
              const push = avgCell * (0.9 + 1.6 * contact.ratio) * dt;
              aBody.vx -= push * invMa * nx;
              aBody.vy -= push * invMa * ny;
              existingB.vx += push * invMb * nx * 0.65;
              existingB.vy += push * invMb * ny * 0.65;
            }
          }
        }
      } finally {
        ctx.restore();
      }
    }

    // 4. Prune settled bodies
    if (state.physics3DEnabled) {
      state.stackDirty = true;
    }
    const keepCovers = state.dragGroup && state.dragCoverGroups.length ? new Set(state.dragCoverGroups) : null;
    const stillActive = [];
    for (let i = 0; i < state.scatterAnims.length; i++) {
      const body = state.scatterAnims[i];
      const heldByDrag = Boolean(keepCovers && keepCovers.has(body.group));
      const rp = body.group.restPose;
      const floorZ = rp ? rp.hBase : 0;
      const floorTipZ = rp ? rp.hTip : 0;
      const tTiltX = rp ? rp.tiltX : 0;
      const tTiltY = rp ? rp.tiltY : 0;
      const settled =
        !heldByDrag &&
        Math.abs(body.z - floorZ) <= 0.005 &&
        Math.abs(body.tipZ - floorTipZ) <= 0.008 &&
        Math.abs(body.vz) < 0.05 &&
        Math.abs(body.vTipZ) < 0.05 &&
        Math.hypot(body.vx, body.vy) < 4 &&
        Math.abs(body.vAngleDeg) < 2 &&
        Math.hypot(body.tiltX - tTiltX, body.tiltY - tTiltY) < 0.02 &&
        Math.hypot(body.vTiltX, body.vTiltY) < 0.08 &&
        Math.abs(body.wobbleDeg) < 0.15 &&
        Math.abs(body.vWobbleDeg) < 0.5;
      if (!settled) {
        stillActive.push(body);
      }
    }
    state.scatterAnims = stillActive;
    if (!stillActive.length) {
      state.scatterLastTime = 0;
      scheduleSave(250);
    }
  }

  function nudgeOverlappingGroupsOnPickup(pickedGroup, grabWorld) {
    if (!state.puzzle || state.solved || !pickedGroup) return [];
    const now = performance.now();
    const pickedBounds = getGroupWorldBounds(pickedGroup);
    const pickedCx = (pickedBounds.minX + pickedBounds.maxX) / 2;
    const pickedCy = (pickedBounds.minY + pickedBounds.maxY) / 2;
    const pickedZ = pickedGroup.zIndex;
    const avgCell = state.puzzle.avgCellSize || 80;
    const halfCell = Math.max(12, avgCell * 0.5);

    if (!state.physics3DEnabled) {
      const scatterRadius = avgCell * 1.15;
      const nearby = [];
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      try {
        for (let i = 0; i < state.groups.length; i++) {
          const other = state.groups[i];
          if (other === pickedGroup) continue;
          if (other.pieces.length >= 4 || isLargeUprightGroup(other)) continue;
          const ob = getGroupWorldBounds(other);
          if (
            ob.maxX < pickedBounds.minX - scatterRadius || ob.minX > pickedBounds.maxX + scatterRadius ||
            ob.maxY < pickedBounds.minY - scatterRadius || ob.minY > pickedBounds.maxY + scatterRadius
          ) {
            continue;
          }
          const ocx = (ob.minX + ob.maxX) / 2;
          const ocy = (ob.minY + ob.maxY) / 2;
          const clampedX = Math.max(pickedBounds.minX, Math.min(pickedBounds.maxX, ocx));
          const clampedY = Math.max(pickedBounds.minY, Math.min(pickedBounds.maxY, ocy));
          const edgeDist = Math.hypot(ocx - clampedX, ocy - clampedY);
          const contact = edgeDist <= avgCell * 0.45 ? findOverlapContact(pickedGroup, pickedBounds, other, ob) : null;
          if (!contact && edgeDist > scatterRadius) continue;

          const proximity = contact ? 1.0 : Math.max(0.22, 1 - edgeDist / scatterRadius);
          const distSq = (ocx - pickedCx) * (ocx - pickedCx) + (ocy - pickedCy) * (ocy - pickedCy);
          nearby.push({ other, distSq, contact, ocx, ocy, proximity });
        }
      } finally {
        ctx.restore();
      }

      if (!nearby.length) return [];
      nearby.sort((a, b) => a.distSq - b.distSq);

      const limit = Math.min(20, nearby.length);
      for (let i = 0; i < limit; i++) {
        const c = nearby[i];
        const other = c.other;
        let pushX = c.ocx - pickedCx;
        let pushY = c.ocy - pickedCy;
        let pushLen = Math.hypot(pushX, pushY);
        if (pushLen < 4 && c.contact) {
          pushX = c.ocx - c.contact.cx;
          pushY = c.ocy - c.contact.cy;
          pushLen = Math.hypot(pushX, pushY);
        }
        if (pushLen < 3) {
          const randAngle = Math.random() * Math.PI * 2;
          pushX = Math.cos(randAngle);
          pushY = Math.sin(randAngle);
        } else {
          pushX /= pushLen;
          pushY /= pushLen;
        }

        const jitterAngle = (Math.random() - 0.5) * 0.24;
        const jc = Math.cos(jitterAngle);
        const js = Math.sin(jitterAngle);
        const ux = jc * pushX - js * pushY;
        const uy = js * pushX + jc * pushY;

        const invMass = 1 / (0.85 + 0.45 * (other.pieces.length - 1));
        const slipSpeed = avgCell * (1.55 + Math.random() * 0.65) * (0.35 + 0.65 * c.proximity) * invMass;
        const body = ensurePhysicsBody(other, false, 0);
        body.vx += ux * slipSpeed;
        body.vy += uy * slipSpeed;

        if (body.canRotate) {
          const cx = c.contact ? c.contact.cx : pickedCx;
          const cy = c.contact ? c.contact.cy : pickedCy;
          const leverX = cx - c.ocx;
          const leverY = cy - c.ocy;
          const torqueArm = (leverX * uy - leverY * ux) / halfCell;
          const settleSpin = (torqueArm * 34 + (Math.random() - 0.5) * 18) * c.proximity;
          body.vAngleDeg = Math.max(-65, Math.min(65, body.vAngleDeg + settleSpin * invMass));
        }
      }

      if (!state.scatterLastTime) {
        state.scatterLastTime = now;
      }
      state.needsRender = true;
      scheduleSave(350);
      return [];
    }

    const candidates = [];
    const upperPool = [];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    try {
      for (let i = 0; i < state.groups.length; i++) {
        const other = state.groups[i];
        if (other === pickedGroup || other.zIndex <= pickedZ) continue;
        const ob = getGroupWorldBounds(other);
        const contact = findOverlapContact(pickedGroup, pickedBounds, other, ob);
        const ocx = (ob.minX + ob.maxX) / 2;
        const ocy = (ob.minY + ob.maxY) / 2;
        if (contact) {
          const distSq = (ocx - pickedCx) * (ocx - pickedCx) + (ocy - pickedCy) * (ocy - pickedCy);
          candidates.push({ other, distSq, contact, ob, ocx, ocy });
        } else {
          upperPool.push({ other, ob, ocx, ocy });
        }
      }

      if (!candidates.length) return [];

      // Collect transitive upper pieces resting on top of small cover pieces so stacks never swap z-order
      if (state.physics3DEnabled && state.groups.length <= 400) {
        const coverMap = new Map();
        for (let i = 0; i < candidates.length; i++) {
          const cand = candidates[i];
          if (cand.other.pieces.length < 4 && !isLargeUprightGroup(cand.other)) {
            coverMap.set(cand.other.id, cand);
          }
        }
        upperPool.sort((a, b) => a.other.zIndex - b.other.zIndex);
        let addedTransitive = true;
        while (addedTransitive) {
          addedTransitive = false;
          for (let u = 0; u < upperPool.length; u++) {
            const up = upperPool[u];
            if (coverMap.has(up.other.id)) continue;
            if (up.other.pieces.length >= 4 || isLargeUprightGroup(up.other)) continue;
            for (const lower of coverMap.values()) {
              if (lower.other.zIndex >= up.other.zIndex) continue;
              const upperContact = findOverlapContact(lower.other, lower.ob, up.other, up.ob);
              if (upperContact) {
                const distSq = (up.ocx - pickedCx) * (up.ocx - pickedCx) + (up.ocy - pickedCy) * (up.ocy - pickedCy);
                const entry = { other: up.other, distSq, contact: upperContact, ob: up.ob, ocx: up.ocx, ocy: up.ocy, indirect: true };
                coverMap.set(up.other.id, entry);
                candidates.push(entry);
                addedTransitive = true;
                break;
              }
            }
          }
        }
      }
    } finally {
      ctx.restore();
    }

    const coverGroups = candidates
      .map((c) => c.other)
      .filter((g) => g.pieces.length < 4 && !isLargeUprightGroup(g))
      .sort((a, b) => a.zIndex - b.zIndex);

    candidates.sort((a, b) => a.distSq - b.distSq);

    const limit = Math.min(24, candidates.length);
    for (let i = 0; i < limit; i++) {
      const c = candidates[i];
      const other = c.other;
      const ocx = c.ocx;
      const ocy = c.ocy;
      const contact = c.contact;

      let pushX = ocx - pickedCx;
      let pushY = ocy - pickedCy;
      let pushLen = Math.hypot(pushX, pushY);
      if (pushLen < 4) {
        pushX = ocx - contact.cx;
        pushY = ocy - contact.cy;
        pushLen = Math.hypot(pushX, pushY);
      }
      if (pushLen < 3) {
        const randAngle = Math.random() * Math.PI * 2;
        pushX = Math.cos(randAngle);
        pushY = Math.sin(randAngle);
      } else {
        pushX /= pushLen;
        pushY /= pushLen;
      }

      const jitterAngle = (Math.random() - 0.5) * 0.18;
      const jc = Math.cos(jitterAngle);
      const js = Math.sin(jitterAngle);
      const ux = jc * pushX - js * pushY;
      const uy = js * pushX + jc * pushY;

      const leverX = contact.cx - ocx;
      const leverY = contact.cy - ocy;
      const leverLen = Math.hypot(leverX, leverY);
      const tiltDirX = leverLen > 2 ? leverX / leverLen : -ux;
      const tiltDirY = leverLen > 2 ? leverY / leverLen : -uy;

      const canDisplace = other.pieces.length < 4 && !isLargeUprightGroup(other);

      if (canDisplace) {
        const body = ensurePhysicsBody(other, false, c.indirect ? 1 : 0);
        const pieceCount = other.pieces.length;
        const invMass = 1 / (0.85 + 0.45 * (pieceCount - 1));
        // Gentle stationary lift: keep far edge resting on the table unless almost fully atop picked piece
        const indirectScale = c.indirect ? 0.35 : 1;
        const slipSpeed = avgCell * (0.14 + Math.random() * 0.10) * invMass * indirectScale;

        body.vx += ux * slipSpeed;
        body.vy += uy * slipSpeed;
        if (state.physics3DEnabled) {
          const baseLift = !c.indirect && contact.ratio > 0.65 ? ((contact.ratio - 0.65) / 0.35) * 0.72 : 0;
          body.z = Math.max(body.z, baseLift);
          body.vz = Math.max(body.vz, baseLift > 0 ? 1.0 : 0);
          body.tipZ = Math.max(body.tipZ, (0.90 + 0.22 * contact.ratio) * (c.indirect ? 0.72 : 1));
          body.vTipZ = Math.max(body.vTipZ, 1.4 * indirectScale);
          body.bounces = 0;

          body.tiltX += tiltDirX * 0.56 * indirectScale;
          body.tiltY += tiltDirY * 0.56 * indirectScale;
          body.vTiltX += tiltDirX * 0.7 * indirectScale;
          body.vTiltY += tiltDirY * 0.7 * indirectScale;
        }

        if (body.canRotate) {
          const torqueArm = (leverX * uy - leverY * ux) / halfCell;
          const settleSpin = (torqueArm * 26 + (Math.random() - 0.5) * 10) * indirectScale;
          body.vAngleDeg = Math.max(-55, Math.min(55, body.vAngleDeg + settleSpin * invMass));
        }
      } else {
        // Large assembled groups stay completely flat (no 3D lift/tilt/wobble); apply only a very slight flat nudge
        const body = ensurePhysicsBody(other, false, 0);
        body.canRotate = false;
        const tinyScale = Math.min(1, 3 / Math.max(3, other.pieces.length));
        const tinySpeed = avgCell * (0.28 + Math.random() * 0.14) * tinyScale;
        body.vx += ux * tinySpeed;
        body.vy += uy * tinySpeed;
      }
    }

    if (!state.scatterLastTime) {
      state.scatterLastTime = now;
    }
    state.needsRender = true;
    scheduleSave(350);
    return coverGroups;
  }

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 1) {
      e.preventDefault();
    }
    if (state.puzzle && !state.isViewTilting && (e.buttons & 3) === 3 && (e.button === 0 || e.button === 2)) {
      e.preventDefault();
      startViewTilt(getCanvasCoords(e));
    }
  });

  window.addEventListener('mousedown', (e) => {
    if (!state.puzzle || state.isViewTilting) return;
    if ((e.buttons & 3) === 3 && (e.button === 0 || e.button === 2) && (state.dragGroup || state.isPanning || e.target === canvas)) {
      e.preventDefault();
      startViewTilt(getCanvasCoords(e));
    }
  });

  function startViewTilt(pos, pointerId) {
    if (!state.physics3DEnabled) return;
    if (state.dragGroup) {
      releaseDraggedGroup();
      saveGameNow();
    }
    if (state.isPanning) {
      state.isPanning = false;
      state.panButton = -1;
    }
    if (state.isMiddleParting) {
      state.isMiddleParting = false;
      state.middleBrushWorld = null;
      state.middleBrushLastTime = 0;
    }
    state.isViewTilting = true;
    state.viewTiltLast = { x: pos.x, y: pos.y };
    state.viewTilt.lastTime = performance.now();
    canvas.style.cursor = 'all-scroll';
    if (pointerId !== undefined) {
      try { canvas.setPointerCapture(pointerId); } catch (_) {}
    }
    state.needsRender = true;
  }

  function stopViewTilt() {
    if (!state.isViewTilting) return;
    state.isViewTilting = false;
    const twoPi = Math.PI * 2;
    state.viewTilt.yaw = ((state.viewTilt.yaw % twoPi) + twoPi + Math.PI) % twoPi - Math.PI;
    state.viewTilt.targetPitch = getRestViewPitch();
    state.viewTilt.targetYaw = 0;
    state.viewTilt.lastTime = performance.now();
    canvas.style.cursor = 'default';
    state.needsRender = true;
  }

  const activeTouches = new Map();

  function getFirstTwoTouches() {
    let p0 = null;
    let p1 = null;
    for (const pt of activeTouches.values()) {
      if (!p0) {
        p0 = pt;
      } else {
        p1 = pt;
        break;
      }
    }
    return p0 && p1 ? [p0, p1] : null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!state.puzzle) return;
    const pos = getCanvasCoords(e);

    // Multi-touch: two-finger rotation while holding a piece, or pinch-to-zoom & pan on empty board
    if (e.pointerType === 'touch') {
      activeTouches.set(e.pointerId, pos);
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      if (activeTouches.size >= 2) {
        e.preventDefault();
        if (
          state.dragGroup &&
          state.dragPointerId !== -1 &&
          state.dragPointerId !== e.pointerId &&
          state.rotationEnabled &&
          !state.solved &&
          !isLargeUprightGroup(state.dragGroup)
        ) {
          if (state.touchRotatePointerId === -1) {
            const p1 = activeTouches.get(state.dragPointerId);
            if (p1) {
              state.touchRotatePointerId = e.pointerId;
              state.touchRotateLastAngle = Math.atan2(pos.y - p1.y, pos.x - p1.x);
            }
          }
          return;
        }
        if (state.dragGroup) {
          releaseDraggedGroup();
          saveGameNow();
        }
        if (state.isPanning) {
          state.isPanning = false;
          state.panButton = -1;
          state.panPointerId = -1;
        }
        const pair = getFirstTwoTouches();
        if (pair) {
          state.isPinching = true;
          state.pinchLastDist = Math.hypot(pair[1].x - pair[0].x, pair[1].y - pair[0].y);
          state.pinchLastMid = {
            x: (pair[0].x + pair[1].x) * 0.5,
            y: (pair[0].y + pair[1].y) * 0.5
          };
        }
        return;
      }
    }

    if (e.ctrlKey && !state.isViewTilting && !state.isPanning) {
      const viewW = boardContainer.clientWidth || 1;
      const viewH = boardContainer.clientHeight || 1;
      const scale = Math.max(120, Math.min(viewW, viewH) * 0.44);
      let sx = -(pos.x - viewW * 0.5) / scale;
      let sy = -(pos.y - viewH * 0.5) / scale;
      const yaw = state.viewTilt.yaw;
      if (Math.abs(yaw) > 0.0004) {
        const cy = Math.cos(-yaw);
        const syRot = Math.sin(-yaw);
        const wx = sx * cy - sy * syRot;
        const wy = sx * syRot + sy * cy;
        sx = wx;
        sy = wy;
      }
      const r = Math.hypot(sx, sy);
      if (r > 1.55) {
        sx = (sx / r) * 1.55;
        sy = (sy / r) * 1.55;
      } else if (r < 0.08) {
        sx = 0;
        sy = 0.22;
      }
      state.light.dirX = sx;
      state.light.dirY = sy;
      state.needsRender = true;
    }

    // Simultaneous Left + Right mouse buttons: 3D view tilt & orbit
    if ((e.buttons & 3) === 3 && (e.button === 0 || e.button === 2)) {
      e.preventDefault();
      startViewTilt(pos, e.pointerId);
      return;
    }

    // Middle button (1): Push puzzles permanently aside like a finger sweep during gameplay
    if (e.button === 1) {
      e.preventDefault();
      if (state.dragGroup || state.isPanning || state.isViewTilting) return;
      if (!state.solved) {
        const now = performance.now();
        while (state.scatterAnims.length) {
          settleScatterAnimForGroup(state.scatterAnims[0].group);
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
      if (state.dragGroup || state.isMiddleParting || state.isViewTilting) return;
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
        const now = performance.now();
        settleScatterAnimForGroup(hitGroup);
        state.dragOrigZ = hitGroup.zIndex;
        if (hitGroup.faceDown) {
          startGroupFlip(hitGroup, true, false, 290);
        }
        state.dragCoverGroups = nudgeOverlappingGroupsOnPickup(hitGroup, world);
        state.dragGroup = hitGroup;
        state.dragPointerId = e.pointerId;
        state.touchRotatePointerId = -1;
        state.dragOffset = {
          x: world.x - hitGroup.x,
          y: world.y - hitGroup.y
        };
        state.dragStartScreen = { x: pos.x, y: pos.y };
        state.dragMovedPx = 0;
        state.dragPrevWorld = { x: world.x, y: world.y };
        state.dragPrevTime = now;
        state.dragPickupTime = now;
        state.dragHeightW = 0;
        state.dragHeightLastTime = now;
        state.dragWorldVel = { x: 0, y: 0 };
        bringGroupToFront(hitGroup);
        state.stackDirty = true;
        canvas.style.cursor = 'grabbing';
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        state.needsRender = true;
      } else if (e.pointerType === 'touch') {
        // One-finger drag on empty board pans on touchscreens (PC mouse LMB behavior stays unchanged)
        state.isPanning = true;
        state.panButton = 0;
        state.panPointerId = e.pointerId;
        state.panLast = pos;
      }
    }
  });

  function releaseDraggedGroup() {
    if (!state.dragGroup) return false;
    const releasedGroup = state.dragGroup;
    const wasClick = state.dragMovedPx <= 5;
    if (!state.solved && state.dragCoverGroups.length) {
      pruneDragCoverGroups();
      if (state.dragCoverGroups.length) {
        const coverSet = new Set(state.dragCoverGroups);
        const relIdx = state.groups.indexOf(releasedGroup);
        if (relIdx !== -1) {
          let lowestCoverIdx = state.groups.length;
          for (let i = 0; i < state.groups.length; i++) {
            if (coverSet.has(state.groups[i])) {
              lowestCoverIdx = i;
              break;
            }
          }
          if (lowestCoverIdx < relIdx) {
            state.groups.splice(relIdx, 1);
            state.groups.splice(lowestCoverIdx, 0, releasedGroup);
            for (let i = 0; i < state.groups.length; i++) {
              state.groups[i].zIndex = i + 1;
            }
            state.maxZ = state.groups.length + 1;
          }
        }
      }
    }
    state.dragCoverGroups = [];
    state.dragPrevWorld = null;
    state.dragHeightW = 0;
    state.dragHeightLastTime = 0;
    state.dragWorldVel = { x: 0, y: 0 };
    state.dragGroup = null;
    state.dragPointerId = -1;
    state.touchRotatePointerId = -1;
    clearWheelRotateFocus();
    state.stackDirty = true;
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
    if (state.isViewTilting && (e.buttons & 3) !== 3) {
      stopViewTilt();
    }
    if (state.isPanning && (e.buttons & 2) === 0) {
      state.isPanning = false;
      state.panButton = -1;
      canvas.style.cursor = 'default';
    }
    if (e.button === 0 && state.dragGroup) {
      if (releaseDraggedGroup()) {
        saveGameNow();
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!state.puzzle) return;
    const pos = getCanvasCoords(e);

    if (e.pointerType === 'touch' && activeTouches.has(e.pointerId)) {
      activeTouches.set(e.pointerId, pos);
      if (state.touchRotatePointerId !== -1 && state.dragGroup) {
        if (isLargeUprightGroup(state.dragGroup)) {
          state.touchRotatePointerId = -1;
          return;
        }
        const p1 = activeTouches.get(state.dragPointerId);
        const p2 = activeTouches.get(state.touchRotatePointerId);
        if (e.pointerId === state.touchRotatePointerId) {
          if (p1 && p2) {
            const curAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
            let dRad = curAngle - state.touchRotateLastAngle;
            if (dRad > Math.PI) dRad -= Math.PI * 2;
            else if (dRad < -Math.PI) dRad += Math.PI * 2;
            state.touchRotateLastAngle = curAngle;
            const deltaDeg = dRad * (180 / Math.PI) * 1.4;
            if (Math.abs(deltaDeg) > 0.01) {
              const pivotW = screenToWorld(p1.x, p1.y);
              const isLargeGroup = state.lockLargeUpright && state.dragGroup.pieces.length >= state.largeLockMinPieces;
              const prevDist0 = angularDistanceDeg(state.dragGroup.angleDeg, 0);
              rotateGroupAroundWorldPoint(state.dragGroup, pivotW.x, pivotW.y, deltaDeg, false);
              if (isLargeGroup) {
                const nextDist0 = angularDistanceDeg(state.dragGroup.angleDeg, 0);
                // If a large group rotates into upright (within 3.5° of 0° or crossed 0°), snap to exact 0° and lock
                if (nextDist0 <= 3.5 || (prevDist0 < 45 && nextDist0 < 45 && Math.sign(shortestAngleDeltaDeg(0, state.dragGroup.angleDeg - deltaDeg)) !== Math.sign(shortestAngleDeltaDeg(0, state.dragGroup.angleDeg)))) {
                  const fixDelta = shortestAngleDeltaDeg(state.dragGroup.angleDeg, 0);
                  rotateGroupAroundWorldPoint(state.dragGroup, pivotW.x, pivotW.y, fixDelta, false);
                  state.touchRotatePointerId = -1;
                }
              }
              state.dragOffset = {
                x: pivotW.x - state.dragGroup.x,
                y: pivotW.y - state.dragGroup.y
              };
              state.needsRender = true;
            }
          }
          return;
        }
        if (e.pointerId === state.dragPointerId && p1 && p2) {
          state.touchRotateLastAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        }
      }
      if (state.isPinching) {
        if (activeTouches.size >= 2) {
          const pair = getFirstTwoTouches();
          if (pair) {
            const curMidX = (pair[0].x + pair[1].x) * 0.5;
            const curMidY = (pair[0].y + pair[1].y) * 0.5;
            const curDist = Math.hypot(pair[1].x - pair[0].x, pair[1].y - pair[0].y);
            if (state.pinchLastMid) {
              state.camera.x += curMidX - state.pinchLastMid.x;
              state.camera.y += curMidY - state.pinchLastMid.y;
            }
            if (state.wheelZoomEnabled && state.pinchLastDist > 6 && curDist > 6) {
              const factor = curDist / state.pinchLastDist;
              setZoomAt(state.camera.zoom * factor, curMidX, curMidY);
            } else {
              state.needsRender = true;
            }
            state.pinchLastDist = curDist;
            state.pinchLastMid = { x: curMidX, y: curMidY };
          }
        }
        return;
      }
    }

    if (e.ctrlKey && !state.isViewTilting && !state.isPanning) {
      const viewW = boardContainer.clientWidth || 1;
      const viewH = boardContainer.clientHeight || 1;
      const scale = Math.max(120, Math.min(viewW, viewH) * 0.44);
      let sx = -(pos.x - viewW * 0.5) / scale;
      let sy = -(pos.y - viewH * 0.5) / scale;
      const yaw = state.viewTilt.yaw;
      if (Math.abs(yaw) > 0.0004) {
        const cy = Math.cos(-yaw);
        const syRot = Math.sin(-yaw);
        const wx = sx * cy - sy * syRot;
        const wy = sx * syRot + sy * cy;
        sx = wx;
        sy = wy;
      }
      const r = Math.hypot(sx, sy);
      if (r > 1.55) {
        sx = (sx / r) * 1.55;
        sy = (sy / r) * 1.55;
      } else if (r < 0.08) {
        sx = 0;
        sy = 0.22;
      }
      state.light.dirX = sx;
      state.light.dirY = sy;
      state.needsRender = true;
    }

    if (!state.isViewTilting && (e.buttons & 3) === 3 && (state.dragGroup || state.isPanning || e.target === canvas)) {
      startViewTilt(pos, e.pointerId);
      return;
    }

    // Ensure LPM+RPM view tilt releases back to flat overhead as soon as either button is released
    if (state.isViewTilting) {
      if ((e.buttons & 3) !== 3) {
        stopViewTilt();
      } else {
        const dx = pos.x - state.viewTiltLast.x;
        const dy = pos.y - state.viewTiltLast.y;
        state.viewTiltLast = pos;
        const vt = state.viewTilt;
        vt.targetYaw += dx * 0.0055;
        vt.targetPitch = Math.max(0.04, Math.min(0.82, vt.targetPitch - dy * 0.0045));
        state.needsRender = true;
        return;
      }
    }

    // Ensure LPM release is caught even if another button is pressed (mouse only)
    if (state.dragGroup && e.pointerType !== 'touch' && (e.buttons & 1) === 0) {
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
      if (state.panButton === 2) {
        if ((e.buttons & 2) === 0) {
          state.isPanning = false;
          state.panButton = -1;
          state.panPointerId = -1;
          canvas.style.cursor = 'default';
        } else {
          const dx = pos.x - state.panLast.x;
          const dy = pos.y - state.panLast.y;
          state.camera.x += dx;
          state.camera.y += dy;
          state.panLast = pos;
          state.needsRender = true;
          return;
        }
      } else if (state.panButton === 0 && e.pointerId === state.panPointerId) {
        const dx = pos.x - state.panLast.x;
        const dy = pos.y - state.panLast.y;
        state.camera.x += dx;
        state.camera.y += dy;
        state.panLast = pos;
        state.needsRender = true;
        return;
      }
    }

    if (state.dragGroup) {
      if (e.pointerType === 'touch' && state.dragPointerId !== -1 && e.pointerId !== state.dragPointerId) {
        return;
      }
      const world = screenToWorld(pos.x, pos.y);
      const now = performance.now();
      if (state.dragPrevWorld && state.dragPrevTime) {
        const moveDt = Math.max(0.004, Math.min(0.08, (now - state.dragPrevTime) / 1000));
        const instVx = (world.x - state.dragPrevWorld.x) / moveDt;
        const instVy = (world.y - state.dragPrevWorld.y) / moveDt;
        const maxDragV = (state.puzzle.avgCellSize || 80) * 14;
        const clampedVx = Math.max(-maxDragV, Math.min(maxDragV, instVx));
        const clampedVy = Math.max(-maxDragV, Math.min(maxDragV, instVy));
        state.dragWorldVel.x = state.dragWorldVel.x * 0.45 + clampedVx * 0.55;
        state.dragWorldVel.y = state.dragWorldVel.y * 0.45 + clampedVy * 0.55;
      }
      state.dragPrevWorld = { x: world.x, y: world.y };
      state.dragPrevTime = now;
      state.dragMovedPx = Math.max(
        state.dragMovedPx,
        Math.hypot(pos.x - state.dragStartScreen.x, pos.y - state.dragStartScreen.y)
      );
      state.dragGroup.x = world.x - state.dragOffset.x;
      state.dragGroup.y = world.y - state.dragOffset.y;
      if (state.dragCoverGroups.length) {
        const clearDist = Math.max(48, (state.puzzle.avgCellSize || 80) * 1.15);
        if (state.dragMovedPx > clearDist) {
          state.dragCoverGroups = [];
        } else if (now - state.lastCoverPruneAt >= 60) {
          state.lastCoverPruneAt = now;
          pruneDragCoverGroups();
        }
      }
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

    if (e.pointerType === 'touch') {
      activeTouches.delete(e.pointerId);
      if (e.pointerId === state.touchRotatePointerId) {
        state.touchRotatePointerId = -1;
        return;
      }
      if (state.isPinching && activeTouches.size < 2) {
        state.isPinching = false;
        state.pinchLastDist = 0;
        state.pinchLastMid = null;
        changed = true;
      }
    }

    if (state.isViewTilting && ((e.buttons & 3) !== 3 || e.type === 'pointercancel')) {
      stopViewTilt();
    }

    if (state.isMiddleParting && (e.button === 1 || e.type === 'pointercancel')) {
      state.isMiddleParting = false;
      state.middleBrushWorld = null;
      state.middleBrushLastTime = 0;
      canvas.style.cursor = 'default';
      changed = true;
    }

    if (
      state.isPanning &&
      (
        (state.panButton === 0 && e.pointerId === state.panPointerId) ||
        (state.panButton !== 0 && e.button === state.panButton) ||
        e.type === 'pointercancel'
      )
    ) {
      state.isPanning = false;
      state.panButton = -1;
      state.panPointerId = -1;
      canvas.style.cursor = 'default';
      changed = true;
    }

    if (
      state.dragGroup &&
      (
        (e.pointerType === 'touch' && (e.pointerId === state.dragPointerId || e.type === 'pointercancel')) ||
        (e.pointerType !== 'touch' && (e.button === 0 || e.type === 'pointercancel'))
      )
    ) {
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
  window.addEventListener('blur', () => {
    activeTouches.clear();
    state.isPinching = false;
    state.pinchLastDist = 0;
    state.pinchLastMid = null;
    state.dragPointerId = -1;
    state.touchRotatePointerId = -1;
    stopViewTilt();
    if (state.isPanning) {
      state.isPanning = false;
      state.panButton = -1;
      state.panPointerId = -1;
      canvas.style.cursor = 'default';
    }
  });

  function clearWheelRotateFocus() {
    if (state.wheelRotateTimer) {
      clearTimeout(state.wheelRotateTimer);
      state.wheelRotateTimer = null;
    }
    state.wheelRotateGroup = null;
  }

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
        const step = e.shiftKey ? 1 : state.rotationSpeedDeg;
        const deltaDeg = (e.deltaY > 0 ? 1 : -1) * step;
        state.lastPieceRotateWheelAt = now;
        rotateGroupAroundWorldPoint(targetGroup, world.x, world.y, deltaDeg, !e.shiftKey);
        if (state.snapOnRotate && !state.dragGroup && trySnapAndMerge(targetGroup)) {
          clearWheelRotateFocus();
          state.lastSnapMergeAt = now;
          saveGameNow();
        } else {
          if (!state.dragGroup) {
            if (state.wheelRotateGroup !== targetGroup) {
              dragBgValid = false;
            }
            state.wheelRotateGroup = targetGroup;
            if (state.wheelRotateTimer) clearTimeout(state.wheelRotateTimer);
            state.wheelRotateTimer = setTimeout(() => {
              state.wheelRotateTimer = null;
              state.wheelRotateGroup = null;
              dragBgValid = false;
              if (state.physics3DEnabled && state.puzzle && !state.solved) {
                state.stackDirty = true;
              }
              state.needsRender = true;
            }, 220);
          }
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

  function syncZoomDockState() {
    const locked = !state.wheelZoomEnabled;
    if (btnWheelZoomLock) {
      btnWheelZoomLock.classList.toggle('locked', locked);
      btnWheelZoomLock.setAttribute('aria-pressed', locked ? 'true' : 'false');
      const tip = tr(locked ? 'zoomLockLockedTitle' : 'zoomLockActiveTitle');
      btnWheelZoomLock.title = tip;
      btnWheelZoomLock.setAttribute('aria-label', tip);
    }
    if (zoomSliderWrap) {
      zoomSliderWrap.hidden = !locked;
    }
    if (verticalZoomSlider) {
      verticalZoomSlider.value = String(zoomToSliderValue(state.camera.zoom));
    }
  }

  function applyWheelZoomEnabled(enabled, persist = true) {
    state.wheelZoomEnabled = Boolean(enabled);
    updateWheelHintText();
    syncZoomDockState();
    if (persist) {
      try {
        localStorage.setItem(WHEEL_ZOOM_STORAGE_KEY, state.wheelZoomEnabled ? '1' : '0');
      } catch (_) {}
    }
  }

  function applyPhysics3DEnabled(enabled, persist = true) {
    state.physics3DEnabled = Boolean(enabled);
    if (optPhysics3D) {
      optPhysics3D.checked = state.physics3DEnabled;
    }
    if (!state.physics3DEnabled) {
      resetViewTiltImmediate();
      for (let i = 0; i < state.groups.length; i++) {
        state.groups[i].restPose = null;
      }
      for (let i = 0; i < state.scatterAnims.length; i++) {
        const b = state.scatterAnims[i];
        b.z = 0;
        b.vz = 0;
        b.tipZ = 0;
        b.vTipZ = 0;
        b.tiltX = 0;
        b.tiltY = 0;
        b.vTiltX = 0;
        b.vTiltY = 0;
        b.wobbleDeg = 0;
        b.vWobbleDeg = 0;
      }
    } else {
      state.stackDirty = true;
    }
    if (persist) {
      try {
        localStorage.setItem(PHYSICS_3D_STORAGE_KEY, state.physics3DEnabled ? '1' : '0');
      } catch (_) {}
    }
    state.needsRender = true;
  }

  function applySnapOnRotate(enabled, persist = true) {
    state.snapOnRotate = Boolean(enabled);
    if (optSnapOnRotate) {
      optSnapOnRotate.checked = state.snapOnRotate;
    }
    if (persist) {
      try {
        localStorage.setItem(SNAP_ON_ROTATE_STORAGE_KEY, state.snapOnRotate ? '1' : '0');
      } catch (_) {}
    }
  }

  function applyFlipEnabled(enabled, persist = true) {
    state.flipEnabled = Boolean(enabled);
    if (optFlipEnabled) {
      optFlipEnabled.checked = state.flipEnabled;
    }
    if (!state.flipEnabled && state.groups.length) {
      let flippedAny = false;
      for (let i = 0; i < state.groups.length; i++) {
        const g = state.groups[i];
        if (g.faceDown) {
          startGroupFlip(g, true, false, 340);
          flippedAny = true;
        }
      }
      if (flippedAny) {
        scheduleSave(150);
      }
    }
    if (persist) {
      try {
        localStorage.setItem(FLIP_ENABLED_STORAGE_KEY, state.flipEnabled ? '1' : '0');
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
    syncZoomDockState();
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
    applyWheelZoomEnabled(false, true);
    applyFlipEnabled(true, true);
    applyPhysics3DEnabled(true, true);
    applySnapOnRotate(false, true);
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
      applyWheelZoomEnabled(wheelZoomRaw === null ? false : wheelZoomRaw === '1', false);
      const flipRaw = localStorage.getItem(FLIP_ENABLED_STORAGE_KEY);
      applyFlipEnabled(flipRaw === null ? true : flipRaw === '1', false);
      const p3dRaw = localStorage.getItem(PHYSICS_3D_STORAGE_KEY);
      applyPhysics3DEnabled(p3dRaw === null ? true : p3dRaw === '1', false);
      const snapRotRaw = localStorage.getItem(SNAP_ON_ROTATE_STORAGE_KEY);
      applySnapOnRotate(snapRotRaw === '1', false);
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
      applyWheelZoomEnabled(false, false);
      applyFlipEnabled(true, false);
      applyPhysics3DEnabled(true, false);
      applySnapOnRotate(false, false);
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

  if (optFlipEnabled) {
    optFlipEnabled.addEventListener('change', () => {
      applyFlipEnabled(optFlipEnabled.checked, true);
    });
  }

  if (optPhysics3D) {
    optPhysics3D.addEventListener('change', () => {
      applyPhysics3DEnabled(optPhysics3D.checked, true);
    });
  }

  if (optSnapOnRotate) {
    optSnapOnRotate.addEventListener('change', () => {
      applySnapOnRotate(optSnapOnRotate.checked, true);
    });
  }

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
    clearWheelRotateFocus();
    resetPieceAtlas();
    state.backingStyle = null;
    state.puzzle = null;
    state.serializedPuzzle = null;
    state.groups = [];
    state.dragGroup = null;
    state.dragCoverGroups = [];
    state.isPanning = false;
    state.panButton = -1;
    resetViewTiltImmediate();
    state.snapFlashes = [];
    state.scatterAnims = [];
    state.scatterLastTime = 0;
    state.flipAnims = [];
    state.winCelebration = null;
    resetSolvedHover();
    state.solved = false;
    state.previewGridEnabled = false;
    state.pendingSetup = null;

    statsPanel.hidden = true;
    previewBox.hidden = true;
    previewBox.classList.remove('mobile-half-preview');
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
    if (btnMobilePreview) {
      btnMobilePreview.classList.remove('active');
      btnMobilePreview.setAttribute('aria-pressed', 'false');
    }
    btnPreviewGrid.classList.remove('active');
    btnNewGame.disabled = true;
    btnPreview.disabled = true;
    btnPreviewGrid.disabled = true;
    btnCenter.disabled = true;
    btnShuffle.disabled = true;
    btnZoomIn.disabled = true;
    btnZoomOut.disabled = true;

    welcomeOverlay.hidden = false;
    if (zoomDock) zoomDock.hidden = true;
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

  function dropAllPiecesFromAbove() {
    if (!state.puzzle || state.solved || !state.groups.length) return;
    if (state.dragGroup) {
      releaseDraggedGroup();
    }
    state.scatterAnims = [];
    state.flipAnims = [];
    state.dragCoverGroups = [];
    clearWheelRotateFocus();

    const minLargePieces = Math.max(2, state.largeLockMinPieces || 5);
    const keepLargeGroup = (g) => isLargeUprightGroup(g) || g.pieces.length >= minLargePieces;
    const stationaryGroups = [];
    const dropGroups = [];
    for (let i = 0; i < state.groups.length; i++) {
      const g = state.groups[i];
      if (keepLargeGroup(g)) {
        stationaryGroups.push(g);
      } else {
        dropGroups.push(g);
      }
    }
    if (!dropGroups.length) return;

    for (let i = dropGroups.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = dropGroups[i];
      dropGroups[i] = dropGroups[j];
      dropGroups[j] = tmp;
    }

    state.groups = stationaryGroups.concat(dropGroups);
    const n = state.groups.length;

    const avgCell = state.puzzle.avgCellSize || 80;
    const viewW = boardContainer.clientWidth || 800;
    const viewH = boardContainer.clientHeight || 600;
    const pieceScreenHalf = Math.max(18, Math.min(72, avgCell * state.camera.zoom * 0.55));
    const padX = Math.max(pieceScreenHalf, viewW * 0.15);
    const padY = Math.max(pieceScreenHalf, viewH * 0.15);
    const minSx = padX;
    const maxSx = Math.max(minSx + 40, viewW - padX);
    const minSy = padY;
    const maxSy = Math.max(minSy + 40, viewH - padY);

    let previewExcl = null;
    if (!previewBox.hidden) {
      const bRect = boardContainer.getBoundingClientRect();
      const pRect = previewBox.getBoundingClientRect();
      if (pRect.width > 0 && pRect.height > 0) {
        const margin = Math.max(16, avgCell * state.camera.zoom * 0.45);
        previewExcl = {
          x0: pRect.left - bRect.left - margin,
          y0: pRect.top - bRect.top - margin,
          x1: pRect.right - bRect.left + margin,
          y1: pRect.bottom - bRect.top + margin
        };
      }
    }

    for (let i = 0; i < stationaryGroups.length; i++) {
      stationaryGroups[i].zIndex = i + 1;
    }

    for (let i = 0; i < dropGroups.length; i++) {
      const group = dropGroups[i];
      group.zIndex = stationaryGroups.length + i + 1;
      group.restPose = null;

      if (state.rotationEnabled && !isLargeUprightGroup(group)) {
        group.angleDeg = Math.round(Math.random() * 359);
      }
      if (state.flipEnabled && group.pieces.length === 1) {
        group.faceDown = Math.random() < 0.35;
      }

      const lb = group.localBounds;
      const lCx = (lb.minX + lb.maxX) * 0.5;
      const lCy = (lb.minY + lb.maxY) * 0.5;
      const rotC = rotateLocal(lCx, lCy, group.angleDeg);

      let sx = minSx + Math.random() * (maxSx - minSx);
      let sy = minSy + Math.random() * (maxSy - minSy);
      if (previewExcl) {
        for (let attempt = 0; attempt < 14; attempt++) {
          if (sx < previewExcl.x0 || sx > previewExcl.x1 || sy < previewExcl.y0 || sy > previewExcl.y1) {
            break;
          }
          sx = minSx + Math.random() * (maxSx - minSx);
          sy = minSy + Math.random() * (maxSy - minSy);
        }
      }
      const targetWorld = screenToWorld(sx, sy);
      group.x = targetWorld.x - rotC.x;
      group.y = targetWorld.y - rotC.y;

      const body = ensurePhysicsBody(group, false, 0);
      body.isDropAnim = state.physics3DEnabled;
      body.dropCollided = false;
      if (state.physics3DEnabled) {
        body.z = 2.6 + (i / Math.max(1, dropGroups.length)) * 3.8 + Math.random() * 0.9;
        body.vz = -(2.4 + Math.random() * 2.0);
        body.tipZ = body.z + (Math.random() - 0.5) * 0.35;
        body.vTipZ = body.vz;
        body.tiltX = (Math.random() - 0.5) * 0.35;
        body.tiltY = (Math.random() - 0.5) * 0.35;
      } else {
        body.z = 0;
        body.vz = 0;
        body.tipZ = 0;
        body.vTipZ = 0;
        body.tiltX = 0;
        body.tiltY = 0;
      }
      body.vx = (Math.random() - 0.5) * avgCell * 1.1;
      body.vy = (Math.random() - 0.5) * avgCell * 1.1;
      body.vAngleDeg = body.canRotate ? (Math.random() - 0.5) * 140 : 0;
      body.bounces = 0;
    }

    state.maxZ = n + 1;
    state.scatterLastTime = performance.now();
    state.stackDirty = true;
    state.needsRender = true;
    scheduleSave(400);
  }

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

  function syncPreviewButtons() {
    const isOpen = !previewBox.hidden;
    btnPreview.classList.toggle('active', isOpen);
    if (btnMobilePreview) {
      btnMobilePreview.classList.toggle('active', isOpen);
      btnMobilePreview.setAttribute('aria-pressed', isOpen ? 'true' : 'false');
    }
  }

  function applyMobileHalfPreviewSize() {
    const header = previewBox.querySelector('.preview-header');
    const headerH = header ? header.offsetHeight : 31;
    const fullW = Math.max(160, boardContainer.clientWidth - 16);
    const maxHalfH = Math.max(120, Math.floor(boardContainer.clientHeight * 0.5));
    const aspect = getPreviewImageAspect();
    const idealH = Math.round((fullW - 2) / aspect) + headerH + 2;
    const targetH = Math.max(110, Math.min(idealH, maxHalfH));
    previewBox.classList.add('mobile-half-preview');
    previewBox.style.width = `${fullW}px`;
    previewBox.style.height = `${targetH}px`;
    layoutPreviewStage();
    drawPreviewGrid();
  }

  btnPreview.addEventListener('click', () => {
    const willShow = previewBox.hidden;
    previewBox.hidden = !willShow;
    if (!willShow) {
      previewBox.classList.remove('mobile-half-preview');
    } else if (window.innerWidth <= 768) {
      applyMobileHalfPreviewSize();
    } else {
      previewBox.classList.remove('mobile-half-preview');
      applyPreviewSize(state.previewWidth, state.previewHeight);
    }
    syncPreviewButtons();
    drawPreviewGrid();
    scheduleSave(100);
  });

  if (btnMobilePreview) {
    btnMobilePreview.addEventListener('click', () => {
      const willShow = previewBox.hidden;
      if (willShow) {
        previewBox.hidden = false;
        applyMobileHalfPreviewSize();
      } else {
        previewBox.hidden = true;
        previewBox.classList.remove('mobile-half-preview');
      }
      syncPreviewButtons();
      scheduleSave(100);
    });
  }

  btnPreviewGrid.addEventListener('click', () => {
    state.previewGridEnabled = !state.previewGridEnabled;
    btnPreviewGrid.classList.toggle('active', state.previewGridEnabled);
    if (state.previewGridEnabled && previewBox.hidden) {
      previewBox.hidden = false;
      if (window.innerWidth <= 768) {
        applyMobileHalfPreviewSize();
      }
      syncPreviewButtons();
    }
    drawPreviewGrid();
    scheduleSave(100);
  });

  previewImg.addEventListener('load', drawPreviewGrid);

  btnClosePreview.addEventListener('click', () => {
    previewBox.hidden = true;
    previewBox.classList.remove('mobile-half-preview');
    syncPreviewButtons();
    scheduleSave(100);
  });

  btnCenter.addEventListener('click', () => {
    centerView();
    saveGameNow();
  });

  btnShuffle.addEventListener('click', () => {
    dropAllPiecesFromAbove();
  });

  btnZoomIn.addEventListener('click', () => {
    setZoomAt(state.camera.zoom * 1.2, boardContainer.clientWidth / 2, boardContainer.clientHeight / 2);
  });

  btnZoomOut.addEventListener('click', () => {
    setZoomAt(state.camera.zoom / 1.2, boardContainer.clientWidth / 2, boardContainer.clientHeight / 2);
  });

  if (zoomDock) {
    zoomDock.addEventListener('pointerdown', (e) => e.stopPropagation());
    zoomDock.addEventListener('mousedown', (e) => e.stopPropagation());
  }

  if (btnWheelZoomLock) {
    btnWheelZoomLock.addEventListener('click', () => {
      applyWheelZoomEnabled(!state.wheelZoomEnabled, true);
    });
  }

  if (verticalZoomSlider) {
    verticalZoomSlider.addEventListener('input', () => {
      if (!state.puzzle) return;
      setZoomAt(
        sliderValueToZoom(verticalZoomSlider.value),
        boardContainer.clientWidth / 2,
        boardContainer.clientHeight / 2
      );
    });
  }

  // =========================================================================
  // Renderer
  // =========================================================================

  let _dotPatternCanvas = null;
  let _dotPattern = null;
  let _dotPatternStep = 0;
  let _dotPatternColor = '';

  function drawBackgroundDots(viewW, viewH) {
    const stepScreen = 44 * state.camera.zoom;
    if (stepScreen < 14) return;

    const themeCfg = BOARD_THEMES[state.boardTheme] || BOARD_THEMES[DEFAULT_BOARD_THEME];
    const dotColor = themeCfg.dotColor;

    const tilted = state.physics3DEnabled && (state.viewTilt.pitch > 0.0004 || Math.abs(state.viewTilt.yaw) > 0.0004);
    if (!tilted) {
      const qStep = Math.max(14, Math.round(stepScreen * 2) / 2);
      if (!_dotPattern || _dotPatternStep !== qStep || _dotPatternColor !== dotColor) {
        if (!_dotPatternCanvas) {
          _dotPatternCanvas = document.createElement('canvas');
        }
        const tilePx = Math.max(14, Math.round(qStep));
        _dotPatternCanvas.width = tilePx;
        _dotPatternCanvas.height = tilePx;
        const pCtx = _dotPatternCanvas.getContext('2d');
        pCtx.clearRect(0, 0, tilePx, tilePx);
        pCtx.fillStyle = dotColor;
        pCtx.fillRect(0, 0, 2, 2);
        _dotPattern = ctx.createPattern(_dotPatternCanvas, 'repeat');
        _dotPatternStep = qStep;
        _dotPatternColor = dotColor;
      }
      const tilePx = _dotPatternCanvas.width;
      const offsetX = (((state.camera.x - 1) % tilePx) + tilePx) % tilePx;
      const offsetY = (((state.camera.y - 1) % tilePx) + tilePx) % tilePx;
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.fillStyle = _dotPattern;
      ctx.fillRect(-offsetX, -offsetY, viewW + tilePx, viewH + tilePx);
      ctx.restore();
      return;
    }

    ctx.fillStyle = dotColor;
    const c0 = screenToWorld(0, 0);
    const c1 = screenToWorld(viewW, 0);
    const c2 = screenToWorld(viewW, viewH);
    const c3 = screenToWorld(0, viewH);
    const minX = Math.min(c0.x, c1.x, c2.x, c3.x);
    const maxX = Math.max(c0.x, c1.x, c2.x, c3.x);
    const minY = Math.min(c0.y, c1.y, c2.y, c3.y);
    const maxY = Math.max(c0.y, c1.y, c2.y, c3.y);
    const worldStep = 44;
    const ix0 = Math.floor(minX / worldStep);
    const ix1 = Math.ceil(maxX / worldStep);
    const iy0 = Math.floor(minY / worldStep);
    const iy1 = Math.ceil(maxY / worldStep);
    if ((ix1 - ix0) * (iy1 - iy0) > 12000) return;

    const pitch = state.viewTilt.pitch;
    const yaw = state.viewTilt.yaw;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const D = getViewPerspectiveDist(viewH);
    const halfW = viewW * 0.5;
    const halfH = viewH * 0.5;
    const zoom = state.camera.zoom;
    const camX = state.camera.x;
    const camY = state.camera.y;

    ctx.beginPath();
    for (let ix = ix0; ix <= ix1; ix++) {
      const px0 = ix * worldStep * zoom + camX - halfW;
      for (let iy = iy0; iy <= iy1; iy++) {
        const py0 = iy * worldStep * zoom + camY - halfH;
        const rx = px0 * cosY - py0 * sinY;
        const ry = px0 * sinY + py0 * cosY;
        const dist = D - ry * sinP;
        if (dist < D * 0.14) continue;
        const persp = D / dist;
        const sx = halfW + rx * persp;
        const sy = halfH + ry * cosP * persp;
        if (sx < -4 || sx > viewW + 4 || sy < -4 || sy > viewH + 4) continue;
        const r = Math.max(0.6, Math.min(1.75, persp));
        ctx.rect(sx - r, sy - r, r * 2, r * 2);
      }
    }
    ctx.fill();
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
    if (state.physics3DEnabled) {
      state.stackDirty = true;
    }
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

  function getTiltHalfSpan(lb, localTiltRad) {
    const c = Math.abs(Math.cos(localTiltRad));
    const s = Math.abs(Math.sin(localTiltRad));
    return Math.max(12, 0.5 * (c * (lb.maxX - lb.minX) + s * (lb.maxY - lb.minY)));
  }

  function applyGroup3DLift(targetCtx, group, scatterPose, flipPose) {
    const hasScatter = Boolean(scatterPose && scatterPose.lift > 0.001);
    const hasFlip = Boolean(flipPose);
    const isMirror = Boolean(group.faceDown);
    if (!hasScatter && !hasFlip && !isMirror) return;

    const lb = group.localBounds;
    const lCx = (lb.minX + lb.maxX) / 2;
    const lCy = (lb.minY + lb.maxY) / 2;
    targetCtx.translate(lCx, lCy);

    // Apply world-oriented hinge tilt before mirroring piece geometry
    if (hasScatter) {
      const tRot = scatterPose.tiltDirRad || 0;
      const hingeSpan = scatterPose.hasHingeTilt ? getTiltHalfSpan(lb, tRot) : 0;
      if (tRot) targetCtx.rotate(tRot);
      // Pivot around resting edge (-hingeSpan) so only the touching side rises & foreshortens
      if (hingeSpan > 0) targetCtx.translate(-hingeSpan, 0);
      targetCtx.scale(scatterPose.scaleX, scatterPose.scaleY);
      if (hingeSpan > 0) targetCtx.translate(hingeSpan, 0);
      if (tRot) targetCtx.rotate(-tRot);
    }

    if (hasFlip) {
      targetCtx.scale(flipPose.signedScaleX * flipPose.liftScale, flipPose.liftScale);
    } else if (isMirror) {
      targetCtx.scale(-1, 1);
    }

    targetCtx.translate(-lCx, -lCy);
  }

  function applyGroup3DHingeShadow(targetCtx, group, scatterPose) {
    if (!scatterPose || !scatterPose.hasHingeTilt || scatterPose.hDelta <= 0.02) return;
    const lb = group.localBounds;
    const lCx = (lb.minX + lb.maxX) / 2;
    const lCy = (lb.minY + lb.maxY) / 2;
    const tRot = scatterPose.tiltDirRad || 0;
    const hingeSpan = getTiltHalfSpan(lb, tRot);

    const dxDelta = Math.max(-22, Math.min(22, state.light.dirX * 18 * scatterPose.hDelta));
    const dyDelta = Math.max(-22, Math.min(22, state.light.dirY * 18 * scatterPose.hDelta));
    const wtc = Math.cos(scatterPose.worldTiltRad || 0);
    const wts = Math.sin(scatterPose.worldTiltRad || 0);
    let sx = wtc * dxDelta + wts * dyDelta;
    let sy = -wts * dxDelta + wtc * dyDelta;
    const sLen = Math.hypot(sx, sy);
    const maxShadowShift = hingeSpan * 0.68;
    if (sLen > maxShadowShift && sLen > 0.001) {
      const k = maxShadowShift / sLen;
      sx *= k;
      sy *= k;
    }

    targetCtx.translate(lCx, lCy);
    if (tRot) targetCtx.rotate(tRot);
    targetCtx.translate(-hingeSpan, 0);
    targetCtx.transform(1 + sx / (2 * hingeSpan), sy / (2 * hingeSpan), 0, 1, 0, 0);
    targetCtx.translate(hingeSpan, 0);
    if (tRot) targetCtx.rotate(-tRot);
    targetCtx.translate(-lCx, -lCy);
  }

  let shadowMaskCanvas = null;
  let shadowMaskCtx = null;

  function getShadowMaskCanvas(w, h) {
    if (!shadowMaskCanvas) {
      shadowMaskCanvas = document.createElement('canvas');
      shadowMaskCtx = shadowMaskCanvas.getContext('2d');
    }
    if (shadowMaskCanvas.width !== w || shadowMaskCanvas.height !== h) {
      shadowMaskCanvas.width = Math.max(1, w);
      shadowMaskCanvas.height = Math.max(1, h);
    }
    return { smCanvas: shadowMaskCanvas, smCtx: shadowMaskCtx };
  }

  let dragBgCanvas = null;
  let dragBgCtx = null;
  let dragBgKey = '';
  let dragBgValid = false;

  function getDragBgCanvas(w, h) {
    if (!dragBgCanvas) {
      dragBgCanvas = document.createElement('canvas');
      dragBgCtx = dragBgCanvas.getContext('2d');
    }
    if (dragBgCanvas.width !== w || dragBgCanvas.height !== h) {
      dragBgCanvas.width = Math.max(1, w);
      dragBgCanvas.height = Math.max(1, h);
      dragBgValid = false;
    }
    return { bgCanvas: dragBgCanvas, bgCtx: dragBgCtx };
  }

  const _renderFlipMap = new Map();
  const _renderScatterMap = new Map();
  const _renderShadowCasters = [];
  const _renderCastersAbove = [];
  const _renderWallBuckets = Array.from({ length: 12 }, () => []);
  const _renderRimSegs = [];
  const UNIFORM_SHADOW_ALPHA = 0.28;

  function render(now) {
    requestAnimationFrame(render);

    if (state.physics3DEnabled && state.dragGroup && state.dragCoverGroups.length) {
      pruneDragCoverGroups();
    }

    if (!state.solved && (state.scatterAnims.length || state.flipAnims.length)) {
      stepPickupPhysics(now);
    }

    let flipMap = null;
    if (state.flipAnims.length) {
      _renderFlipMap.clear();
      const activeFlips = [];
      for (let i = 0; i < state.flipAnims.length; i++) {
        const anim = state.flipAnims[i];
        if (now - anim.startTime < anim.duration) {
          activeFlips.push(anim);
          _renderFlipMap.set(anim.group.id, anim);
        }
      }
      state.flipAnims = activeFlips;
      if (_renderFlipMap.size) flipMap = _renderFlipMap;
    }

    if (!state.solved && state.isMiddleParting && state.groups.length) {
      stepMiddleBrushPhysics(now);
    }

    if (state.solved && !state.winCelebration && state.groups.length && (state.solvedHoverAnimating || state.solvedHoverWorld)) {
      updatePiecePartStates(now);
    }

    const vt = state.viewTilt;
    const restPitch = getRestViewPitch();
    if (!state.isViewTilting) {
      vt.targetPitch = restPitch;
      vt.targetYaw = 0;
    }
    let tiltAnimating = false;
    if (
      Math.abs(vt.pitch - restPitch) > 0.0004 ||
      Math.abs(vt.yaw) > 0.0004 ||
      Math.abs(vt.targetPitch - vt.pitch) > 0.0004 ||
      Math.abs(vt.targetYaw - vt.yaw) > 0.0004 ||
      state.isViewTilting
    ) {
      const tiltDt = vt.lastTime ? Math.max(0.001, Math.min(0.05, (now - vt.lastTime) / 1000)) : (1 / 60);
      vt.lastTime = now;
      const rate = state.isViewTilting ? 22 : 11;
      const blend = 1 - Math.exp(-rate * tiltDt);
      vt.pitch += (vt.targetPitch - vt.pitch) * blend;
      vt.yaw += (vt.targetYaw - vt.yaw) * blend;
      if (!state.isViewTilting && Math.abs(vt.targetPitch - restPitch) < 0.0005 && Math.abs(vt.targetYaw) < 0.0005) {
        if (Math.abs(vt.pitch - restPitch) < 0.0008 && Math.abs(vt.yaw) < 0.0008) {
          vt.pitch = restPitch;
          vt.yaw = 0;
          vt.lastTime = 0;
        } else {
          tiltAnimating = true;
        }
      } else {
        tiltAnimating =
          Math.abs(vt.targetPitch - vt.pitch) > 0.0008 ||
          Math.abs(vt.targetYaw - vt.yaw) > 0.0008 ||
          state.isViewTilting;
      }
    } else {
      vt.pitch = restPitch;
      vt.yaw = 0;
      vt.lastTime = 0;
    }

    const dragLiftActive = Boolean(state.dragGroup && (now - state.dragPickupTime < 150));
    const hasAnimations = dragLiftActive || tiltAnimating || state.snapFlashes.length > 0 || state.winCelebration !== null || state.scatterAnims.length > 0 || state.flipAnims.length > 0 || state.solvedHoverAnimating || state.isMiddleParting;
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

    if (!state.puzzle || !state.sourceCanvas) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBackgroundDots(viewW, viewH);
      ctx.restore();
      return;
    }

    const viewPitch = state.physics3DEnabled ? vt.pitch : 0;
    const viewYaw = state.physics3DEnabled ? vt.yaw : 0;
    const tiltedNow = state.physics3DEnabled && (viewPitch > 0.0004 || Math.abs(viewYaw) > 0.0004);
    const tanViewPitch = viewPitch > 0.001 ? Math.tan(viewPitch) : 0;

    const invZoom = 1 / state.camera.zoom;
    const viewPad = 24 * invZoom + (tiltedNow ? (state.puzzle.avgCellSize || 80) * 1.8 : 0);
    let viewMinX, viewMinY, viewMaxX, viewMaxY;
    if (tiltedNow) {
      const sc0 = screenToWorld(0, 0);
      const sc1 = screenToWorld(viewW, 0);
      const sc2 = screenToWorld(viewW, viewH);
      const sc3 = screenToWorld(0, viewH);
      viewMinX = Math.min(sc0.x, sc1.x, sc2.x, sc3.x) - viewPad;
      viewMinY = Math.min(sc0.y, sc1.y, sc2.y, sc3.y) - viewPad;
      viewMaxX = Math.max(sc0.x, sc1.x, sc2.x, sc3.x) + viewPad;
      viewMaxY = Math.max(sc0.y, sc1.y, sc2.y, sc3.y) + viewPad;
    } else {
      viewMinX = -state.camera.x * invZoom - viewPad;
      viewMinY = -state.camera.y * invZoom - viewPad;
      viewMaxX = (viewW - state.camera.x) * invZoom + viewPad;
      viewMaxY = (viewH - state.camera.y) * invZoom + viewPad;
    }

    // Fake oblique top-down thickness/lift cues fade out gently as real 3D perspective takes over
    const viewFlatBlend = Math.max(0, 1 - viewPitch / 0.55);

    const srcScale = state.imageScale;
    const srcW = state.sourceCanvas.width;
    const srcH = state.sourceCanvas.height;
    const piecesById = state.puzzle.pieces;
    const pieceScreenSize = state.puzzle.avgCellSize * state.camera.zoom;
    const detailedEdges = pieceScreenSize >= 20;
    const showInternalSeams = pieceScreenSize >= 12;
    const slabBaseThickness = Math.max(2.2, Math.min(4.0, (state.puzzle.avgCellSize || 80) * 0.036));
    const cardThickness = state.physics3DEnabled && (showInternalSeams || viewPitch > 0.03) ? slabBaseThickness : 0;
    const totalGroupCount = state.groups.length;
    const usePersp3D = state.physics3DEnabled && (tiltedNow || (!state.solved && cardThickness > 0 && totalGroupCount <= 100));

    if (!usePersp3D) {
      ctx.translate(state.camera.x, state.camera.y);
      ctx.scale(state.camera.zoom, state.camera.zoom);
    }
    const slabHeightWorld = slabBaseThickness * 1.65;
    const unitHeightWorld = slabHeightWorld / 0.28;
    const boardCx = state.puzzle.boardW / 2;
    const boardCy = state.puzzle.boardH / 2;
    if (state.stackDirty) {
      updateRestingPileSupport();
      state.stackDirty = false;
    }
    let scatterMap = null;
    if (state.scatterAnims.length) {
      _renderScatterMap.clear();
      for (let si = 0; si < state.scatterAnims.length; si++) {
        _renderScatterMap.set(state.scatterAnims[si].group.id, state.scatterAnims[si]);
      }
      scatterMap = _renderScatterMap;
    }

    let drawGroups = state.groups;
    const useSpriteAtlas = pieceScreenSize <= 180;
    if (state.physics3DEnabled && state.dragGroup && state.dragCoverGroups.length) {
      const coverSet = new Set(state.dragCoverGroups);
      drawGroups = [];
      for (let gi = 0; gi < state.groups.length; gi++) {
        if (!coverSet.has(state.groups[gi])) {
          drawGroups.push(state.groups[gi]);
        }
      }
      for (let ci = 0; ci < state.dragCoverGroups.length; ci++) {
        if (state.groups.indexOf(state.dragCoverGroups[ci]) !== -1) {
          drawGroups.push(state.dragCoverGroups[ci]);
        }
      }
    }

    const lightX = state.light.dirX;
    const lightY = state.light.dirY;
    const topOffsetWGlobal = cardThickness > 0 ? slabHeightWorld : 0;

    // Static board backbuffer cache while dragging or wheel-rotating a single unobstructed piece:
    // avoids redrawing all other 40..1500 pieces, 3D walls, and shadow masks on every frame!
    let focusGroup = state.dragGroup || state.wheelRotateGroup;
    let canUseDragCache = Boolean(
      focusGroup &&
      !state.solved &&
      !state.scatterAnims.length &&
      !state.flipAnims.length &&
      !state.dragCoverGroups.length &&
      !state.snapFlashes.length &&
      !tiltAnimating &&
      !state.isMiddleParting &&
      !state.winCelebration &&
      drawGroups.length > 0
    );
    if (canUseDragCache) {
      const focusIdx = drawGroups[drawGroups.length - 1] === focusGroup
        ? (drawGroups.length - 1)
        : drawGroups.indexOf(focusGroup);
      if (focusIdx === -1) {
        canUseDragCache = false;
      } else if (focusIdx < drawGroups.length - 1) {
        // Check if any higher piece overlaps focusGroup's rotation circle; if not, safe to draw focusGroup last
        const flb = focusGroup.localBounds;
        const fCenter = localToWorld(focusGroup, (flb.minX + flb.maxX) * 0.5, (flb.minY + flb.maxY) * 0.5);
        const fRad = Math.hypot(flb.maxX - flb.minX, flb.maxY - flb.minY) * 0.5 + 12;
        const fMinX = fCenter.x - fRad;
        const fMaxX = fCenter.x + fRad;
        const fMinY = fCenter.y - fRad;
        const fMaxY = fCenter.y + fRad;
        let hasHigherOverlap = false;
        for (let hi = focusIdx + 1; hi < drawGroups.length; hi++) {
          const hwb = getGroupWorldBounds(drawGroups[hi]);
          if (hwb.maxX >= fMinX && hwb.minX <= fMaxX && hwb.maxY >= fMinY && hwb.minY <= fMaxY) {
            hasHigherOverlap = true;
            break;
          }
        }
        if (hasHigherOverlap) {
          canUseDragCache = false;
        } else {
          const reordered = drawGroups.slice();
          reordered.splice(focusIdx, 1);
          reordered.push(focusGroup);
          drawGroups = reordered;
        }
      }
    }
    const bgKey = canUseDragCache
      ? `${focusGroup.id}|${drawGroups.length}|${canvas.width}x${canvas.height}|${state.camera.x.toFixed(2)},${state.camera.y.toFixed(2)},${state.camera.zoom.toFixed(5)}|${viewPitch.toFixed(4)},${viewYaw.toFixed(4)}|${lightX.toFixed(3)},${lightY.toFixed(3)}|${state.boardTheme}|${state.physics3DEnabled ? 1 : 0}|${state.puzzle.pieces.length}`
      : '';
    if (!canUseDragCache) {
      dragBgValid = false;
      focusGroup = null;
    }
    const dragCacheHit = canUseDragCache && dragBgValid && dragBgKey === bgKey;

    if (dragCacheHit) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(dragBgCanvas, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!usePersp3D) {
        ctx.translate(state.camera.x, state.camera.y);
        ctx.scale(state.camera.zoom, state.camera.zoom);
      }
    } else {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBackgroundDots(viewW, viewH);
      ctx.restore();
    }

    const applyPlaneAtPivot = (
      targetCtx,
      cxW,
      cyW,
      gx,
      gy,
      gAngleRad,
      sXw,
      sYw,
      hCWorld,
      dxBase,
      dyBase,
      gObj,
      gScatter,
      gFlip,
      gHas3D,
      flatPlane,
      preMat = null
    ) => {
      if (!usePersp3D) {
        targetCtx.translate(cxW + dxBase, cyW + dyBase);
        if (preMat) {
          targetCtx.transform(preMat[0], preMat[1], preMat[2], preMat[3], 0, 0);
        }
        targetCtx.translate(gx - cxW, gy - cyW);
        if (gAngleRad !== 0) targetCtx.rotate(gAngleRad);
        if (gHas3D) applyGroup3DLift(targetCtx, gObj, gScatter, gFlip);
        return;
      }
      applyPerspectivePlane(
        targetCtx,
        viewW,
        viewH,
        cxW + dxBase,
        cyW + dyBase,
        gx + dxBase,
        gy + dyBase,
        gAngleRad,
        flatPlane ? 0 : sXw,
        flatPlane ? 0 : sYw,
        flatPlane ? 0 : hCWorld,
        gObj,
        gScatter,
        gFlip,
        gHas3D,
        preMat
      );
    };

    // Update dragged piece lift height smoothly once per frame (so table & receiver shadows match)
    let dragLiftGlobal = 0;
    if (state.dragGroup) {
      const dlT = Math.min(1, Math.max(0, (now - state.dragPickupTime) / 120));
      dragLiftGlobal = 1 - Math.pow(1 - dlT, 2);
      let maxUnderH = 0;
      if (state.physics3DEnabled) {
        const dragWb = getGroupWorldBounds(state.dragGroup);
        for (let gi = 0; gi < drawGroups.length; gi++) {
          const lg = drawGroups[gi];
          if (lg === state.dragGroup) break;
          const lwb = getGroupWorldBounds(lg);
          if (
            lwb.maxX < dragWb.minX - 6 || lwb.minX > dragWb.maxX + 6 ||
            lwb.maxY < dragWb.minY - 6 || lwb.minY > dragWb.maxY + 6
          ) {
            continue;
          }
          const lSc = scatterMap ? scatterMap.get(lg.id) : null;
          const lPose = lSc ? evalScatterAnimPose(lSc) : (!state.solved ? lg.restPose : null);
          const lH = lPose && lPose.slopeWx !== undefined
            ? Math.max(0, lPose.zCenter) * unitHeightWorld
            : (lPose ? ((lPose.hBase !== undefined ? (lPose.hBase + (lPose.hTip !== undefined ? lPose.hTip : lPose.hBase)) * 0.5 : lPose.lift) * unitHeightWorld) : 0);
          const topH = lH + topOffsetWGlobal;
          if (topH > maxUnderH) maxUnderH = topH;
        }
      }
      const targetDragH = Math.max(1.65 * slabHeightWorld, maxUnderH + 0.85 * slabHeightWorld) * dragLiftGlobal;
      const dhDt = state.dragHeightLastTime ? Math.max(0.001, Math.min(0.05, (now - state.dragHeightLastTime) / 1000)) : (1 / 60);
      state.dragHeightLastTime = now;
      const dhBlend = 1 - Math.exp(-18 * dhDt);
      state.dragHeightW += (targetDragH - state.dragHeightW) * dhBlend;
      if (Math.abs(targetDragH - state.dragHeightW) > 0.15) {
        state.needsRender = true;
      }
    }

    const drawCasterShadowSolid = (targetCtx, c, dx, dy, withHinge, hPlaneW = 0, flatPlane = true, preMat = null) => {
      if (c.perPieceCenters && c.isExpanded) {
        targetCtx.fillStyle = '#000';
        for (let pi = 0; pi < c.visiblePieces.length; pi++) {
          const piece = c.visiblePieces[pi];
          const pc = c.perPieceCenters[pi];
          if (pc.skip) continue;
          const ph = flatPlane ? hPlaneW : Math.max(0, hPlaneW + (pc.h - c.H_center));
          targetCtx.save();
          applyPlaneAtPivot(
            targetCtx, pc.x, pc.y, c.drawX, c.drawY, c.angleRad,
            c.slopeX_w, c.slopeY_w, ph, dx, dy,
            c.group, c.scatterPose, c.flipPose, c.has3DXform, flatPlane, preMat
          );
          const xf = c.pieceTransforms[pi];
          if (xf.amount > 0.0005) applyPieceCelebrationTransform(targetCtx, piece, xf);
          targetCtx.fill(piece.path);
          targetCtx.restore();
        }
        return;
      }
      targetCtx.save();
      applyPlaneAtPivot(
        targetCtx, c.pcx, c.pcy, c.drawX, c.drawY, c.angleRad,
        c.slopeX_w, c.slopeY_w, hPlaneW, dx, dy,
        c.group, c.scatterPose, c.flipPose, c.has3DXform, flatPlane, preMat
      );
      if (c.has3DXform && withHinge && !preMat) {
        applyGroup3DHingeShadow(targetCtx, c.group, c.scatterPose);
      }
      targetCtx.fillStyle = '#000';
      if (c.isExpanded) {
        for (let pi = 0; pi < c.visiblePieces.length; pi++) {
          const piece = c.visiblePieces[pi];
          const xf = c.pieceTransforms[pi];
          targetCtx.save();
          if (xf.amount > 0.0005) applyPieceCelebrationTransform(targetCtx, piece, xf);
          targetCtx.fill(piece.path);
          targetCtx.restore();
        }
      } else {
        const unified = getGroupUnifiedPath(c.group);
        if (unified) {
          targetCtx.fill(unified);
        }
      }
      targetCtx.restore();
    };

    // Pass 0: Collect all shadow casters and render a single unified non-stacking table shadow layer
    const shadowCasters = _renderShadowCasters;
    shadowCasters.length = 0;
    const anyPossibleShadows = !dragCacheHit && Boolean(
      state.physics3DEnabled ||
      state.dragGroup ||
      flipMap ||
      state.winCelebration ||
      state.solvedHoverAnimating ||
      state.solvedHoverWorld
    );
    if (anyPossibleShadows) {
      const clampSh = (v) => Math.max(-0.35, Math.min(0.45, v));
      const shadowViewPad = 140;
      for (let gi = 0; gi < drawGroups.length; gi++) {
        const group = drawGroups[gi];
        const isCelebratingGroup = Boolean(state.winCelebration && state.groups.length === 1 && state.groups[0] === group);
        const scatterAnim = scatterMap ? scatterMap.get(group.id) : null;
        const flipAnim = flipMap ? flipMap.get(group.id) : null;
        const isDragged = group === state.dragGroup;
        const isHoverPartingGroup = Boolean(
          !isCelebratingGroup &&
          !scatterAnim &&
          !state.winCelebration &&
          state.solvedHoverStates &&
          state.partingGroupIds.has(group.id)
        );
        const isCelebrationSpread = isCelebratingGroup && celActiveSpread && cel && cel.pieceSeeds;
        const isExpanded = isCelebrationSpread || isHoverPartingGroup;

        let scatterPose = null;
        let scatterLift = 0;
        let drawX = group.x;
        let drawY = group.y;
        let drawAngleDeg = group.angleDeg;
        if (scatterAnim) {
          scatterPose = evalScatterAnimPose(scatterAnim);
          drawX = scatterPose.x;
          drawY = scatterPose.y;
          drawAngleDeg = scatterPose.angleDeg;
          scatterLift = scatterPose.lift;
        } else if (!isDragged && !state.solved && group.restPose) {
          scatterPose = group.restPose;
          scatterLift = scatterPose.lift;
        }
        const flipPose = flipAnim ? evalFlipAnimPose(flipAnim, now) : null;
        const castsShadow = state.physics3DEnabled
          ? (isDragged || isExpanded || flipPose !== null || Boolean(scatterPose && (scatterPose.supportedInStack || scatterLift > 0.001)))
          : (isDragged || isExpanded || flipPose !== null);
        if (!castsShadow || (canUseDragCache && group === focusGroup)) continue;

        const wb = getGroupWorldBounds(group);
        if (
          !isCelebratingGroup &&
          !scatterAnim &&
          !flipAnim &&
          (wb.maxX < viewMinX - shadowViewPad ||
          wb.minX > viewMaxX + shadowViewPad ||
          wb.maxY < viewMinY - shadowViewPad ||
          wb.minY > viewMaxY + shadowViewPad)
        ) {
          continue;
        }

        if (isDragged && !scatterPose) {
          const dragLiftScale = 1 + 0.085 * dragLiftGlobal;
          scatterPose = {
            x: drawX,
            y: drawY,
            angleDeg: drawAngleDeg,
            lift: dragLiftGlobal,
            liftScale: dragLiftScale,
            scaleX: dragLiftScale,
            scaleY: dragLiftScale,
            skewX: 0,
            skewY: 0,
            tiltDirRad: 0
          };
          scatterLift = dragLiftGlobal;
        }

        const angleRad = drawAngleDeg * (Math.PI / 180);
        const flipLift = flipPose ? flipPose.lift : 0;
        const has3DXform = scatterLift > 0.001 || flipPose !== null || Boolean(group.faceDown);
        const shadowBaseZ = scatterPose && scatterPose.hBase !== undefined ? scatterPose.hBase : scatterLift;
        const shadowTipZ = scatterPose && scatterPose.hTip !== undefined ? scatterPose.hTip : scatterLift;
        const zMean = (shadowBaseZ + shadowTipZ) * 0.5;
        const lbGroup = group.localBounds;
        const groupCenterW = localToWorld(
          group,
          (lbGroup.minX + lbGroup.maxX) * 0.5,
          (lbGroup.minY + lbGroup.maxY) * 0.5
        );
        const pcx = (scatterPose && scatterPose.pivX !== undefined) ? scatterPose.pivX : groupCenterW.x;
        const pcy = (scatterPose && scatterPose.pivY !== undefined) ? scatterPose.pivY : groupCenterW.y;
        let slopeX_w = 0;
        let slopeY_w = 0;
        let H_center = 0;
        if (isDragged) {
          H_center = state.dragHeightW + flipLift * slabHeightWorld;
        } else if (scatterPose && scatterPose.slopeWx !== undefined) {
          slopeX_w = scatterPose.slopeWx * unitHeightWorld;
          slopeY_w = scatterPose.slopeWy * unitHeightWorld;
          H_center = (Math.max(0, scatterPose.zCenter) + flipLift * 0.28) * unitHeightWorld;
        } else {
          H_center = (zMean + flipLift * 0.28) * unitHeightWorld;
        }

        const flipEdgeMag = flipPose ? (flipPose.edgeFactor * cardThickness * 2.2 * (flipPose.signedScaleX >= 0 ? -1 : 1)) : 0;
        const thickDx = cardThickness > 0
          ? (cardThickness * 0.55 * lightX * (flipPose ? flipPose.scaleWidth : 1) + Math.cos(angleRad) * flipEdgeMag)
          : 0;
        const thickDy = cardThickness > 0
          ? (cardThickness * 1.05 * lightY * (1 + 0.22 * (shadowTipZ - shadowBaseZ)) + Math.sin(angleRad) * flipEdgeMag)
          : 0;
        const baseThickDx = thickDx * viewFlatBlend;
        const baseThickDy = thickDy * viewFlatBlend;

        const hasTiltSlope = !isDragged && !isExpanded && (Math.abs(slopeX_w) > 0.0005 || Math.abs(slopeY_w) > 0.0005);
        const tiltShadowMat = hasTiltSlope
          ? [
            1 + clampSh(lightX * slopeX_w),
            clampSh(lightY * slopeX_w),
            clampSh(lightX * slopeY_w),
            1 + clampSh(lightY * slopeY_w)
          ]
          : null;
        const effectiveH = isDragged ? H_center : Math.max(0, hasTiltSlope ? H_center : zMean * unitHeightWorld);
        const floorPadH = (!isDragged && !isExpanded && hasTiltSlope) ? (slabHeightWorld * 0.28) : 0;
        const tableShadowDx = isExpanded
          ? (baseThickDx + 2.6 * lightX)
          : (hasTiltSlope
            ? (Math.max(-96, Math.min(96, lightX * (effectiveH + floorPadH))) + 8 * lightX * flipLift)
            : (baseThickDx + Math.max(-96, Math.min(96, lightX * (2.6 + effectiveH))) + 8 * lightX * flipLift));
        const tableShadowDy = isExpanded
          ? (baseThickDy + 4.2 * lightY)
          : (hasTiltSlope
            ? (Math.max(-115, Math.min(115, lightY * (effectiveH + floorPadH))) + 14 * lightY * flipLift)
            : (baseThickDy + Math.max(-115, Math.min(115, lightY * (2.6 + effectiveH))) + 14 * lightY * flipLift));
        const wbW = wb.maxX - wb.minX;
        const wbH = wb.maxY - wb.minY;
        const padWorld = 64 + Math.abs(tableShadowDx) + Math.abs(tableShadowDy) +
          (Math.abs(H_center) + slabHeightWorld) * tanViewPitch + Math.abs(slopeX_w * wbW) + Math.abs(slopeY_w * wbH);

        let visiblePieces = null;
        let pieceTransforms = null;
        let perPieceCenters = null;
        if (isExpanded) {
          visiblePieces = group.pieces;
          pieceTransforms = new Array(visiblePieces.length);
          if (isCelebrationSpread) {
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
          } else {
            for (let pi = 0; pi < visiblePieces.length; pi++) {
              pieceTransforms[pi] = state.solvedHoverStates[visiblePieces[pi].id];
            }
          }
          if (usePersp3D && (tiltedNow || H_center > 0.01 || topOffsetWGlobal > 0.01)) {
            const cosD = Math.cos(angleRad);
            const sinD = Math.sin(angleRad);
            perPieceCenters = visiblePieces.map((piece) => {
              const wx = drawX + cosD * piece.centerX - sinD * piece.centerY;
              const wy = drawY + sinD * piece.centerX + cosD * piece.centerY;
              const hp = Math.max(0, H_center + slopeX_w * (wx - pcx) + slopeY_w * (wy - pcy));
              const info = getPerspInfoAt(wx, wy, hp + topOffsetWGlobal, viewW, viewH);
              const maxDim = Math.max(piece.bbox.w, piece.bbox.h);
              const screenSize = maxDim * state.camera.zoom * info.persp;
              let skip = info.dist < info.D * 0.42;
              if (!skip) {
                const r = screenSize * 1.2 + 8;
                if (info.x < -r || info.x > viewW + r || info.y < -r || info.y > viewH + r) skip = true;
              }
              return { x: wx, y: wy, h: hp, skip };
            });
          }
        }

        shadowCasters.push({
          gi,
          group,
          drawX,
          drawY,
          angleRad,
          scatterPose,
          flipPose,
          has3DXform,
          hasScatterAnim: Boolean(scatterAnim),
          hasFlipAnim: Boolean(flipAnim),
          pcx,
          pcy,
          H_center,
          slopeX_w,
          slopeY_w,
          baseThickDx,
          baseThickDy,
          wb,
          padWorld,
          effectiveH,
          hasTiltSlope,
          tiltShadowMat,
          tableShadowDx,
          tableShadowDy,
          isDragged,
          isExpanded,
          visiblePieces,
          pieceTransforms,
          perPieceCenters
        });
      }

      if (shadowCasters.length) {
        const { smCanvas, smCtx } = getShadowMaskCanvas(canvas.width, canvas.height);
        smCtx.globalCompositeOperation = 'source-over';
        smCtx.setTransform(1, 0, 0, 1, 0, 0);
        smCtx.clearRect(0, 0, canvas.width, canvas.height);
        smCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!usePersp3D) {
          smCtx.translate(state.camera.x, state.camera.y);
          smCtx.scale(state.camera.zoom, state.camera.zoom);
        }
        for (let ci = 0; ci < shadowCasters.length; ci++) {
          const c = shadowCasters[ci];
          drawCasterShadowSolid(smCtx, c, c.tableShadowDx, c.tableShadowDy, !c.isDragged && !c.isExpanded, 0, true, c.tiltShadowMat);
        }
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = UNIFORM_SHADOW_ALPHA;
        ctx.drawImage(smCanvas, 0, 0);
        ctx.restore();
      }
    }

    // Helper: render merged uniform-alpha shadows cast by all higher overlapping casters onto a receiver group
    const drawReceiverShadowsOnGroup = (
      rGi,
      rGroup,
      rWb,
      rPcx,
      rPcy,
      rDrawX,
      rDrawY,
      rAngleRad,
      rHCenter,
      rTopOffsetW,
      rSlopeXw,
      rSlopeYw,
      rScatterPose,
      rFlipPose,
      rHas3DXform
    ) => {
      if (!shadowCasters.length || state.solved) return;
      if (state.physics3DEnabled && pieceScreenSize < 14 && viewPitch <= 0.03) return;
      const hLowerTop = rHCenter + rTopOffsetW;
      _renderCastersAbove.length = 0;
      for (let ci = 0; ci < shadowCasters.length; ci++) {
        const c = shadowCasters[ci];
        if (c.gi <= rGi || c.isExpanded) continue;
        const allowMask = state.physics3DEnabled
          ? (c.isDragged || c.hasScatterAnim || c.hasFlipAnim || totalGroupCount <= 90)
          : (c.isDragged || c.hasFlipAnim);
        if (!allowMask) continue;
        if (
          rWb.maxX < c.wb.minX - c.padWorld || rWb.minX > c.wb.maxX + c.padWorld ||
          rWb.maxY < c.wb.minY - c.padWorld || rWb.minY > c.wb.maxY + c.padWorld
        ) {
          continue;
        }
        if (state.physics3DEnabled && (c.effectiveH - hLowerTop) <= -slabHeightWorld * 0.65) {
          continue;
        }
        _renderCastersAbove.push(c);
      }
      if (!_renderCastersAbove.length) return;

      const rPad = 14 + (Math.abs(rHCenter) + slabHeightWorld) * tanViewPitch;
      const wx0 = rWb.minX - rPad;
      const wy0 = rWb.minY - rPad;
      const wx1 = rWb.maxX + rPad;
      const wy1 = rWb.maxY + rPad;
      let sx0, sy0, sx1, sy1;
      if (usePersp3D) {
        const hTopBound = Math.max(0, hLowerTop + slabHeightWorld);
        const p0 = worldToTiltedScreen(wx0, wy0, viewW, viewH, 0);
        const p1 = worldToTiltedScreen(wx1, wy0, viewW, viewH, 0);
        const p2 = worldToTiltedScreen(wx1, wy1, viewW, viewH, 0);
        const p3 = worldToTiltedScreen(wx0, wy1, viewW, viewH, 0);
        const p4 = worldToTiltedScreen(wx0, wy0, viewW, viewH, hTopBound);
        const p5 = worldToTiltedScreen(wx1, wy0, viewW, viewH, hTopBound);
        const p6 = worldToTiltedScreen(wx1, wy1, viewW, viewH, hTopBound);
        const p7 = worldToTiltedScreen(wx0, wy1, viewW, viewH, hTopBound);
        const minPx = Math.min(p0.x, p1.x, p2.x, p3.x, p4.x, p5.x, p6.x, p7.x);
        const minPy = Math.min(p0.y, p1.y, p2.y, p3.y, p4.y, p5.y, p6.y, p7.y);
        const maxPx = Math.max(p0.x, p1.x, p2.x, p3.x, p4.x, p5.x, p6.x, p7.x);
        const maxPy = Math.max(p0.y, p1.y, p2.y, p3.y, p4.y, p5.y, p6.y, p7.y);
        sx0 = Math.max(0, Math.floor(minPx * dpr));
        sy0 = Math.max(0, Math.floor(minPy * dpr));
        sx1 = Math.min(canvas.width, Math.ceil(maxPx * dpr));
        sy1 = Math.min(canvas.height, Math.ceil(maxPy * dpr));
      } else {
        sx0 = Math.max(0, Math.floor((wx0 * state.camera.zoom + state.camera.x) * dpr));
        sy0 = Math.max(0, Math.floor((wy0 * state.camera.zoom + state.camera.y) * dpr));
        sx1 = Math.min(canvas.width, Math.ceil((wx1 * state.camera.zoom + state.camera.x) * dpr));
        sy1 = Math.min(canvas.height, Math.ceil((wy1 * state.camera.zoom + state.camera.y) * dpr));
      }
      const sw = sx1 - sx0;
      const sh = sy1 - sy0;
      if (sw <= 0 || sh <= 0) return;

      const { smCanvas, smCtx } = getShadowMaskCanvas(canvas.width, canvas.height);
      smCtx.globalCompositeOperation = 'source-over';
      smCtx.setTransform(1, 0, 0, 1, 0, 0);
      smCtx.clearRect(sx0, sy0, sw, sh);
      smCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!usePersp3D) {
        smCtx.translate(state.camera.x, state.camera.y);
        smCtx.scale(state.camera.zoom, state.camera.zoom);
      }

      for (let ci = 0; ci < _renderCastersAbove.length; ci++) {
        const c = _renderCastersAbove[ci];
        let stepDx, stepDy;
        if (!state.physics3DEnabled) {
          stepDx = c.tableShadowDx;
          stepDy = c.tableShadowDy;
        } else {
          const deltaH = c.effectiveH - hLowerTop;
          const gapH = c.hasTiltSlope
            ? (Math.max(0, deltaH) + slabHeightWorld * 0.14)
            : Math.max(slabHeightWorld * 0.2, deltaH);
          stepDx = (c.hasTiltSlope ? 0 : c.baseThickDx * 0.3) + Math.max(-52, Math.min(52, lightX * (c.hasTiltSlope ? gapH : (1.2 + gapH))));
          stepDy = (c.hasTiltSlope ? 0 : c.baseThickDy * 0.3) + Math.max(-52, Math.min(52, lightY * (c.hasTiltSlope ? gapH : (1.2 + gapH))));
        }
        drawCasterShadowSolid(smCtx, c, stepDx, stepDy, false, hLowerTop, true, c.tiltShadowMat);
      }

      // Mask merged solid shadow strictly to the receiver's top silhouette
      smCtx.globalCompositeOperation = 'destination-in';
      smCtx.fillStyle = '#000';
      const rPieces = rGroup.pieces;
      if (usePersp3D && rPieces.length > 1) {
        for (let lpi = 0; lpi < rPieces.length; lpi++) {
          const lp = rPieces[lpi];
          const lpw = localToWorld(rGroup, lp.centerX, lp.centerY);
          const lpH = Math.max(0, rHCenter + rSlopeXw * (lpw.x - rPcx) + rSlopeYw * (lpw.y - rPcy)) + rTopOffsetW;
          smCtx.save();
          applyPlaneAtPivot(
            smCtx, lpw.x, lpw.y, rDrawX, rDrawY, rAngleRad,
            rSlopeXw, rSlopeYw, lpH, 0, 0,
            rGroup, rScatterPose, rFlipPose, rHas3DXform, false
          );
          smCtx.fill(lp.path);
          smCtx.restore();
        }
      } else {
        smCtx.save();
        applyPlaneAtPivot(
          smCtx, rPcx, rPcy, rDrawX, rDrawY, rAngleRad,
          rSlopeXw, rSlopeYw, hLowerTop, 0, 0,
          rGroup, rScatterPose, rFlipPose, rHas3DXform, false
        );
        const unified = getGroupUnifiedPath(rGroup);
        if (unified) smCtx.fill(unified);
        smCtx.restore();
      }
      smCtx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = UNIFORM_SHADOW_ALPHA;
      ctx.drawImage(smCanvas, sx0, sy0, sw, sh, sx0, sy0, sw, sh);
      ctx.restore();
    };

    const startGi = dragCacheHit ? (drawGroups.length - 1) : 0;
    for (let gi = startGi; gi < drawGroups.length; gi++) {
      const group = drawGroups[gi];
      const isCelebratingGroup = Boolean(state.winCelebration && state.groups.length === 1 && state.groups[0] === group);
      const scatterAnim = scatterMap ? scatterMap.get(group.id) : null;
      const flipAnim = flipMap ? flipMap.get(group.id) : null;
      const isDragged = group === state.dragGroup;
      const isFocusCached = canUseDragCache && group === focusGroup;
      if (isFocusCached && !dragCacheHit) {
        const { bgCtx } = getDragBgCanvas(canvas.width, canvas.height);
        bgCtx.setTransform(1, 0, 0, 1, 0, 0);
        bgCtx.clearRect(0, 0, canvas.width, canvas.height);
        bgCtx.drawImage(canvas, 0, 0);
        dragBgValid = true;
        dragBgKey = bgKey;
      }
      let drawX = group.x;
      let drawY = group.y;
      let drawAngleDeg = group.angleDeg;
      let scatterPose = null;
      let scatterLift = 0;
      if (scatterAnim) {
        scatterPose = evalScatterAnimPose(scatterAnim);
        drawX = scatterPose.x;
        drawY = scatterPose.y;
        drawAngleDeg = scatterPose.angleDeg;
        scatterLift = scatterPose.lift;
      } else if (!isDragged && !state.solved && group.restPose) {
        scatterPose = group.restPose;
        scatterLift = scatterPose.lift;
      }
      const flipPose = flipAnim ? evalFlipAnimPose(flipAnim, now) : null;
      const visualFaceDown = flipPose ? flipPose.visualFaceDown : Boolean(group.faceDown);

      const wb = getGroupWorldBounds(group);
      if (
        !isCelebratingGroup &&
        !scatterAnim &&
        !flipAnim &&
        (wb.maxX < viewMinX ||
        wb.minX > viewMaxX ||
        wb.maxY < viewMinY ||
        wb.minY > viewMaxY)
      ) {
        continue;
      }

      let dragLift = 0;
      if (isDragged) {
        const dlT = Math.min(1, Math.max(0, (now - state.dragPickupTime) / 120));
        dragLift = 1 - Math.pow(1 - dlT, 2);
        if (!scatterPose) {
          const dragLiftScale = 1 + 0.085 * dragLift;
          scatterPose = {
            x: drawX,
            y: drawY,
            angleDeg: drawAngleDeg,
            lift: dragLift,
            liftScale: dragLiftScale,
            scaleX: dragLiftScale,
            scaleY: dragLiftScale,
            skewX: 0,
            skewY: 0,
            tiltDirRad: 0
          };
          scatterLift = dragLift;
        }
      }
      const isHoverPartingGroup = Boolean(
        !isCelebratingGroup &&
        !scatterAnim &&
        !state.winCelebration &&
        state.solvedHoverStates &&
        state.partingGroupIds.has(group.id)
      );

      // Collect only pieces visible inside the viewport (skip per-piece culling for 1-piece groups)
      let visiblePieces;
      if (group.pieces.length === 1) {
        visiblePieces = group.pieces;
      } else {
        const localViewBox = getRotatedBounds(
          {
            minX: viewMinX - drawX,
            minY: viewMinY - drawY,
            maxX: viewMaxX - drawX,
            maxY: viewMaxY - drawY
          },
          -drawAngleDeg
        );
        const invCullScale = (isCelebratingGroup && celActiveSpread && cel) ? (1 / (1 + cel.maxExpand * 1.35)) : 1;
        const hoverCullPad = isHoverPartingGroup ? Math.max(40, (state.puzzle.avgCellSize || 80) * 0.55) : 0;
        const gMinX = boardCx + (localViewBox.minX - boardCx) * invCullScale - hoverCullPad;
        const gMinY = boardCy + (localViewBox.minY - boardCy) * invCullScale - hoverCullPad;
        const gMaxX = boardCx + (localViewBox.maxX - boardCx) * invCullScale + hoverCullPad;
        const gMaxY = boardCy + (localViewBox.maxY - boardCy) * invCullScale + hoverCullPad;

        visiblePieces = [];
        for (let pi = 0; pi < group.pieces.length; pi++) {
          const piece = group.pieces[pi];
          const b = piece.bbox;
          if (b.x + b.w < gMinX || b.x > gMaxX || b.y + b.h < gMinY || b.y > gMaxY) {
            continue;
          }
          visiblePieces.push(piece);
        }
        if (!visiblePieces.length) continue;
      }

      const angleRad = drawAngleDeg * (Math.PI / 180);
      const isCelebrationSpread = isCelebratingGroup && celActiveSpread && cel && cel.pieceSeeds;
      const isExpanded = isCelebrationSpread || isHoverPartingGroup;
      const has3DXform = scatterLift > 0.001 || flipPose !== null || Boolean(group.faceDown);

      // Ultra-fast flat 2D path (light mode & flat 2D groups with no 3D/shadow/expansion)
      if (
        !usePersp3D &&
        cardThickness === 0 &&
        !has3DXform &&
        !isExpanded &&
        !isDragged &&
        !visualFaceDown &&
        celGlowAlpha <= 0 &&
        !(state.physics3DEnabled && scatterPose && scatterPose.supportedInStack)
      ) {
        ctx.save();
        ctx.translate(drawX, drawY);
        if (angleRad !== 0) ctx.rotate(angleRad);

        for (let pi = 0; pi < visiblePieces.length; pi++) {
          const piece = visiblePieces[pi];
          const sp = useSpriteAtlas ? getPieceSprite(piece) : null;
          if (sp) {
            ctx.drawImage(sp.canvas, sp.sx, sp.sy, sp.sw, sp.sh, sp.dx, sp.dy, sp.dw, sp.dh);
          } else {
            ctx.save();
            ctx.clip(piece.path);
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
        }

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (group.pieces.length === 1) {
          const pPath = group.pieces[0].path;
          if (detailedEdges && totalGroupCount <= 400) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.lineWidth = Math.max(1.2, 2.0 * invZoom);
            ctx.stroke(pPath);
          }
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
          ctx.lineWidth = Math.max(0.8, 1.0 * invZoom);
          ctx.stroke(pPath);
        } else {
          const outlines = getGroupOutlinePaths(group, piecesById);
          if (outlines) {
            if (showInternalSeams && outlines.innerPath) {
              ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
              ctx.lineWidth = Math.max(0.5, 0.7 * invZoom);
              ctx.stroke(outlines.innerPath);
            }
            if (detailedEdges) {
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
              ctx.lineWidth = Math.max(1.2, 2.0 * invZoom);
              ctx.stroke(outlines.outerPath);
            }
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
            ctx.lineWidth = Math.max(0.8, 1.0 * invZoom);
            ctx.stroke(outlines.outerPath);
          }
        }

        ctx.restore();
        if (shadowCasters.length) {
          const lbFast = group.localBounds;
          const gcFast = localToWorld(group, (lbFast.minX + lbFast.maxX) * 0.5, (lbFast.minY + lbFast.maxY) * 0.5);
          drawReceiverShadowsOnGroup(
            gi, group, wb, gcFast.x, gcFast.y, drawX, drawY, angleRad,
            0, 0, 0, 0, null, null, false
          );
        }
        continue;
      }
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

      const flipLift = flipPose ? flipPose.lift : 0;
      const shadowBaseZ = scatterPose && scatterPose.hBase !== undefined ? scatterPose.hBase : scatterLift;
      const shadowTipZ = scatterPose && scatterPose.hTip !== undefined ? scatterPose.hTip : scatterLift;
      const zMean = (shadowBaseZ + shadowTipZ) * 0.5;
      const lbGroup = group.localBounds;
      const groupCenterW = localToWorld(
        group,
        (lbGroup.minX + lbGroup.maxX) * 0.5,
        (lbGroup.minY + lbGroup.maxY) * 0.5
      );
      const pcx = (scatterPose && scatterPose.pivX !== undefined) ? scatterPose.pivX : groupCenterW.x;
      const pcy = (scatterPose && scatterPose.pivY !== undefined) ? scatterPose.pivY : groupCenterW.y;
      let slopeX_w = 0;
      let slopeY_w = 0;
      let H_center = 0;
      if (isDragged) {
        H_center = state.dragHeightW + flipLift * slabHeightWorld;
      } else if (scatterPose && scatterPose.slopeWx !== undefined) {
        slopeX_w = scatterPose.slopeWx * unitHeightWorld;
        slopeY_w = scatterPose.slopeWy * unitHeightWorld;
        H_center = (Math.max(0, scatterPose.zCenter) + flipLift * 0.28) * unitHeightWorld;
      } else {
        H_center = (zMean + flipLift * 0.28) * unitHeightWorld;
      }
      const flipEdgeMag = flipPose ? (flipPose.edgeFactor * cardThickness * 2.2 * (flipPose.signedScaleX >= 0 ? -1 : 1)) : 0;
      const thickDx = cardThickness > 0
        ? (cardThickness * 0.55 * lightX * (flipPose ? flipPose.scaleWidth : 1) + Math.cos(angleRad) * flipEdgeMag)
        : 0;
      const thickDy = cardThickness > 0
        ? (cardThickness * 1.05 * lightY * (1 + 0.22 * (shadowTipZ - shadowBaseZ)) + Math.sin(angleRad) * flipEdgeMag)
        : 0;
      const baseThickDx = thickDx * viewFlatBlend;
      const baseThickDy = thickDy * viewFlatBlend;

      // When using the static drag/rotate backbuffer, draw the single focused group's shadow directly right before its mesh
      if (isFocusCached && (isDragged || (state.physics3DEnabled && scatterPose && (scatterPose.supportedInStack || scatterLift > 0.001)))) {
        const dragShadowDx = baseThickDx + Math.max(-96, Math.min(96, lightX * (2.6 + H_center))) + 8 * lightX * flipLift;
        const dragShadowDy = baseThickDy + Math.max(-115, Math.min(115, lightY * (2.6 + H_center))) + 14 * lightY * flipLift;
        ctx.save();
        ctx.globalAlpha = UNIFORM_SHADOW_ALPHA;
        applyPlaneAtPivot(
          ctx, pcx, pcy, drawX, drawY, angleRad,
          0, 0, 0, dragShadowDx, dragShadowDy,
          group, scatterPose, flipPose, has3DXform, true, null
        );
        ctx.fillStyle = '#000';
        const dragUnified = getGroupUnifiedPath(group);
        if (dragUnified) ctx.fill(dragUnified);
        ctx.restore();
      }

      const lbDraw = group.localBounds;
      const mirrorSumX = (group.faceDown && !flipPose) ? (lbDraw.minX + lbDraw.maxX) : null;
      const cosDraw = Math.cos(angleRad);
      const sinDraw = Math.sin(angleRad);
      const localToDrawWorld = (lx, ly) => {
        const mx = mirrorSumX !== null ? mirrorSumX - lx : lx;
        return { x: drawX + cosDraw * mx - sinDraw * ly, y: drawY + sinDraw * mx + cosDraw * ly };
      };
      const hAtWorld = (wx, wy) => Math.max(0, H_center + slopeX_w * (wx - pcx) + slopeY_w * (wy - pcy));
      const topOffsetEarly = cardThickness > 0 ? slabHeightWorld : 0;

      // Tilted view: project every piece around its own center (and tessellate large on-screen
      // pieces into tiles) so the affine approximation of true perspective never stretches textures.
      const perPieceCenters = (usePersp3D && (tiltedNow || H_center > 0.01 || topOffsetEarly > 0.01))
        ? visiblePieces.map((piece) => {
          const wp = localToDrawWorld(piece.centerX, piece.centerY);
          const hp = hAtWorld(wp.x, wp.y);
          const info = getPerspInfoAt(wp.x, wp.y, hp + topOffsetEarly, viewW, viewH);
          const maxDim = Math.max(piece.bbox.w, piece.bbox.h);
          const screenSize = maxDim * state.camera.zoom * info.persp;
          let skip = info.dist < info.D * 0.42;
          if (!skip) {
            const r = screenSize * 1.2 + 8;
            if (info.x < -r || info.x > viewW + r || info.y < -r || info.y > viewH + r) skip = true;
          }
          const n = tiltedNow ? Math.max(1, Math.min(5, Math.ceil(screenSize / 130))) : 1;
          return { x: wp.x, y: wp.y, h: hp, skip, n };
        })
        : null;

      const getPieceTiles = (pi, cap = 5) => {
        if (!perPieceCenters) return [null];
        const pc = perPieceCenters[pi];
        if (pc.skip) return [];
        const n = isExpanded ? 1 : Math.min(cap, pc.n);
        if (n <= 1) return [null];
        const key = 'tiles' + n;
        if (pc[key]) return pc[key];
        const b = visiblePieces[pi].bbox;
        const tw = b.w / n;
        const th = b.h / n;
        const ov = 0.9 / Math.max(0.05, state.camera.zoom);
        const tiles = [];
        for (let ty = 0; ty < n; ty++) {
          for (let tx = 0; tx < n; tx++) {
            const wp = localToDrawWorld(b.x + (tx + 0.5) * tw, b.y + (ty + 0.5) * th);
            tiles.push({
              wx: wp.x,
              wy: wp.y,
              h: hAtWorld(wp.x, wp.y),
              rx: b.x + tx * tw - ov,
              ry: b.y + ty * th - ov,
              rw: tw + 2 * ov,
              rh: th + 2 * ov
            });
          }
        }
        pc[key] = tiles;
        return tiles;
      };

      const applyPieceTileTransform = (targetCtx, pi, tile, hOffW, dxB, dyB) => {
        const pc = perPieceCenters[pi];
        if (pc.skip) {
          targetCtx.scale(0, 0);
          return;
        }
        if (tile) {
          applyPlaneAtPivot(
            targetCtx, tile.wx, tile.wy, drawX, drawY, angleRad,
            slopeX_w, slopeY_w, tile.h + hOffW, dxB, dyB,
            group, scatterPose, flipPose, has3DXform, false
          );
          targetCtx.beginPath();
          targetCtx.rect(tile.rx, tile.ry, tile.rw, tile.rh);
          targetCtx.clip();
        } else {
          applyPlaneAtPivot(
            targetCtx, pc.x, pc.y, drawX, drawY, angleRad,
            slopeX_w, slopeY_w, pc.h + hOffW, dxB, dyB,
            group, scatterPose, flipPose, has3DXform, false
          );
        }
      };

      // 1.5 Extruded physical 3D cardboard solid mesh (real shaded side-wall quads)
      const topOffsetW = topOffsetWGlobal;
      if (cardThickness > 0) {
        const useSolidMesh = !isExpanded && (tiltedNow || (pieceScreenSize >= 24 && totalGroupCount <= 400));
        if (useSolidMesh) {
          const wallPal = visualFaceDown ? CARD_WALL_PALETTE_BACK : CARD_WALL_PALETTE_FRONT;
          const lightAngle = Math.atan2(-lightY, -lightX) - angleRad;
          const mirrorNormSign = (group.faceDown && !flipPose) ? -1 : 1;
          const localLx = Math.cos(lightAngle) * mirrorNormSign;
          const localLy = Math.sin(lightAngle);
          for (let bi = 0; bi < 12; bi++) _renderWallBuckets[bi].length = 0;
          const buckets = _renderWallBuckets;
          _renderRimSegs.length = 0;
          const rimSegs = detailedEdges ? _renderRimSegs : null;

          let sharedMBot = null;
          let sharedMTop = null;
          if (!perPieceCenters) {
            ctx.save();
            applyPlaneAtPivot(
              ctx, pcx, pcy, drawX, drawY, angleRad,
              slopeX_w, slopeY_w, H_center, baseThickDx, baseThickDy,
              group, scatterPose, flipPose, has3DXform, false
            );
            sharedMBot = ctx.getTransform();
            ctx.restore();

            ctx.save();
            applyPlaneAtPivot(
              ctx, pcx, pcy, drawX, drawY, angleRad,
              slopeX_w, slopeY_w, H_center + topOffsetW, 0, 0,
              group, scatterPose, flipPose, has3DXform, false
            );
            sharedMTop = ctx.getTransform();
            ctx.restore();
          }

          for (let pi = 0; pi < visiblePieces.length; pi++) {
            const piece = visiblePieces[pi];
            const pc = perPieceCenters ? perPieceCenters[pi] : null;
            if (pc && pc.skip) continue;
            let mBot = sharedMBot;
            let mTop = sharedMTop;
            if (!mBot) {
              ctx.save();
              applyPlaneAtPivot(
                ctx, pc.x, pc.y, drawX, drawY, angleRad,
                slopeX_w, slopeY_w, pc.h, baseThickDx, baseThickDy,
                group, scatterPose, flipPose, has3DXform, false
              );
              mBot = ctx.getTransform();
              ctx.restore();

              ctx.save();
              applyPlaneAtPivot(
                ctx, pc.x, pc.y, drawX, drawY, angleRad,
                slopeX_w, slopeY_w, pc.h + topOffsetW, 0, 0,
                group, scatterPose, flipPose, has3DXform, false
              );
              mTop = ctx.getTransform();
              ctx.restore();
            }

            const windingSign = (mBot.a * mBot.d - mBot.b * mBot.c) >= 0 ? 1 : -1;
            const wallEdges = getPieceWallEdges(piece);
            for (let ei = 0; ei < wallEdges.length; ei++) {
              const edge = wallEdges[ei];
              if (edge.neighborId >= 0 && piecesById[edge.neighborId].group === group) {
                continue;
              }
              const segs = edge.segs;
              for (let si = 0; si < segs.length; si++) {
                const seg = segs[si];
                const b0x = mBot.a * seg.x0 + mBot.c * seg.y0 + mBot.e;
                const b0y = mBot.b * seg.x0 + mBot.d * seg.y0 + mBot.f;
                const b1x = mBot.a * seg.x1 + mBot.c * seg.y1 + mBot.e;
                const b1y = mBot.b * seg.x1 + mBot.d * seg.y1 + mBot.f;
                const t0x = mTop.a * seg.x0 + mTop.c * seg.y0 + mTop.e;
                const t0y = mTop.b * seg.x0 + mTop.d * seg.y0 + mTop.f;
                const cross = ((b1x - b0x) * (t0y - b0y) - (b1y - b0y) * (t0x - b0x)) * windingSign;
                if (cross <= 0.01) continue;
                const t1x = mTop.a * seg.x1 + mTop.c * seg.y1 + mTop.e;
                const t1y = mTop.b * seg.x1 + mTop.d * seg.y1 + mTop.f;
                const dot = seg.nx * localLx + seg.ny * localLy;
                const bi = Math.max(0, Math.min(11, Math.round(((dot + 1) * 0.5) * 11)));
                buckets[bi].push(b0x, b0y, b1x, b1y, t1x, t1y, t0x, t0y);
                if (rimSegs) {
                  rimSegs.push(b0x, b0y, b1x, b1y);
                }
              }
            }
          }

          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.lineJoin = 'round';
          ctx.lineWidth = 0.85;
          for (let bi = 0; bi < 12; bi++) {
            const arr = buckets[bi];
            if (!arr.length) continue;
            ctx.fillStyle = wallPal[bi];
            ctx.strokeStyle = wallPal[bi];
            ctx.beginPath();
            for (let k = 0; k < arr.length; k += 8) {
              ctx.moveTo(arr[k], arr[k + 1]);
              ctx.lineTo(arr[k + 2], arr[k + 3]);
              ctx.lineTo(arr[k + 4], arr[k + 5]);
              ctx.lineTo(arr[k + 6], arr[k + 7]);
              ctx.closePath();
            }
            ctx.fill();
            ctx.stroke();
          }
          if (rimSegs && rimSegs.length) {
            ctx.strokeStyle = 'rgba(20, 14, 10, 0.58)';
            ctx.lineWidth = Math.max(0.75, 0.9 * dpr);
            ctx.beginPath();
            for (let k = 0; k < rimSegs.length; k += 4) {
              ctx.moveTo(rimSegs[k], rimSegs[k + 1]);
              ctx.lineTo(rimSegs[k + 2], rimSegs[k + 3]);
            }
            ctx.stroke();
          }
          ctx.restore();
        } else {
          ctx.save();
          applyPlaneAtPivot(
            ctx, pcx, pcy, drawX, drawY, angleRad,
            slopeX_w, slopeY_w, H_center, baseThickDx, baseThickDy,
            group, scatterPose, flipPose, has3DXform, false
          );
          ctx.fillStyle = visualFaceDown ? '#4c4138' : '#65513f';
          ctx.strokeStyle = 'rgba(20, 14, 10, 0.58)';
          ctx.lineWidth = Math.max(0.6, 0.8 * invZoom);
          ctx.lineJoin = 'round';
          for (let pi = 0; pi < visiblePieces.length; pi++) {
            const piece = visiblePieces[pi];
            if (isExpanded) {
              const xf = pieceTransforms[pi];
              ctx.save();
              if (xf.amount > 0.0005) applyPieceCelebrationTransform(ctx, piece, xf);
              ctx.fill(piece.path);
              if (detailedEdges) ctx.stroke(piece.path);
              ctx.restore();
            } else {
              ctx.fill(piece.path);
              if (detailedEdges) ctx.stroke(piece.path);
            }
          }
          ctx.restore();
        }
      }

      let tiltShadeGrad = null;
      if (scatterPose && scatterPose.hasHingeTilt && scatterPose.hDelta > 0.06) {
        const lb = group.localBounds;
        const lCx = (lb.minX + lb.maxX) / 2;
        const lCy = (lb.minY + lb.maxY) / 2;
        const tRot = scatterPose.tiltDirRad || 0;
        const hSpan = getTiltHalfSpan(lb, tRot);
        const gx = Math.cos(tRot) * hSpan;
        const gy = Math.sin(tRot) * hSpan;
        const worldLightRad = Math.atan2(-lightY, -lightX);
        const localLightRad = worldLightRad - angleRad;
        const lightFactor = 0.55 + 0.45 * Math.cos(tRot - localLightRad);
        const shadeStrength = Math.min(1, Math.max(0.28, scatterPose.hDelta * 2.1 * Math.max(0.45, scatterPose.tiltMag)));
        tiltShadeGrad = ctx.createLinearGradient(lCx - gx, lCy - gy, lCx + gx, lCy + gy);
        tiltShadeGrad.addColorStop(0, `rgba(0, 0, 0, ${0.20 * shadeStrength * (1.2 - 0.4 * lightFactor)})`);
        tiltShadeGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
        tiltShadeGrad.addColorStop(1, `rgba(255, 255, 255, ${0.18 * shadeStrength * Math.max(0.25, lightFactor)})`);
      }

      const setupPieceTopCtx = (pi, tile = null) => {
        if (perPieceCenters) {
          applyPieceTileTransform(ctx, pi, tile, topOffsetW, 0, 0);
        }
      };

      if (!perPieceCenters) {
        ctx.save();
        applyPlaneAtPivot(
          ctx, pcx, pcy, drawX, drawY, angleRad,
          slopeX_w, slopeY_w, H_center + topOffsetW, 0, 0,
          group, scatterPose, flipPose, has3DXform, false
        );
      }

      // 2. Clipped image fill pass (uses pre-clipped sprite atlas when possible; falls back to vector clip on close zoom)
      for (let pi = 0; pi < visiblePieces.length; pi++) {
        const piece = visiblePieces[pi];
        const faceTiles = getPieceTiles(pi);
        const fastSprite = (!visualFaceDown && !tiltShadeGrad && useSpriteAtlas) ? getPieceSprite(piece) : null;
        for (let ti = 0; ti < faceTiles.length; ti++) {
          const tile = faceTiles[ti];
          if (fastSprite && !tile && !perPieceCenters && !isExpanded) {
            ctx.drawImage(fastSprite.canvas, fastSprite.sx, fastSprite.sy, fastSprite.sw, fastSprite.sh, fastSprite.dx, fastSprite.dy, fastSprite.dw, fastSprite.dh);
            continue;
          }
          ctx.save();
          setupPieceTopCtx(pi, tile);
          if (isExpanded) {
            const xf = pieceTransforms[pi];
            if (xf.amount > 0.0005) applyPieceCelebrationTransform(ctx, piece, xf);
          }

          if (fastSprite) {
            ctx.drawImage(fastSprite.canvas, fastSprite.sx, fastSprite.sy, fastSprite.sw, fastSprite.sh, fastSprite.dx, fastSprite.dy, fastSprite.dw, fastSprite.dh);
          } else {
            ctx.clip(piece.path);
            if (visualFaceDown) {
              const bs = state.backingStyle;
              ctx.fillStyle = (bs && (bs.pattern || bs.baseColor)) || '#7c90a0';
              ctx.fillRect(piece.bbox.x - 2, piece.bbox.y - 2, piece.bbox.w + 4, piece.bbox.h + 4);
              if (bs && bs.innerRim && detailedEdges) {
                ctx.strokeStyle = bs.innerRim;
                ctx.lineWidth = Math.max(1.5, 2.4 * invZoom);
                ctx.stroke(piece.path);
              }
            } else {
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
            }
            if (tiltShadeGrad) {
              ctx.fillStyle = tiltShadeGrad;
              ctx.fillRect(piece.bbox.x - 2, piece.bbox.y - 2, piece.bbox.w + 4, piece.bbox.h + 4);
            }
          }
          ctx.restore();
        }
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
          setupPieceTopCtx(pi);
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
      } else if (!perPieceCenters) {
        if (group.pieces.length === 1) {
          const pPath = group.pieces[0].path;
          if (isDragged || (detailedEdges && totalGroupCount <= 400)) {
            ctx.strokeStyle = isDragged ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.25)';
            ctx.lineWidth = Math.max(1.2, 2.0 * invZoom);
            ctx.stroke(pPath);
          }
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
          ctx.lineWidth = Math.max(0.8, 1.0 * invZoom);
          ctx.stroke(pPath);
          if (celGlowAlpha > 0) {
            ctx.strokeStyle = `rgba(250, 204, 21, ${celGlowAlpha * 0.85})`;
            ctx.lineWidth = Math.max(2.5, 4.0 * invZoom);
            ctx.stroke(pPath);
          }
        } else {
          const outlines = getGroupOutlinePaths(group, piecesById);
          if (outlines) {
            if (outlines.innerPath) {
              if (showInternalSeams) {
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
                ctx.lineWidth = Math.max(0.5, 0.7 * invZoom);
                ctx.stroke(outlines.innerPath);
              }
              if (celGlowAlpha > 0) {
                ctx.strokeStyle = `rgba(110, 231, 183, ${celGlowAlpha * 0.65})`;
                ctx.lineWidth = Math.max(1.8, 2.8 * invZoom);
                ctx.stroke(outlines.innerPath);
              }
            }
            if (detailedEdges || isDragged) {
              ctx.strokeStyle = isDragged ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.25)';
              ctx.lineWidth = Math.max(1.2, 2.0 * invZoom);
              ctx.stroke(outlines.outerPath);
            }
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
            ctx.lineWidth = Math.max(0.8, 1.0 * invZoom);
            ctx.stroke(outlines.outerPath);
            if (celGlowAlpha > 0) {
              ctx.strokeStyle = `rgba(250, 204, 21, ${celGlowAlpha * 0.85})`;
              ctx.lineWidth = Math.max(2.5, 4.0 * invZoom);
              ctx.stroke(outlines.outerPath);
            }
          }
        }
      } else {
        for (let pi = 0; pi < visiblePieces.length; pi++) {
          const piece = visiblePieces[pi];
          const edgeTiles = getPieceTiles(pi);
          for (let ti = 0; ti < edgeTiles.length; ti++) {
          if (perPieceCenters) {
            ctx.save();
            setupPieceTopCtx(pi, edgeTiles[ti]);
          }
          if (group.pieces.length === 1 && celGlowAlpha <= 0 && (!detailedEdges || totalGroupCount > 400)) {
            if (isDragged) {
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
              ctx.lineWidth = Math.max(1.2, 2.0 * invZoom);
              ctx.stroke(piece.path);
            }
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
            ctx.lineWidth = Math.max(0.8, 1.0 * invZoom);
            ctx.stroke(piece.path);
          } else {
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
          if (perPieceCenters) {
            ctx.restore();
          }
          }
        }
      }

      if (!perPieceCenters) {
        ctx.restore();
      }

      if (!isExpanded && !isDragged && shadowCasters.length) {
        drawReceiverShadowsOnGroup(
          gi, group, wb, pcx, pcy, drawX, drawY, angleRad,
          H_center, topOffsetW, slopeX_w, slopeY_w,
          scatterPose, flipPose, has3DXform
        );
      }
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
      if (usePersp3D) {
        const flb = flash.group.localBounds;
        const fcw = localToWorld(flash.group, (flb.minX + flb.maxX) * 0.5, (flb.minY + flb.maxY) * 0.5);
        applyPerspectivePlane(
          ctx, viewW, viewH, fcw.x, fcw.y,
          flash.group.x, flash.group.y, (flash.group.angleDeg || 0) * (Math.PI / 180),
          0, 0, cardThickness > 0 ? slabHeightWorld : 0,
          flash.group, null, null, false
        );
      } else {
        ctx.translate(flash.group.x, flash.group.y);
        if (flash.group.angleDeg) ctx.rotate(flash.group.angleDeg * (Math.PI / 180));
      }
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

  // Prevent mobile browser double-tap zoom and Safari pinch-zoom on the page chrome
  let lastTouchEndAt = 0;
  document.addEventListener('touchend', (e) => {
    const now = performance.now();
    if (now - lastTouchEndAt <= 320 && e.touches.length === 0) {
      const target = e.target;
      const tag = target && target.tagName;
      if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA' && tag !== 'BUTTON' && !(target && target.closest && target.closest('button, label, input, select'))) {
        e.preventDefault();
      }
    }
    lastTouchEndAt = now;
  }, { passive: false });

  document.addEventListener('gesturestart', (e) => {
    e.preventDefault();
  }, { passive: false });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveGameNow();
    }
  });
  window.addEventListener('pagehide', saveGameNow);
  window.addEventListener('resize', resizeCanvas);
  if (typeof ResizeObserver === 'function') {
    const boardResizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    boardResizeObserver.observe(boardContainer);
  }
  resizeCanvas();
  loadStoredOptions();
  restoreSavedGame();
  requestAnimationFrame(render);
})(window);
