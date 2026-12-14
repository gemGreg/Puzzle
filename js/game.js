(function (global) {
  'use strict';

  const PuzzleGeometry = global.PuzzleGeometry;

  // DOM Elements
  const canvas = document.getElementById('puzzle-canvas');
  const ctx = canvas.getContext('2d');
  const boardContainer = document.getElementById('board-container');

  const btnChooseImage = document.getElementById('btn-choose-image');
  const btnWelcomeChoose = document.getElementById('btn-welcome-choose');
  const btnWinChoose = document.getElementById('btn-win-choose');
  const btnSampleImage = document.getElementById('btn-sample-image');
  const fileInput = document.getElementById('file-input');

  const selectPieceCount = document.getElementById('piece-count');
  const btnReshuffle = document.getElementById('btn-reshuffle');
  const btnPreview = document.getElementById('btn-preview');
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
  const previewImg = document.getElementById('preview-img');
  const btnClosePreview = document.getElementById('btn-close-preview');
  const winBanner = document.getElementById('win-banner');
  const winDetails = document.getElementById('win-details');
  const btnWinAgain = document.getElementById('btn-win-again');
  const btnWinDismiss = document.getElementById('btn-win-dismiss');
  const dropOverlay = document.getElementById('drop-overlay');

  // Game State
  const state = {
    sourceImage: null,       // HTMLImageElement or HTMLCanvasElement
    sourceCanvas: null,      // Pre-scaled crisp offscreen canvas matching boardW x boardH * scale
    imageScale: 1,
    puzzle: null,            // Output from PuzzleGeometry.generatePuzzle
    groups: [],              // Array of { id, x, y, zIndex, pieces }
    maxZ: 1,
    nextGroupId: 1,
    camera: { x: 0, y: 0, zoom: 1 },
    dragGroup: null,
    dragOffset: { x: 0, y: 0 },
    isPanning: false,
    panButton: -1,
    panLast: { x: 0, y: 0 },
    snapFlashes: [],         // [{ group, sides, startTime, duration }]
    startTime: 0,
    elapsedSeconds: 0,
    timerInterval: null,
    solved: false,
    needsRender: true
  };

  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = boardContainer.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    state.needsRender = true;
  }

  function openFilePicker() {
    fileInput.value = '';
    fileInput.click();
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        startNewPuzzleWithImage(img, reader.result);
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

  function startNewPuzzleWithImage(img, previewUrl) {
    state.sourceImage = img;
    previewImg.src = previewUrl;
    welcomeOverlay.hidden = true;
    winBanner.hidden = true;
    statsPanel.hidden = false;

    btnReshuffle.disabled = false;
    btnPreview.disabled = false;
    btnCenter.disabled = false;
    btnZoomIn.disabled = false;
    btnZoomOut.disabled = false;

    buildAndScatterPuzzle();
  }

  function buildAndScatterPuzzle() {
    const img = state.sourceImage;
    if (!img) return;

    const rawW = img.naturalWidth || img.width;
    const rawH = img.naturalHeight || img.height;

    // Normalize logical board dimensions (longer side around 720px)
    const maxLogical = 720;
    const minLogical = 420;
    let boardW, boardH;
    if (rawW >= rawH) {
      boardW = Math.max(minLogical, Math.min(maxLogical, rawW));
      boardH = Math.round(boardW * (rawH / rawW));
    } else {
      boardH = Math.max(minLogical, Math.min(maxLogical, rawH));
      boardW = Math.round(boardH * (rawW / rawH));
    }

    // Create crisp scaled source canvas (2x logical size, capped by source image size or 1800px)
    const targetSrcScale = Math.min(2.2, Math.max(1, Math.min(1800 / boardW, 1800 / boardH)));
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = Math.round(boardW * targetSrcScale);
    srcCanvas.height = Math.round(boardH * targetSrcScale);
    const sCtx = srcCanvas.getContext('2d');
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(img, 0, 0, srcCanvas.width, srcCanvas.height);

    state.sourceCanvas = srcCanvas;
    state.imageScale = targetSrcScale;

    const targetPieces = parseInt(selectPieceCount.value, 10) || 24;
    const puzzle = PuzzleGeometry.generatePuzzle(boardW, boardH, targetPieces);
    state.puzzle = puzzle;
    state.groups = [];
    state.maxZ = 1;
    state.nextGroupId = 1;
    state.dragGroup = null;
    state.snapFlashes = [];
    state.solved = false;
    winBanner.hidden = true;

    scatterPieces(puzzle);
    centerView();
    resetTimer();
    updateStats();
    state.needsRender = true;
  }

  /**
   * Randomly scatter pieces across the board in shuffled slots with random jitter
   * so pieces start separated and well-distributed without piling up on one spot.
   */
  function scatterPieces(puzzle) {
    const pieces = puzzle.pieces.slice();
    // Fisher-Yates shuffle
    for (let i = pieces.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pieces[i];
      pieces[i] = pieces[j];
      pieces[j] = tmp;
    }

    const slotCols = Math.ceil(Math.sqrt(pieces.length * (puzzle.boardW / puzzle.boardH)));
    const slotRows = Math.ceil(pieces.length / slotCols);
    const spacingX = puzzle.cellW * 1.62;
    const spacingY = puzzle.cellH * 1.62;
    const totalW = slotCols * spacingX;
    const totalH = slotRows * spacingY;
    const originX = -totalW / 2 + spacingX / 2;
    const originY = -totalH / 2 + spacingY / 2;

    pieces.forEach((piece, idx) => {
      const sc = idx % slotCols;
      const sr = Math.floor(idx / slotCols);
      const jitterX = (Math.random() - 0.5) * spacingX * 0.42;
      const jitterY = (Math.random() - 0.5) * spacingY * 0.42;

      const targetCenterX = originX + sc * spacingX + jitterX;
      const targetCenterY = originY + sr * spacingY + jitterY;

      const group = {
        id: state.nextGroupId++,
        x: targetCenterX - piece.centerX,
        y: targetCenterY - piece.centerY,
        zIndex: state.maxZ++,
        pieces: [piece]
      };
      piece.group = group;
      state.groups.push(group);
    });
  }

  function getGroupWorldBounds(group) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < group.pieces.length; i++) {
      const b = group.pieces[i].bbox;
      minX = Math.min(minX, group.x + b.x);
      minY = Math.min(minY, group.y + b.y);
      maxX = Math.max(maxX, group.x + b.x + b.w);
      maxY = Math.max(maxY, group.y + b.y + b.h);
    }
    return { minX, minY, maxX, maxY };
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
      Math.max(0.2, Math.min((viewW - padding * 2) / worldW, (viewH - padding * 2) / worldH))
    );

    const worldCenterX = (minX + maxX) / 2;
    const worldCenterY = (minY + maxY) / 2;

    state.camera.zoom = zoom;
    state.camera.x = viewW / 2 - worldCenterX * zoom;
    state.camera.y = viewH / 2 - worldCenterY * zoom;

    updateZoomLabel();
    state.needsRender = true;
  }

  function setZoomAt(newZoom, screenX, screenY) {
    const clamped = Math.min(3.2, Math.max(0.18, newZoom));
    const worldX = (screenX - state.camera.x) / state.camera.zoom;
    const worldY = (screenY - state.camera.y) / state.camera.zoom;

    state.camera.zoom = clamped;
    state.camera.x = screenX - worldX * clamped;
    state.camera.y = screenY - worldY * clamped;
    updateZoomLabel();
    state.needsRender = true;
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

  /**
   * Pixel-accurate hit-test of pieces across all groups from top to bottom.
   * Uses identity transform on ctx so Path2D matches local board coordinates directly.
   */
  function findTopGroupAtWorld(wx, wy) {
    const sorted = state.groups.slice().sort((a, b) => a.zIndex - b.zIndex);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    let found = null;

    for (let i = sorted.length - 1; i >= 0; i--) {
      const g = sorted[i];
      const lx = wx - g.x;
      const ly = wy - g.y;
      for (let j = 0; j < g.pieces.length; j++) {
        const p = g.pieces[j];
        if (
          lx >= p.bbox.x &&
          lx <= p.bbox.x + p.bbox.w &&
          ly >= p.bbox.y &&
          ly <= p.bbox.y + p.bbox.h &&
          ctx.isPointInPath(p.path, lx, ly)
        ) {
          found = g;
          break;
        }
      }
      if (found) break;
    }

    ctx.restore();
    return found;
  }

  function bringGroupToFront(group) {
    group.zIndex = ++state.maxZ;
  }

  /**
   * Check if dragGroup was released close enough to any matching neighbor group,
   * and permanently merge them (including multi-way bridge merges).
   */
  function trySnapAndMerge(dragGroup) {
    if (!state.puzzle) return;
    const piecesById = state.puzzle.pieces;
    const snapThreshold = Math.max(20, state.puzzle.avgCellSize * 0.28);

    // Find closest unmerged matching neighbor group
    let bestTarget = null;
    let bestDist = Infinity;

    for (let i = 0; i < dragGroup.pieces.length; i++) {
      const piece = dragGroup.pieces[i];
      for (let s = 0; s < piece.sides.length; s++) {
        const nid = piece.sides[s].neighborId;
        if (nid < 0) continue;
        const neighbor = piecesById[nid];
        const neighborGroup = neighbor.group;
        if (!neighborGroup || neighborGroup === dragGroup) continue;

        const dist = Math.hypot(neighborGroup.x - dragGroup.x, neighborGroup.y - dragGroup.y);
        if (dist <= snapThreshold && dist < bestDist) {
          bestDist = dist;
          bestTarget = neighborGroup;
        }
      }
    }

    if (!bestTarget) return;

    // Snap dragged group into exact alignment with the matched target group
    dragGroup.x = bestTarget.x;
    dragGroup.y = bestTarget.y;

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
      const idx = state.groups.indexOf(source);
      if (idx !== -1) state.groups.splice(idx, 1);
    };

    absorbGroup(bestTarget, dragGroup);

    // Chain-merge any other neighbor groups that also align within tolerance after snapping
    let expanded = true;
    while (expanded) {
      expanded = false;
      for (let i = 0; i < bestTarget.pieces.length; i++) {
        const piece = bestTarget.pieces[i];
        for (let s = 0; s < piece.sides.length; s++) {
          const nid = piece.sides[s].neighborId;
          if (nid < 0) continue;
          const otherGroup = piecesById[nid].group;
          if (!otherGroup || otherGroup === bestTarget) continue;

          const dist = Math.hypot(otherGroup.x - bestTarget.x, otherGroup.y - bestTarget.y);
          if (dist <= snapThreshold) {
            absorbGroup(bestTarget, otherGroup);
            expanded = true;
            break;
          }
        }
        if (expanded) break;
      }
    }

    bringGroupToFront(bestTarget);

    if (flashSides.length) {
      state.snapFlashes.push({
        group: bestTarget,
        sides: flashSides,
        startTime: performance.now(),
        duration: 420
      });
    }

    updateStats();
    checkVictory();
    state.needsRender = true;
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

    statPieces.textContent = `Grupy: ${groupCount} / ${totalPieces}`;
    statProgress.textContent = `${pct}%`;
  }

  function checkVictory() {
    if (!state.puzzle || state.solved) return;
    if (state.groups.length === 1) {
      state.solved = true;
      stopTimer();
      winDetails.textContent = `Połączono wszystkie ${state.puzzle.pieces.length} puzzli w czasie ${formatTime(state.elapsedSeconds)}.`;
      winBanner.hidden = false;
    }
  }

  function formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function resetTimer() {
    stopTimer();
    state.startTime = Date.now();
    state.elapsedSeconds = 0;
    statTimer.textContent = '00:00';
    state.timerInterval = setInterval(() => {
      if (state.solved) return;
      state.elapsedSeconds = Math.floor((Date.now() - state.startTime) / 1000);
      statTimer.textContent = formatTime(state.elapsedSeconds);
    }, 500);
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

  canvas.addEventListener('pointerdown', (e) => {
    if (!state.puzzle) return;
    const pos = getCanvasCoords(e);

    // Right button (2) or Middle button (1): Pan the board
    if (e.button === 2 || e.button === 1) {
      e.preventDefault();
      state.isPanning = true;
      state.panButton = e.button;
      state.panLast = pos;
      canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      return;
    }

    // Left button (0): Drag puzzle piece / group
    if (e.button === 0) {
      const world = screenToWorld(pos.x, pos.y);
      const hitGroup = findTopGroupAtWorld(world.x, world.y);
      if (hitGroup) {
        state.dragGroup = hitGroup;
        state.dragOffset = {
          x: world.x - hitGroup.x,
          y: world.y - hitGroup.y
        };
        bringGroupToFront(hitGroup);
        canvas.style.cursor = 'grabbing';
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        state.needsRender = true;
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!state.puzzle) return;
    const pos = getCanvasCoords(e);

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
      state.dragGroup.x = world.x - state.dragOffset.x;
      state.dragGroup.y = world.y - state.dragOffset.y;
      state.needsRender = true;
      return;
    }

    // Hover cursor feedback
    if (e.target === canvas) {
      const world = screenToWorld(pos.x, pos.y);
      const hover = findTopGroupAtWorld(world.x, world.y);
      canvas.style.cursor = hover ? 'grab' : 'default';
    }
  });

  function finishPointerAction(e) {
    if (state.isPanning && (e.button === state.panButton || e.type === 'pointercancel')) {
      state.isPanning = false;
      state.panButton = -1;
      canvas.style.cursor = 'default';
    }

    if (state.dragGroup && (e.button === 0 || e.type === 'pointercancel')) {
      const releasedGroup = state.dragGroup;
      state.dragGroup = null;
      canvas.style.cursor = 'grab';
      trySnapAndMerge(releasedGroup);
      state.needsRender = true;
    }
  }

  window.addEventListener('pointerup', finishPointerAction);
  window.addEventListener('pointercancel', finishPointerAction);

  canvas.addEventListener('wheel', (e) => {
    if (!state.puzzle) return;
    e.preventDefault();
    const pos = getCanvasCoords(e);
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

  btnChooseImage.addEventListener('click', openFilePicker);
  btnWelcomeChoose.addEventListener('click', openFilePicker);
  btnWinChoose.addEventListener('click', openFilePicker);
  btnSampleImage.addEventListener('click', generateSampleImage);

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) loadFile(file);
  });

  selectPieceCount.addEventListener('change', () => {
    if (state.sourceImage) {
      buildAndScatterPuzzle();
    }
  });

  btnReshuffle.addEventListener('click', () => {
    if (state.sourceImage) {
      buildAndScatterPuzzle();
    }
  });

  btnWinAgain.addEventListener('click', () => {
    if (state.sourceImage) {
      buildAndScatterPuzzle();
    }
  });

  btnWinDismiss.addEventListener('click', () => {
    winBanner.hidden = true;
  });

  btnPreview.addEventListener('click', () => {
    previewBox.hidden = !previewBox.hidden;
    btnPreview.classList.toggle('active', !previewBox.hidden);
  });

  btnClosePreview.addEventListener('click', () => {
    previewBox.hidden = true;
    btnPreview.classList.remove('active');
  });

  btnCenter.addEventListener('click', centerView);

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

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let x = offsetX; x < viewW; x += step) {
      for (let y = offsetY; y < viewH; y += step) {
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }

  function render(now) {
    requestAnimationFrame(render);

    const hasAnimations = state.snapFlashes.length > 0;
    if (!state.needsRender && !hasAnimations) return;
    state.needsRender = false;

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

    const sortedGroups = state.groups.slice().sort((a, b) => a.zIndex - b.zIndex);
    const srcScale = state.imageScale;
    const srcW = state.sourceCanvas.width;
    const srcH = state.sourceCanvas.height;
    const piecesById = state.puzzle.pieces;
    const invZoom = 1 / state.camera.zoom;

    for (let gi = 0; gi < sortedGroups.length; gi++) {
      const group = sortedGroups[gi];
      const isDragged = group === state.dragGroup;

      ctx.save();
      ctx.translate(group.x, group.y);

      // 1. Fast drop shadow pass (elevated for dragged group)
      const shadowDx = isDragged ? 6 : 2.2;
      const shadowDy = isDragged ? 10 : 3.4;
      ctx.save();
      ctx.translate(shadowDx, shadowDy);
      ctx.fillStyle = isDragged ? 'rgba(0, 0, 0, 0.42)' : 'rgba(0, 0, 0, 0.25)';
      for (let pi = 0; pi < group.pieces.length; pi++) {
        ctx.fill(group.pieces[pi].path);
      }
      ctx.restore();

      // 2. Clipped image fill pass
      for (let pi = 0; pi < group.pieces.length; pi++) {
        const piece = group.pieces[pi];
        ctx.save();
        ctx.clip(piece.path);

        // Expand blit rect slightly by 1px to avoid subpixel edge gaps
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

      // 3. Edge outlines & bevels:
      //    - Connected internal edges get a barely-there seam so merged groups look unified
      //    - Unconnected outer edges of the group get a crisp dark outline + inner light highlight
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let pi = 0; pi < group.pieces.length; pi++) {
        const piece = group.pieces[pi];
        for (let s = 0; s < piece.sides.length; s++) {
          const side = piece.sides[s];
          const isConnected = side.neighborId >= 0 && piecesById[side.neighborId].group === group;

          if (isConnected) {
            // Draw ultra-subtle internal seam only once (from lower piece id)
            if (piece.id < side.neighborId) {
              ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
              ctx.lineWidth = Math.max(0.5, 0.7 * invZoom);
              ctx.stroke(side.edgePath);
            }
          } else {
            ctx.strokeStyle = isDragged ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.25)';
            ctx.lineWidth = Math.max(1.2, 2.0 * invZoom);
            ctx.stroke(side.edgePath);

            ctx.strokeStyle = 'rgba(0, 0, 0, 0.52)';
            ctx.lineWidth = Math.max(0.8, 1.0 * invZoom);
            ctx.stroke(side.edgePath);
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

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  requestAnimationFrame(render);
})(window);
