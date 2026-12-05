import { readTracks, writeTracks } from "../storage/tracks.js";

const state = {
  mode: "start",
  vertices: [],
  edges: [],
  selectedVertex: -1,
  startX: 1000,
  startY: 1000,
  startDir: 0,
  id: "",
  name: "Custom Track",
  maskDataUrl: "",
  maskImage: null,
  maskNaturalWidth: 0,
  maskNaturalHeight: 0,
  maskScale: 1,
  maskThreshold: 140,
  viewZoom: 1,
  viewOffsetX: 0,
  viewOffsetY: 0,
  pendingLineStart: null,
  startFinishLine: null,
  checkpointLines: [],
  boundaryLines: [],
  panning: false,
  panStartScreenX: 0,
  panStartScreenY: 0,
  panStartOffsetX: 0,
  panStartOffsetY: 0,
  keyPan: {
    left: false,
    right: false,
    up: false,
    down: false,
    shift: false
  },
  keyPanLoopActive: false,
  keyPanLastTs: 0
};

const canvas = document.getElementById("editorCanvas");
const ctx = canvas.getContext("2d");
canvas.tabIndex = 0;

function el(id) {
  return document.getElementById(id);
}

function resizeCanvasToContainer(options = {}) {
  const wrap = canvas.parentElement;
  if (!wrap) return false;
  const styles = window.getComputedStyle(wrap);
  const padX = parseFloat(styles.paddingLeft || "0") + parseFloat(styles.paddingRight || "0");
  const padY = parseFloat(styles.paddingTop || "0") + parseFloat(styles.paddingBottom || "0");
  const nextWidth = Math.max(320, Math.floor(wrap.clientWidth - padX));
  const nextHeight = Math.max(320, Math.floor(wrap.clientHeight - padY));
  if (canvas.width === nextWidth && canvas.height === nextHeight) return false;
  canvas.width = nextWidth;
  canvas.height = nextHeight;
  if (options.fit) fitViewToWorld();
  else clampView();
  draw();
  return true;
}

function setStatus(msg, kind = "") {
  const s = el("status");
  s.textContent = String(msg || "");
  s.className = "status" + (kind ? " " + kind : "");
}

function refreshSavedList(selectId = "") {
  const sel = el("savedTracks");
  const prev = selectId || sel.value || "";
  const list = readTracks();
  sel.innerHTML = "";
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "(select)";
  sel.appendChild(none);
  for (const t of list) {
    const o = document.createElement("option");
    o.value = String(t.id || "");
    o.textContent = String(t.name || t.id || "unnamed");
    sel.appendChild(o);
  }
  sel.value = prev;
}

function toNum(v, d = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

function worldWidth() {
  return Math.max(1, toNum(el("trackWidth").value, 10000));
}

function worldHeight() {
  return Math.max(1, toNum(el("trackHeight").value, 7000));
}

function worldToScreen(p) {
  return {
    x: (p.x - state.viewOffsetX) * state.viewZoom,
    y: (p.y - state.viewOffsetY) * state.viewZoom
  };
}

function screenToWorld(p) {
  return {
    x: p.x / state.viewZoom + state.viewOffsetX,
    y: p.y / state.viewZoom + state.viewOffsetY
  };
}

function clampView() {
  const w = worldWidth();
  const h = worldHeight();
  const vw = canvas.width / Math.max(0.01, state.viewZoom);
  const vh = canvas.height / Math.max(0.01, state.viewZoom);
  const padX = Math.max(120, vw * 0.2);
  const padY = Math.max(120, vh * 0.2);
  let minX, maxX, minY, maxY;
  if (vw >= w) {
    const centerX = (w - vw) * 0.5;
    minX = centerX - padX;
    maxX = centerX + padX;
  } else {
    minX = -padX;
    maxX = w - vw + padX;
  }
  if (vh >= h) {
    const centerY = (h - vh) * 0.5;
    minY = centerY - padY;
    maxY = centerY + padY;
  } else {
    minY = -padY;
    maxY = h - vh + padY;
  }
  state.viewOffsetX = Math.max(minX, Math.min(maxX, state.viewOffsetX));
  state.viewOffsetY = Math.max(minY, Math.min(maxY, state.viewOffsetY));
}

function updateZoomInput() {
  el("zoomLevel").value = state.viewZoom.toFixed(2);
}

function setZoom(nextZoom, anchorScreen = null) {
  const oldZoom = state.viewZoom;
  state.viewZoom = Math.max(0.1, Math.min(20, Number(nextZoom) || 1));
  if (anchorScreen) {
    const worldX = anchorScreen.x / oldZoom + state.viewOffsetX;
    const worldY = anchorScreen.y / oldZoom + state.viewOffsetY;
    state.viewOffsetX = worldX - anchorScreen.x / state.viewZoom;
    state.viewOffsetY = worldY - anchorScreen.y / state.viewZoom;
  }
  clampView();
  updateZoomInput();
  draw();
}

function fitViewToWorld() {
  const w = worldWidth();
  const h = worldHeight();
  const zx = canvas.width / Math.max(1, w);
  const zy = canvas.height / Math.max(1, h);
  state.viewZoom = Math.max(0.1, Math.min(20, Math.min(zx, zy)));
  const visibleW = canvas.width / state.viewZoom;
  const visibleH = canvas.height / state.viewZoom;
  state.viewOffsetX = Math.max(0, (w - visibleW) * 0.5);
  state.viewOffsetY = Math.max(0, (h - visibleH) * 0.5);
  clampView();
  updateZoomInput();
}

function distSq(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function pointToSegmentDistSq(p, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const wx = p.x - a.x;
  const wy = p.y - a.y;
  const vv = vx * vx + vy * vy;
  if (vv <= 1e-9) return distSq(p, a);
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / vv));
  const cx = a.x + t * vx;
  const cy = a.y + t * vy;
  const dx = p.x - cx;
  const dy = p.y - cy;
  return dx * dx + dy * dy;
}

