import { finiteNumber } from "../track_geometry/numbers.js";

function normalizePoint(point) {
  return { x: finiteNumber(point?.x), y: finiteNumber(point?.y) };
}

function normalizeSegment(segment) {
  if (!segment || typeof segment !== "object") return null;
  if (segment.p1 && segment.p2) {
    return { p1: normalizePoint(segment.p1), p2: normalizePoint(segment.p2) };
  }
  const coordinates = ["x1", "y1", "x2", "y2"].map(key => finiteNumber(segment[key], NaN));
  if (!coordinates.every(Number.isFinite)) return null;
  const [x1, y1, x2, y2] = coordinates;
  return { p1: { x: x1, y: y1 }, p2: { x: x2, y: y2 } };
}

function normalizeSegments(segments) {
  return Array.isArray(segments) ? segments.map(normalizeSegment).filter(Boolean) : [];
}

export function normalizeTrack(definition, index) {
  if (!definition || typeof definition !== "object") return null;
  const vertices = Array.isArray(definition.vertices) ? definition.vertices.map(normalizePoint) : [];
  const edges = Array.isArray(definition.edges) ? definition.edges.map(edge => ({
    a: Math.round(finiteNumber(edge?.a, -1)),
    b: Math.round(finiteNumber(edge?.b, -1)),
    type: String(edge?.type || "boundary").toLowerCase(),
  })).filter(({ a, b }) => a >= 0 && b >= 0 && a < vertices.length && b < vertices.length && a !== b) : [];
  const boundarySegments = [];
  const checkpointSegments = [];
  let startFinishSegment = null;
  for (const { a, b, type } of edges) {
    if (!vertices[a] || !vertices[b]) continue;
    const segment = { a, b, p1: { ...vertices[a] }, p2: { ...vertices[b] } };
    if (type.includes("start")) startFinishSegment = segment;
    else if (type.includes("check")) checkpointSegments.push(segment);
    else boundarySegments.push(segment);
  }
  startFinishSegment = normalizeSegment(definition.lineStartFinish) ?? startFinishSegment;
  for (const segment of normalizeSegments(definition.lineCheckpoints)) checkpointSegments.push(segment);
  for (const segment of normalizeSegments(definition.lineBoundaries)) boundarySegments.push(segment);

  const id = String(definition.id || "track:custom_" + index);
  const mask = definition.mask;
  return {
    id,
    file: "",
    width: Math.max(500, Math.round(finiteNumber(definition.width, 10_000))),
    height: Math.max(500, Math.round(finiteNumber(definition.height, 7_000))),
    startX: finiteNumber(definition.startX, 1_000),
    startY: finiteNumber(definition.startY, 1_000),
    startDir: finiteNumber(definition.startDir),
    difficulty: String(definition.difficulty || "Custom"),
    bannerList: [],
    name: String(definition.name || "Custom Track " + (index + 1)),
    startLineDir: 0,
    offscreenColor: String(definition.offscreenColor || "#2f4a2f"),
    customTrack: true,
    customTrackId: id,
    customMask: {
      dataUrl: typeof mask?.dataUrl === "string" ? mask.dataUrl : "",
      threshold: Math.max(0, Math.min(255, Math.round(finiteNumber(mask?.threshold, 140)))),
      loading: false,
      ready: false,
      image: null,
      canvas: null,
      pixels: null,
      width: 0,
      height: 0,
    },
    customGeometry: { vertices, edges, boundarySegments, startFinishSegment, checkpointSegments },
  };
}
