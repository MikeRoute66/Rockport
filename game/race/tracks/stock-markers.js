// Rectangles are [minimum x, maximum x, minimum y, maximum y] in world units.
const finishLines = [
  [4860, 4880, 1000, 1200],
  [4690, 4710, 6370, 6550],
  [4860, 4880, 1000, 1200],
  [2920, 2940, 430, 600],
  [6480, 6500, 480, 740],
  [14761.096, 14781.096, 680, 910],
  [1600, 1785, 5520, 5590],
  [6440, 6670, 4100, 4200],
];

const checkpoints = [
  [4860, 4880, 6590, 6900],
  [3400, 3665, 2450, 2575],
  [5190, 5210, 5450, 5640],
  [4320, 4340, 3560, 3720],
  [5070, 5090, 5254, 5470],
  null,
  [9520, 9540, 4290, 4440],
  [10600, 10730, 20170, 20190],
];

function isInside(rectangle, x, y) {
  if (!rectangle) return false;
  const [minX, maxX, minY, maxY] = rectangle;
  return x > minX && x < maxX && y > minY && y < maxY;
}

export function isWithinStockFinish(trackIndex, x, y) {
  return isInside(finishLines[trackIndex], x, y);
}

export function isWithinStockCheckpoint(trackIndex, x, y) {
  return isInside(checkpoints[trackIndex], x, y);
}