function nearestVertex(p, maxPx = 18) {
  let best = -1;
  const maxWorld = maxPx / Math.max(0.01, state.viewZoom);
  let bestD = maxWorld * maxWorld;
  for (let i = 0; i < state.vertices.length; i++) {
    const d = distSq(state.vertices[i], p);
    if (d <= bestD) {
      best = i;
      bestD = d;
    }
  }
  return best;
}

function normalizeEdgeType(t) {
  const s = String(t || "boundary").toLowerCase();
  if (s.includes("start")) return "start_finish";
  if (s.includes("check")) return "checkpoint";
  return "boundary";
}

function edgeExists(a, b, type) {
  const ta = Math.min(a, b);
  const tb = Math.max(a, b);
  const tt = normalizeEdgeType(type);
  return state.edges.some((e) => {
    const ea = Math.min(e.a, e.b);
    const eb = Math.max(e.a, e.b);
    return ea === ta && eb === tb && normalizeEdgeType(e.type) === tt;
  });
}

function addEdge(a, b, type) {
  if (a < 0 || b < 0 || a === b) return false;
  if (a >= state.vertices.length || b >= state.vertices.length) return false;
  const t = normalizeEdgeType(type);
  if (edgeExists(a, b, t)) return false;
  if (t === "start_finish") {
    state.edges = state.edges.filter((e) => normalizeEdgeType(e.type) !== "start_finish");
  }
  state.edges.push({ a, b, type: t });
  return true;
}

function segmentFromRaw(v) {
  if (!v || typeof v !== "object") return null;
  if (v.p1 && v.p2) {
    return {
      p1: { x: toNum(v.p1.x, 0), y: toNum(v.p1.y, 0) },
      p2: { x: toNum(v.p2.x, 0), y: toNum(v.p2.y, 0) }
    };
  }
  if (["x1", "y1", "x2", "y2"].every((k) => Number.isFinite(toNum(v[k], NaN)))) {
    return {
      p1: { x: toNum(v.x1, 0), y: toNum(v.y1, 0) },
      p2: { x: toNum(v.x2, 0), y: toNum(v.y2, 0) }
    };
  }
  return null;
}

function copySegment(s) {
  return s ? {
    p1: { x: Math.round(toNum(s.p1 && s.p1.x, 0)), y: Math.round(toNum(s.p1 && s.p1.y, 0)) },
    p2: { x: Math.round(toNum(s.p2 && s.p2.x, 0)), y: Math.round(toNum(s.p2 && s.p2.y, 0)) }
  } : null;
}

function normalizeSegments(arr) {
  return Array.isArray(arr) ? arr.map(segmentFromRaw).filter(Boolean) : [];
}

function scalePoint(p, sx, sy) {
  p.x *= sx;
  p.y *= sy;
}

