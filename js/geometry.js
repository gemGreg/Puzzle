(function (global) {
  'use strict';

  const PuzzleGeometry = {};

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  /**
   * Convert a sequence of waypoints [{x, y}] into cubic Bezier segments
   * using a smooth uniform Catmull-Rom spline (tau = 0.5).
   * Reversing the returned cubic segments produces the exact inverse curve.
   */
  function catmullRomToCubics(points) {
    const cubics = [];
    const n = points.length;
    if (n < 2) return cubics;

    for (let i = 0; i < n - 1; i++) {
      const p0 = i > 0 ? points[i - 1] : {
        x: points[0].x - (points[1].x - points[0].x),
        y: points[0].y - (points[1].y - points[0].y)
      };
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = i + 2 < n ? points[i + 2] : {
        x: points[n - 1].x + (points[n - 1].x - points[n - 2].x),
        y: points[n - 1].y + (points[n - 1].y - points[n - 2].y)
      };

      const cp1 = {
        x: p1.x + (p2.x - p0.x) / 6,
        y: p1.y + (p2.y - p0.y) / 6
      };
      const cp2 = {
        x: p2.x - (p3.x - p1.x) / 6,
        y: p2.y - (p3.y - p1.y) / 6
      };

      cubics.push({
        start: { x: p1.x, y: p1.y },
        cp1,
        cp2,
        end: { x: p2.x, y: p2.y }
      });
    }
    return cubics;
  }

  /**
   * Reverse an array of cubic Bezier segments so the path runs from end -> start.
   */
  function reverseCubics(cubics) {
    const out = [];
    for (let i = cubics.length - 1; i >= 0; i--) {
      const c = cubics[i];
      out.push({
        start: { x: c.end.x, y: c.end.y },
        cp1: { x: c.cp2.x, y: c.cp2.y },
        cp2: { x: c.cp1.x, y: c.cp1.y },
        end: { x: c.start.x, y: c.start.y }
      });
    }
    return out;
  }

  /**
   * Generate an irregular, organic, rounded jigsaw edge from pA to pB.
   * Returns cubic Bezier segments in board coordinates.
   */
  function createOrganicEdge(pA, pB, avgCellSize) {
    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const len = Math.hypot(dx, dy);
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;

    // Limit perpendicular protrusion relative to the smaller of edge length & avgCellSize
    // so tabs on jittered edges never collide with adjacent or opposite edges.
    const tabScale = Math.min(len, avgCellSize);

    const dir = Math.random() < 0.5 ? 1 : -1;
    const centerU = randRange(0.42, 0.58);
    const neckHalf = randRange(0.075, 0.105);
    const headLeft = neckHalf + randRange(0.045, 0.085);
    const headRight = neckHalf + randRange(0.045, 0.085);
    const skew = randRange(-0.03, 0.03);
    const headDepth = randRange(0.19, 0.255) * tabScale;
    const shoulderL = randRange(-0.04, 0.04) * tabScale;
    const shoulderR = randRange(-0.04, 0.04) * tabScale;
    const neckDepth = randRange(0.02, 0.045) * tabScale;
    const lobeHeight = randRange(0.55, 0.67);
    const crownTilt = randRange(-0.02, 0.02);

    const toBoard = (u, v) => ({
      x: pA.x + tx * (u * len) + nx * v,
      y: pA.y + ty * (u * len) + ny * v
    });

    const leftNeckU = centerU - neckHalf;
    const rightNeckU = centerU + neckHalf;
    const leftLobeU = centerU - headLeft + skew;
    const rightLobeU = centerU + headRight + skew;

    // Guarantee w1u < leftLobeU < leftNeckU and rightNeckU < rightLobeU < w7u
    // so the Catmull-Rom spline forms a smooth rounded bulb with zero cusps/loops.
    const w1u = Math.max(0.07, Math.min(leftNeckU - 0.09, leftLobeU - 0.045));
    const w7u = Math.min(0.93, Math.max(rightNeckU + 0.09, rightLobeU + 0.045));

    const waypoints = [
      toBoard(0, 0),
      toBoard(w1u, shoulderL),
      toBoard(leftNeckU, dir * neckDepth),
      toBoard(leftLobeU, dir * headDepth * lobeHeight),
      toBoard(centerU + skew * 1.15 + crownTilt, dir * headDepth),
      toBoard(rightLobeU, dir * headDepth * (lobeHeight + randRange(-0.04, 0.04))),
      toBoard(rightNeckU, dir * neckDepth),
      toBoard(w7u, shoulderR),
      toBoard(1, 0)
    ];

    return catmullRomToCubics(waypoints);
  }

  /**
   * Create a subtle curved or straight outer border edge with optional rounded corners.
   */
  function createLineCubic(pA, pB) {
    return [{
      start: { x: pA.x, y: pA.y },
      cp1: { x: pA.x + (pB.x - pA.x) / 3, y: pA.y + (pB.y - pA.y) / 3 },
      cp2: { x: pA.x + (pB.x - pA.x) * 2 / 3, y: pA.y + (pB.y - pA.y) * 2 / 3 },
      end: { x: pB.x, y: pB.y }
    }];
  }

  /**
   * Compute optimal (cols, rows) close to targetCount preserving board aspect ratio.
   */
  function computeGridDimensions(boardW, boardH, targetCount) {
    const ratio = boardW / boardH;
    let bestCols = 2;
    let bestRows = 2;
    let bestScore = Infinity;

    const maxSide = Math.max(4, Math.ceil(Math.sqrt(targetCount * Math.max(ratio, 1 / ratio))) + 3);
    for (let rows = 2; rows <= maxSide; rows++) {
      for (let cols = 2; cols <= maxSide; cols++) {
        const count = cols * rows;
        const countDiff = Math.abs(count - targetCount) / targetCount;
        const cellRatio = (boardW / cols) / (boardH / rows);
        const squarePenalty = Math.abs(Math.log(cellRatio));
        const score = countDiff * 1.6 + squarePenalty * 0.8;
        if (score < bestScore) {
          bestScore = score;
          bestCols = cols;
          bestRows = rows;
        }
      }
    }
    return { cols: bestCols, rows: bestRows };
  }

  function appendCubicsToPath(path, cubics, moveToStart) {
    if (!cubics.length) return;
    if (moveToStart) {
      path.moveTo(cubics[0].start.x, cubics[0].start.y);
    }
    for (let i = 0; i < cubics.length; i++) {
      const c = cubics[i];
      path.bezierCurveTo(c.cp1.x, c.cp1.y, c.cp2.x, c.cp2.y, c.end.x, c.end.y);
    }
  }

  function buildEdgePath2D(cubics) {
    const path = new Path2D();
    appendCubicsToPath(path, cubics, true);
    return path;
  }

  /**
   * Estimate tight bounding box of a closed piece by sampling its cubic Bezier curves.
   */
  function computePieceBBox(sides) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    const samplePoint = (x, y) => {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    };

    for (let s = 0; s < sides.length; s++) {
      const cubics = sides[s].cubics;
      for (let i = 0; i < cubics.length; i++) {
        const c = cubics[i];
        const steps = 10;
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const mt = 1 - t;
          const x =
            mt * mt * mt * c.start.x +
            3 * mt * mt * t * c.cp1.x +
            3 * mt * t * t * c.cp2.x +
            t * t * t * c.end.x;
          const y =
            mt * mt * mt * c.start.y +
            3 * mt * mt * t * c.cp1.y +
            3 * mt * t * t * c.cp2.y +
            t * t * t * c.end.y;
          samplePoint(x, y);
        }
      }
    }

    return {
      x: minX,
      y: minY,
      w: maxX - minX,
      h: maxY - minY
    };
  }

  /**
   * Generate randomized puzzle pieces for a board of (boardW, boardH).
   * Returns { cols, rows, cellW, cellH, boardW, boardH, pieces }.
   */
  PuzzleGeometry.generatePuzzle = function (boardW, boardH, targetPieceCount) {
    const { cols, rows } = computeGridDimensions(boardW, boardH, targetPieceCount);
    const cellW = boardW / cols;
    const cellH = boardH / rows;
    const avgCellSize = Math.min(cellW, cellH);

    // 1. Randomized grid vertices (interior vertices jittered in X & Y,
    //    outer edge vertices jittered slightly along their border axis).
    const vertices = [];
    for (let r = 0; r <= rows; r++) {
      const rowVerts = [];
      for (let c = 0; c <= cols; c++) {
        let x = c * cellW;
        let y = r * cellH;

        if (c > 0 && c < cols) {
          x += randRange(-0.17, 0.17) * cellW;
        }
        if (r > 0 && r < rows) {
          y += randRange(-0.17, 0.17) * cellH;
        }

        rowVerts.push({ x, y });
      }
      vertices.push(rowVerts);
    }

    // 2. Generate shared horizontal & vertical edge curves.
    //    hEdges[r][c] goes left-to-right from vertices[r][c] -> vertices[r][c+1]
    //    vEdges[r][c] goes top-to-bottom from vertices[r][c] -> vertices[r+1][c]
    const hEdges = [];
    for (let r = 0; r <= rows; r++) {
      const rowEdges = [];
      for (let c = 0; c < cols; c++) {
        const pA = vertices[r][c];
        const pB = vertices[r][c + 1];
        if (r === 0 || r === rows) {
          rowEdges.push(createLineCubic(pA, pB));
        } else {
          rowEdges.push(createOrganicEdge(pA, pB, avgCellSize));
        }
      }
      hEdges.push(rowEdges);
    }

    const vEdges = [];
    for (let r = 0; r < rows; r++) {
      const rowEdges = [];
      for (let c = 0; c <= cols; c++) {
        const pA = vertices[r][c];
        const pB = vertices[r + 1][c];
        if (c === 0 || c === cols) {
          rowEdges.push(createLineCubic(pA, pB));
        } else {
          rowEdges.push(createOrganicEdge(pA, pB, avgCellSize));
        }
      }
      vEdges.push(rowEdges);
    }

    // 3. Assemble each piece with clockwise edges: top, right, bottom, left
    //    and softly round the 4 outer corners of the puzzle board.
    const cornerRadius = Math.min(18, avgCellSize * 0.22);
    const pieces = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = r * cols + c;

        const topCubics = hEdges[r][c];
        const rightCubics = vEdges[r][c + 1];
        const bottomCubics = reverseCubics(hEdges[r + 1][c]);
        const leftCubics = reverseCubics(vEdges[r][c]);

        // Round outer corners smoothly for board corner pieces
        const sides = [
          { dir: 'top', neighborId: r > 0 ? (r - 1) * cols + c : -1, cubics: topCubics },
          { dir: 'right', neighborId: c < cols - 1 ? r * cols + (c + 1) : -1, cubics: rightCubics },
          { dir: 'bottom', neighborId: r < rows - 1 ? (r + 1) * cols + c : -1, cubics: bottomCubics },
          { dir: 'left', neighborId: c > 0 ? r * cols + (c - 1) : -1, cubics: leftCubics }
        ];

        // Apply subtle rounded outer corner arc on the 4 corner pieces
        applyOuterCornerRounding(sides, r, c, rows, cols, cornerRadius);

        const path = new Path2D();
        for (let s = 0; s < sides.length; s++) {
          appendCubicsToPath(path, sides[s].cubics, s === 0);
          sides[s].edgePath = buildEdgePath2D(sides[s].cubics);
        }
        path.closePath();

        const bbox = computePieceBBox(sides);
        const centerX =
          (vertices[r][c].x + vertices[r][c + 1].x + vertices[r + 1][c].x + vertices[r + 1][c + 1].x) / 4;
        const centerY =
          (vertices[r][c].y + vertices[r][c + 1].y + vertices[r + 1][c].y + vertices[r + 1][c + 1].y) / 4;

        pieces.push({
          id,
          r,
          c,
          path,
          sides,
          bbox,
          centerX,
          centerY,
          group: null
        });
      }
    }

    return {
      cols,
      rows,
      cellW,
      cellH,
      avgCellSize,
      boardW,
      boardH,
      pieces
    };
  };

  /**
   * Strip non-serializable Path2D and circular group references for persistence.
   */
  PuzzleGeometry.serializePuzzle = function (puzzle) {
    return {
      cols: puzzle.cols,
      rows: puzzle.rows,
      cellW: puzzle.cellW,
      cellH: puzzle.cellH,
      avgCellSize: puzzle.avgCellSize,
      boardW: puzzle.boardW,
      boardH: puzzle.boardH,
      pieces: puzzle.pieces.map((p) => ({
        id: p.id,
        r: p.r,
        c: p.c,
        bbox: p.bbox,
        centerX: p.centerX,
        centerY: p.centerY,
        sides: p.sides.map((s) => ({
          dir: s.dir,
          neighborId: s.neighborId,
          cubics: s.cubics
        }))
      }))
    };
  };

  /**
   * Rebuild Path2D instances on a deserialized puzzle object.
   */
  PuzzleGeometry.rehydratePuzzle = function (data) {
    const pieces = data.pieces.map((p) => {
      const path = new Path2D();
      const sides = p.sides.map((s, idx) => {
        appendCubicsToPath(path, s.cubics, idx === 0);
        return {
          dir: s.dir,
          neighborId: s.neighborId,
          cubics: s.cubics,
          edgePath: buildEdgePath2D(s.cubics)
        };
      });
      path.closePath();

      return {
        id: p.id,
        r: p.r,
        c: p.c,
        path,
        sides,
        bbox: p.bbox,
        centerX: p.centerX,
        centerY: p.centerY,
        group: null
      };
    });

    return {
      cols: data.cols,
      rows: data.rows,
      cellW: data.cellW,
      cellH: data.cellH,
      avgCellSize: data.avgCellSize,
      boardW: data.boardW,
      boardH: data.boardH,
      pieces
    };
  };

  /**
   * Replace sharp 90-degree outer board corners with a smooth rounded arc
   * by trimming the outer straight edges near the corner and inserting a corner curve.
   */
  function applyOuterCornerRounding(sides, r, c, rows, cols, radius) {
    const k = 0.5522847498; // Bezier circle approximation constant

    // Top-Left corner (left -> top)
    if (r === 0 && c === 0) {
      const top = sides[0].cubics[0];
      const left = sides[3].cubics[0];
      const rr = Math.min(radius, (top.end.x - top.start.x) * 0.45, (left.start.y - left.end.y) * 0.45);
      const pStart = { x: 0, y: rr };
      const pEnd = { x: rr, y: 0 };
      left.end = pStart;
      left.cp2 = { x: 0, y: (left.start.y + rr) * 0.5 };
      top.start = pEnd;
      top.cp1 = { x: (rr + top.end.x) * 0.5, y: 0 };
      sides[0].cubics.unshift({
        start: pStart,
        cp1: { x: 0, y: rr * (1 - k) },
        cp2: { x: rr * (1 - k), y: 0 },
        end: pEnd
      });
    }

    // Top-Right corner (top -> right)
    if (r === 0 && c === cols - 1) {
      const top = sides[0].cubics[sides[0].cubics.length - 1];
      const right = sides[1].cubics[0];
      const bx = top.end.x;
      const rr = Math.min(radius, (top.end.x - top.start.x) * 0.45, (right.end.y - right.start.y) * 0.45);
      const pStart = { x: bx - rr, y: 0 };
      const pEnd = { x: bx, y: rr };
      top.end = pStart;
      top.cp2 = { x: (top.start.x + pStart.x) * 0.5, y: 0 };
      right.start = pEnd;
      right.cp1 = { x: bx, y: (rr + right.end.y) * 0.5 };
      sides[1].cubics.unshift({
        start: pStart,
        cp1: { x: bx - rr * (1 - k), y: 0 },
        cp2: { x: bx, y: rr * (1 - k) },
        end: pEnd
      });
    }

    // Bottom-Right corner (right -> bottom)
    if (r === rows - 1 && c === cols - 1) {
      const right = sides[1].cubics[sides[1].cubics.length - 1];
      const bottom = sides[2].cubics[0];
      const bx = right.end.x;
      const by = right.end.y;
      const rr = Math.min(radius, (right.end.y - right.start.y) * 0.45, (bottom.start.x - bottom.end.x) * 0.45);
      const pStart = { x: bx, y: by - rr };
      const pEnd = { x: bx - rr, y: by };
      right.end = pStart;
      right.cp2 = { x: bx, y: (right.start.y + pStart.y) * 0.5 };
      bottom.start = pEnd;
      bottom.cp1 = { x: (pEnd.x + bottom.end.x) * 0.5, y: by };
      sides[2].cubics.unshift({
        start: pStart,
        cp1: { x: bx, y: by - rr * (1 - k) },
        cp2: { x: bx - rr * (1 - k), y: by },
        end: pEnd
      });
    }

    // Bottom-Left corner (bottom -> left)
    if (r === rows - 1 && c === 0) {
      const bottom = sides[2].cubics[sides[2].cubics.length - 1];
      const left = sides[3].cubics[0];
      const by = bottom.end.y;
      const rr = Math.min(radius, (bottom.start.x - bottom.end.x) * 0.45, (left.start.y - left.end.y) * 0.45);
      const pStart = { x: rr, y: by };
      const pEnd = { x: 0, y: by - rr };
      bottom.end = pStart;
      bottom.cp2 = { x: (bottom.start.x + rr) * 0.5, y: by };
      left.start = pEnd;
      left.cp1 = { x: 0, y: (pEnd.y + left.end.y) * 0.5 };
      sides[3].cubics.unshift({
        start: pStart,
        cp1: { x: rr * (1 - k), y: by },
        cp2: { x: 0, y: by - rr * (1 - k) },
        end: pEnd
      });
    }
  }

  global.PuzzleGeometry = PuzzleGeometry;
})(window);
