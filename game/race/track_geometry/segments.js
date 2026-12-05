const tolerance = 1e-6;

function cross(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function overlaps(a, b, c, d) {
  return Math.max(Math.min(a, b), Math.min(c, d))
    <= Math.min(Math.max(a, b), Math.max(c, d)) + tolerance;
}

export function segmentsIntersect(a, b, c, d) {
  if (!overlaps(a.x, b.x, c.x, d.x) || !overlaps(a.y, b.y, c.y, d.y)) return false;
  const side = value => Math.abs(value) <= tolerance ? 0 : Math.sign(value);
  return side(cross(a, b, c)) * side(cross(a, b, d)) <= 0
    && side(cross(c, d, a)) * side(cross(c, d, b)) <= 0;
}

export function pointToSegmentDistanceSquared(e, t, n) {
  const r = n.x - t.x,
    i = n.y - t.y,
    o = e.x - t.x,
    a = e.y - t.y,
    s = r * r + i * i;
  if (s <= 1e-9) {
    const l = e.x - t.x,
      c = e.y - t.y;
    return l * l + c * c
  }
  const l = Math.max(0, Math.min(1, (o * r + a * i) / s)),
    c = t.x + l * r,
    u = t.y + l * i,
    f = e.x - c,
    g = e.y - u;
  return f * f + g * g
}