function scaleSegment(seg, sx, sy) {
  scalePoint(seg.p1, sx, sy);
  scalePoint(seg.p2, sx, sy);
}

function applyMaskScaleToWorld(preserveGeometry = true) {
  if (!state.maskImage || state.maskNaturalWidth <= 0 || state.maskNaturalHeight <= 0) return;
  const oldW = worldWidth();
  const oldH = worldHeight();
  const newW = Math.max(500, Math.round(state.maskNaturalWidth * state.maskScale));
  const newH = Math.max(500, Math.round(state.maskNaturalHeight * state.maskScale));
  el("trackWidth").value = String(newW);
  el("trackHeight").value = String(newH);
  if (preserveGeometry && oldW > 0 && oldH > 0) {
    const sx = newW / oldW;
    const sy = newH / oldH;
    state.vertices.forEach((v) => scalePoint(v, sx, sy));
    state.boundaryLines.forEach((seg) => scaleSegment(seg, sx, sy));
    state.checkpointLines.forEach((seg) => scaleSegment(seg, sx, sy));
    if (state.startFinishLine) scaleSegment(state.startFinishLine, sx, sy);
    if (state.pendingLineStart) scalePoint(state.pendingLineStart, sx, sy);
    const newStartX = toNum(el("startX").value, state.startX) * sx;
    const newStartY = toNum(el("startY").value, state.startY) * sy;
    el("startX").value = String(Math.round(newStartX));
    el("startY").value = String(Math.round(newStartY));
    state.startX = newStartX;
    state.startY = newStartY;
  }
  fitViewToWorld();
}

function setMaskDataUrl(dataUrl) {
  state.maskDataUrl = typeof dataUrl === "string" ? dataUrl : "";
  state.maskImage = null;
  state.maskNaturalWidth = 0;
  state.maskNaturalHeight = 0;
  if (!state.maskDataUrl) {
    draw();
    return;
  }
  const img = new Image();
  img.onload = () => {
    state.maskImage = img;
    state.maskNaturalWidth = Math.max(1, Math.round(img.naturalWidth || img.width || 1));
    state.maskNaturalHeight = Math.max(1, Math.round(img.naturalHeight || img.height || 1));
    state.maskScale = Math.max(0.01, toNum(el("maskScale").value, state.maskScale || 1));
    el("maskScale").value = state.maskScale.toFixed(2);
    applyMaskScaleToWorld(false);
    if (!Number.isFinite(toNum(el("startX").value, NaN)) || Number(el("startX").value) <= 0) {
      el("startX").value = String(Math.round(worldWidth() * 0.5));
    }
    if (!Number.isFinite(toNum(el("startY").value, NaN)) || Number(el("startY").value) <= 0) {
      el("startY").value = String(Math.round(worldHeight() * 0.5));
    }
    draw();
    setStatus("Mask loaded. Draw start/finish and checkpoint lines directly on the image.", "ok");
  };
  img.onerror = () => {
    state.maskImage = null;
    setStatus("Could not load mask image.", "bad");
    draw();
  };
  img.src = state.maskDataUrl;
}

function currentTrackFromState() {
  const name = String(el("trackName").value || "Custom Track").trim() || "Custom Track";
  const difficulty = String(el("difficulty").value || "Custom").trim() || "Custom";
  const width = Math.max(500, Math.round(toNum(el("trackWidth").value, 10000)));
  const height = Math.max(500, Math.round(toNum(el("trackHeight").value, 7000)));
  const offscreenColor = String(el("offscreenColor").value || "#2f4a2f").trim() || "#2f4a2f";
  const startX = toNum(el("startX").value, 1000);
  const startY = toNum(el("startY").value, 1000);
  const startDir = toNum(el("startDir").value, 0);
  const threshold = Math.max(0, Math.min(255, Math.round(toNum(el("maskThreshold").value, state.maskThreshold || 140))));

  return {
    id: state.id || "track:" + name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") + ":" + Date.now(),
    name,
    width,
    height,
    startX,
    startY,
    startDir,
    difficulty,
    offscreenColor,
    mask: {
      dataUrl: state.maskDataUrl || "",
      threshold,
      scale: Math.max(0.01, toNum(el("maskScale").value, state.maskScale || 1))
    },
    lineStartFinish: copySegment(state.startFinishLine),
    lineCheckpoints: state.checkpointLines.map(copySegment).filter(Boolean),
    lineBoundaries: state.boundaryLines.map(copySegment).filter(Boolean),
    vertices: state.vertices.map((v) => ({ x: Math.round(v.x), y: Math.round(v.y) })),
    edges: state.edges.map((e) => ({ a: e.a | 0, b: e.b | 0, type: normalizeEdgeType(e.type) }))
  };
}

function loadTrackIntoState(track) {
  const t = track && typeof track === "object" ? track : {};
  state.id = String(t.id || "");
  state.name = String(t.name || "Custom Track");
  state.vertices = Array.isArray(t.vertices) ? t.vertices.map((v) => ({ x: toNum(v && v.x, 0), y: toNum(v && v.y, 0) })) : [];
  state.edges = Array.isArray(t.edges) ? t.edges
    .map((e) => ({ a: Math.round(toNum(e && e.a, -1)), b: Math.round(toNum(e && e.b, -1)), type: normalizeEdgeType(e && e.type) }))
    .filter((e) => e.a >= 0 && e.b >= 0 && e.a < state.vertices.length && e.b < state.vertices.length && e.a !== e.b) : [];

  state.startFinishLine = segmentFromRaw(t.lineStartFinish);
  state.checkpointLines = normalizeSegments(t.lineCheckpoints);
  state.boundaryLines = normalizeSegments(t.lineBoundaries);
  state.pendingLineStart = null;

  if (!state.startFinishLine) {
    const sf = state.edges.find((e) => normalizeEdgeType(e.type) === "start_finish");
    if (sf) {
      const a = state.vertices[sf.a];
      const b = state.vertices[sf.b];
      if (a && b) state.startFinishLine = { p1: { x: a.x, y: a.y }, p2: { x: b.x, y: b.y } };
    }
  }

  const width = Math.max(500, Math.round(toNum(t.width, 10000)));
  const height = Math.max(500, Math.round(toNum(t.height, 7000)));
  el("trackName").value = state.name;
  el("difficulty").value = String(t.difficulty || "Custom");
  el("trackWidth").value = String(width);
  el("trackHeight").value = String(height);
  el("offscreenColor").value = String(t.offscreenColor || "#2f4a2f");
  state.startX = toNum(t.startX, 1000);
  state.startY = toNum(t.startY, 1000);
  state.startDir = toNum(t.startDir, 0);
  el("startX").value = String(state.startX);
  el("startY").value = String(state.startY);
  el("startDir").value = String(state.startDir);

  const mask = t.mask && typeof t.mask === "object" ? t.mask : {};
  state.maskThreshold = Math.max(0, Math.min(255, Math.round(toNum(mask.threshold, 140))));
  state.maskScale = Math.max(0.01, toNum(mask.scale, 1));
  el("maskThreshold").value = String(state.maskThreshold);
  el("maskScale").value = state.maskScale.toFixed(2);
  setMaskDataUrl(String(mask.dataUrl || ""));
  if (!String(mask.dataUrl || "")) fitViewToWorld();

  state.selectedVertex = -1;
  draw();
}

function clearState() {
  state.id = "";
  state.vertices = [];
  state.edges = [];
  state.selectedVertex = -1;
  state.startX = 1000;
  state.startY = 1000;
  state.startDir = 0;
  state.pendingLineStart = null;
  state.startFinishLine = null;
  state.checkpointLines = [];
  state.boundaryLines = [];
  state.maskNaturalWidth = 0;
  state.maskNaturalHeight = 0;
  state.maskScale = 1;
  state.maskThreshold = 140;
  state.maskDataUrl = "";
  state.maskImage = null;
  state.viewZoom = 1;
  state.viewOffsetX = 0;
  state.viewOffsetY = 0;

  el("trackName").value = "Custom Track";
  el("difficulty").value = "Custom";
  el("trackWidth").value = "10000";
  el("trackHeight").value = "7000";
  el("offscreenColor").value = "#2f4a2f";
  el("startX").value = "1000";
  el("startY").value = "1000";
  el("startDir").value = "0";
  el("maskThreshold").value = "140";
  el("maskScale").value = "1.00";
  el("maskFile").value = "";
  updateZoomInput();
  fitViewToWorld();
  draw();
}

function setMode(mode) {
  state.mode = mode;
  state.selectedVertex = -1;
  state.pendingLineStart = null;
  const map = {
    vertex: "toolVertex",
    boundary: "toolBoundary",
    start: "toolStart",
    checkpoint: "toolCheckpoint",
    start_pose: "toolStartPose",
    del: "toolDelete"
  };
  ["toolVertex", "toolBoundary", "toolStart", "toolCheckpoint", "toolStartPose", "toolDelete"].forEach((id) => {
    const btn = el(id);
    btn.classList.toggle("active", map[mode] === id);
  });
}

function drawGrid() {
  clampView();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0b1116";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (state.maskImage) {
    const w = worldWidth();
    const h = worldHeight();
    const p = worldToScreen({ x: 0, y: 0 });
    const q = worldToScreen({ x: w, y: h });
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(state.maskImage, p.x, p.y, q.x - p.x, q.y - p.y);
    ctx.restore();
  }

  ctx.strokeStyle = "#18222a";
  ctx.lineWidth = 1;
  const spacing = 50;
  const startX = Math.floor(state.viewOffsetX / spacing) * spacing;
  const endX = state.viewOffsetX + canvas.width / state.viewZoom;
  for (let x = startX; x <= endX; x += spacing) {
    const sx = (x - state.viewOffsetX) * state.viewZoom + 0.5;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, canvas.height);
    ctx.stroke();
  }
  const startY = Math.floor(state.viewOffsetY / spacing) * spacing;
  const endY = state.viewOffsetY + canvas.height / state.viewZoom;
  for (let y = startY; y <= endY; y += spacing) {
    const sy = (y - state.viewOffsetY) * state.viewZoom + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(canvas.width, sy);
    ctx.stroke();
  }
}

function edgeColor(type) {
  const t = normalizeEdgeType(type);
  if (t === "start_finish") return "#f04f4f";
  if (t === "checkpoint") return "#4fa9f0";
  return "#f2b705";
}

function drawSegment(seg, color, lineWidth, dashed = false) {
  if (!seg || !seg.p1 || !seg.p2) return;
  const a = worldToScreen(seg.p1);
  const b = worldToScreen(seg.p2);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([8, 5]);
  else ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function draw() {
  drawGrid();

  for (const e of state.edges) {
    const a = state.vertices[e.a];
    const b = state.vertices[e.b];
    if (!a || !b) continue;
    drawSegment({ p1: a, p2: b }, edgeColor(e.type), normalizeEdgeType(e.type) === "boundary" ? 3 : 4, normalizeEdgeType(e.type) !== "boundary");
  }

  for (let i = 0; i < state.boundaryLines.length; i++) {
    drawSegment(state.boundaryLines[i], "#f2b705", 3, false);
  }
  for (let i = 0; i < state.checkpointLines.length; i++) {
    drawSegment(state.checkpointLines[i], "#4fa9f0", 4, true);
  }
  if (state.startFinishLine) {
    drawSegment(state.startFinishLine, "#f04f4f", 4, true);
  }

  if (state.pendingLineStart) {
    const p = worldToScreen(state.pendingLineStart);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < state.vertices.length; i++) {
    const v = state.vertices[i];
    const p = worldToScreen(v);
    const selected = i === state.selectedVertex;
    ctx.fillStyle = selected ? "#ffffff" : "#7bd9ff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, selected ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d6dee7";
    ctx.font = "12px Ubuntu, sans-serif";
    ctx.fillText(String(i), p.x + 8, p.y - 8);
  }

  const sx = toNum(el("startX").value, state.startX);
  const sy = toNum(el("startY").value, state.startY);
  const dirDeg = toNum(el("startDir").value, state.startDir);
  const dir = dirDeg * Math.PI / 180;
  const ex = sx + Math.cos(dir) * 38;
  const ey = sy + Math.sin(dir) * 38;
  const s = worldToScreen({ x: sx, y: sy });
  const e = worldToScreen({ x: ex, y: ey });
  ctx.strokeStyle = "#6bff9d";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(e.x, e.y);
  ctx.stroke();
  ctx.fillStyle = "#6bff9d";
  ctx.beginPath();
  ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillText("START", s.x + 10, s.y + 18);
}

function ensureEditableBounds(p) {
  p.x = Math.max(0, Math.min(worldWidth(), p.x));
  p.y = Math.max(0, Math.min(worldHeight(), p.y));
}

function tryDeleteNearestLine(p) {
  const candidates = [];
  if (state.startFinishLine) candidates.push({ kind: "start", idx: -1, seg: state.startFinishLine });
  state.checkpointLines.forEach((seg, idx) => candidates.push({ kind: "checkpoint", idx, seg }));
  state.boundaryLines.forEach((seg, idx) => candidates.push({ kind: "boundary", idx, seg }));

  let best = null;
  const maxWorld = 18 / Math.max(0.01, state.viewZoom);
  let bestD = maxWorld * maxWorld;
  for (const c of candidates) {
    const d = pointToSegmentDistSq(p, c.seg.p1, c.seg.p2);
    if (d <= bestD) {
      best = c;
      bestD = d;
    }
  }
  if (!best) return false;
  if (best.kind === "start") state.startFinishLine = null;
  else if (best.kind === "checkpoint") state.checkpointLines.splice(best.idx, 1);
  else if (best.kind === "boundary") state.boundaryLines.splice(best.idx, 1);
  return true;
}

canvas.addEventListener("mousedown", (ev) => {
  try {
    canvas.focus({
      preventScroll: true
    });
  } catch (_) {
    canvas.focus();
  }
  const rect = canvas.getBoundingClientRect();
  const screen = {
    x: ev.clientX - rect.left,
    y: ev.clientY - rect.top
  };
  if (ev.button === 1 || ev.button === 2) {
    state.panning = true;
    state.panStartScreenX = ev.clientX;
    state.panStartScreenY = ev.clientY;
    state.panStartOffsetX = state.viewOffsetX;
    state.panStartOffsetY = state.viewOffsetY;
    ev.preventDefault();
    return;
  }
  const p = screenToWorld(screen);
  ensureEditableBounds(p);

  if (state.mode === "vertex") {
    state.vertices.push(p);
    draw();
    return;
  }

  if (state.mode === "del") {
    if (tryDeleteNearestLine(p)) {
      draw();
      return;
    }
    const idx = nearestVertex(p);
    if (idx >= 0) {
      state.vertices.splice(idx, 1);
      state.edges = state.edges
        .filter((e) => e.a !== idx && e.b !== idx)
        .map((e) => ({ ...e, a: e.a > idx ? e.a - 1 : e.a, b: e.b > idx ? e.b - 1 : e.b }));
      draw();
    }
    return;
  }

  if (state.mode === "start_pose") {
    state.startX = p.x;
    state.startY = p.y;
    el("startX").value = String(Math.round(p.x));
    el("startY").value = String(Math.round(p.y));
    draw();
    return;
  }

  if (state.mode === "start" || state.mode === "checkpoint" || state.mode === "boundary") {
    if (!state.pendingLineStart) {
      state.pendingLineStart = { x: p.x, y: p.y };
      draw();
      setStatus("Line start set. Click second point to finish the line.");
      return;
    }
    const seg = {
      p1: { x: state.pendingLineStart.x, y: state.pendingLineStart.y },
      p2: { x: p.x, y: p.y }
    };
    state.pendingLineStart = null;

    if (state.mode === "start") {
      state.startFinishLine = seg;
      setStatus("Start/finish line set.", "ok");
    } else if (state.mode === "checkpoint") {
      state.checkpointLines.push(seg);
      setStatus("Checkpoint line added.", "ok");
    } else {
      state.boundaryLines.push(seg);
      setStatus("Boundary line added.", "ok");
    }
    draw();
    return;
  }

  const idx = nearestVertex(p);
  if (idx < 0) return;
  if (state.selectedVertex < 0) {
    state.selectedVertex = idx;
    draw();
    return;
  }
  const a = state.selectedVertex;
  const b = idx;
  state.selectedVertex = -1;
  const type = state.mode === "start" ? "start_finish" : (state.mode === "checkpoint" ? "checkpoint" : "boundary");
  if (!addEdge(a, b, type)) {
    setStatus("Could not create edge (duplicate or invalid).", "bad");
  }
  draw();
});

canvas.addEventListener("mousemove", (ev) => {
  if (!state.panning) return;
  const dx = (ev.clientX - state.panStartScreenX) / Math.max(0.01, state.viewZoom);
  const dy = (ev.clientY - state.panStartScreenY) / Math.max(0.01, state.viewZoom);
  state.viewOffsetX = state.panStartOffsetX - dx;
  state.viewOffsetY = state.panStartOffsetY - dy;
  clampView();
  draw();
});

window.addEventListener("mouseup", () => {
  state.panning = false;
});

window.addEventListener("resize", () => {
  resizeCanvasToContainer();
});

canvas.addEventListener("wheel", (ev) => {
  try {
    canvas.focus({
      preventScroll: true
    });
  } catch (_) {
    canvas.focus();
  }
  const rect = canvas.getBoundingClientRect();
  const anchor = {
    x: ev.clientX - rect.left,
    y: ev.clientY - rect.top
  };
  const factor = ev.deltaY < 0 ? 1.1 : 1 / 1.1;
  setZoom(state.viewZoom * factor, anchor);
  ev.preventDefault();
}, { passive: false });

canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());

function keyIsLeft(ev) {
  return ev.key === "ArrowLeft" || ev.key === "Left" || ev.code === "ArrowLeft" || ev.keyCode === 37;
}
function keyIsRight(ev) {
  return ev.key === "ArrowRight" || ev.key === "Right" || ev.code === "ArrowRight" || ev.keyCode === 39;
}
function keyIsUp(ev) {
  return ev.key === "ArrowUp" || ev.key === "Up" || ev.code === "ArrowUp" || ev.keyCode === 38;
}
function keyIsDown(ev) {
  return ev.key === "ArrowDown" || ev.key === "Down" || ev.code === "ArrowDown" || ev.keyCode === 40;
}

function anyPanKeyDown() {
  return state.keyPan.left || state.keyPan.right || state.keyPan.up || state.keyPan.down;
}

function panTick(ts) {
  if (!state.keyPanLoopActive) return;
  if (!state.keyPanLastTs) state.keyPanLastTs = ts;
  const dt = Math.max(0, Math.min(0.05, (ts - state.keyPanLastTs) / 1000));
  state.keyPanLastTs = ts;
  if (!anyPanKeyDown()) {
    state.keyPanLoopActive = false;
    state.keyPanLastTs = 0;
    return;
  }
  const pxPerSec = state.keyPan.shift ? 900 : 420;
  const step = (pxPerSec * dt) / Math.max(0.01, state.viewZoom);
  if (state.keyPan.left) state.viewOffsetX -= step;
  if (state.keyPan.right) state.viewOffsetX += step;
  if (state.keyPan.up) state.viewOffsetY -= step;
  if (state.keyPan.down) state.viewOffsetY += step;
  clampView();
  draw();
  requestAnimationFrame(panTick);
}

function startPanLoop() {
  if (state.keyPanLoopActive) return;
  state.keyPanLoopActive = true;
  state.keyPanLastTs = 0;
  requestAnimationFrame(panTick);
}

function onPanKeyDown(ev) {
  let used = false;
  if (keyIsLeft(ev)) {
    state.keyPan.left = true;
    used = true;
  } else if (keyIsRight(ev)) {
    state.keyPan.right = true;
    used = true;
  } else if (keyIsUp(ev)) {
    state.keyPan.up = true;
    used = true;
  } else if (keyIsDown(ev)) {
    state.keyPan.down = true;
    used = true;
  }
  if (!used) return;
  state.keyPan.shift = !!ev.shiftKey;
  startPanLoop();
  ev.preventDefault();
}

function onPanKeyUp(ev) {
  let used = false;
  if (keyIsLeft(ev)) {
    state.keyPan.left = false;
    used = true;
  } else if (keyIsRight(ev)) {
    state.keyPan.right = false;
    used = true;
  } else if (keyIsUp(ev)) {
    state.keyPan.up = false;
    used = true;
  } else if (keyIsDown(ev)) {
    state.keyPan.down = false;
    used = true;
  }
  state.keyPan.shift = !!ev.shiftKey;
  if (used) ev.preventDefault();
}

window.addEventListener("keydown", onPanKeyDown, { capture: true });
window.addEventListener("keyup", onPanKeyUp, { capture: true });
document.addEventListener("keydown", onPanKeyDown, { capture: true });
document.addEventListener("keyup", onPanKeyUp, { capture: true });
canvas.addEventListener("keydown", onPanKeyDown, { capture: true });
canvas.addEventListener("keyup", onPanKeyUp, { capture: true });
window.addEventListener("blur", () => {
  state.keyPan.left = false;
  state.keyPan.right = false;
  state.keyPan.up = false;
  state.keyPan.down = false;
  state.keyPan.shift = false;
  state.keyPanLoopActive = false;
  state.keyPanLastTs = 0;
});

["startX", "startY", "startDir", "trackWidth", "trackHeight", "offscreenColor", "trackName", "difficulty", "maskThreshold"].forEach((id) => {
  el(id).addEventListener("input", draw);
});

el("zoomLevel").addEventListener("input", () => {
  setZoom(toNum(el("zoomLevel").value, state.viewZoom));
});

el("maskFile").addEventListener("change", () => {
  const file = el("maskFile").files && el("maskFile").files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    setMaskDataUrl(String(reader.result || ""));
  };
  reader.onerror = () => setStatus("Failed to read mask file.", "bad");
  reader.readAsDataURL(file);
});

el("applyMaskScale").addEventListener("click", () => {
  const prev = state.maskScale;
  state.maskScale = Math.max(0.01, toNum(el("maskScale").value, state.maskScale || 1));
  el("maskScale").value = state.maskScale.toFixed(2);
  if (!state.maskImage) {
    setStatus("Upload a mask image first.", "bad");
    return;
  }
  if (Math.abs(state.maskScale - prev) < 1e-9) {
    setStatus("Image scale unchanged.", "ok");
    return;
  }
  applyMaskScaleToWorld(true);
  setStatus("Mask scale applied.", "ok");
});

el("fitView").addEventListener("click", () => {
  fitViewToWorld();
  draw();
});

el("zoomIn").addEventListener("click", () => setZoom(state.viewZoom * 1.2));
el("zoomOut").addEventListener("click", () => setZoom(state.viewZoom / 1.2));

el("toolVertex").addEventListener("click", () => setMode("vertex"));
el("toolBoundary").addEventListener("click", () => setMode("boundary"));
el("toolStart").addEventListener("click", () => setMode("start"));
el("toolCheckpoint").addEventListener("click", () => setMode("checkpoint"));
el("toolStartPose").addEventListener("click", () => setMode("start_pose"));
el("toolDelete").addEventListener("click", () => setMode("del"));

el("saveTrack").addEventListener("click", () => {
  const out = currentTrackFromState();
  const hasMask = !!(out.mask && out.mask.dataUrl);
  if (!hasMask && !out.vertices.length) {
    setStatus("Upload a B/W mask or add vertices before saving.", "bad");
    return;
  }
  const hasStartFinish = !!out.lineStartFinish || out.edges.some((e) => normalizeEdgeType(e.type) === "start_finish");
  if (!hasStartFinish) {
    setStatus("Draw one start/finish line before saving.", "bad");
    return;
  }
  const list = readTracks();
  const idx = list.findIndex((t) => String(t.id || "") === String(out.id));
  if (idx >= 0) list[idx] = out;
  else list.push(out);
  writeTracks(list);
  state.id = out.id;
  refreshSavedList(out.id);
  setStatus("Track saved. Open the game pause menu and re-open it to refresh track list.", "ok");
});

el("loadTrack").addEventListener("click", () => {
  const id = String(el("savedTracks").value || "");
  if (!id) {
    setStatus("Select a saved track first.", "bad");
    return;
  }
  const found = readTracks().find((t) => String(t.id || "") === id);
  if (!found) {
    setStatus("Saved track not found.", "bad");
    return;
  }
  loadTrackIntoState(found);
  setStatus("Loaded track: " + (found.name || found.id), "ok");
});

el("deleteTrack").addEventListener("click", () => {
  const id = String(el("savedTracks").value || "");
  if (!id) {
    setStatus("Select a saved track first.", "bad");
    return;
  }
  const list = readTracks();
  const next = list.filter((t) => String(t.id || "") !== id);
  if (next.length === list.length) {
    setStatus("Nothing deleted.", "bad");
    return;
  }
  writeTracks(next);
  if (state.id === id) clearState();
  refreshSavedList("");
  setStatus("Deleted saved track.", "ok");
});

el("clearTrack").addEventListener("click", () => {
  clearState();
  setStatus("Cleared editor state.", "ok");
});

el("copyJson").addEventListener("click", async () => {
  const out = currentTrackFromState();
  const txt = JSON.stringify(out, null, 2);
  try {
    await navigator.clipboard.writeText(txt);
    setStatus("Track JSON copied to clipboard.", "ok");
  } catch (_) {
    setStatus("Clipboard write failed. JSON:\n" + txt, "bad");
  }
});

resizeCanvasToContainer({ fit: true });
refreshSavedList();
clearState();
setMode("start");
setStatus("Ready. Upload a black/white mask, then draw start/finish and checkpoints.");
