// Where the drawing sits on the canvas: `x` and `y` in pixels, and `scale`. Plain sums, so they can be tested.
export const LEAST = 0.2;
export const MOST = 4;
const limit = (scale) => Math.min(MOST, Math.max(LEAST, scale));

// Centre the whole drawing in the free part of the canvas, which is what the floating panels leave uncovered.
// A small drawing grows a little, but never looks blown up.
export function fit(drawing, free) {
  const scale = limit(Math.min(free.width / drawing.width, free.height / drawing.height, 1.4));
  return { scale, x: free.x + (free.width - drawing.width * scale) / 2, y: free.y + (free.height - drawing.height * scale) / 2 };
}

// Zoom while the spot under the pointer stays where it is.
export function zoomAt(view, factor, point) {
  const scale = limit(view.scale * factor);
  const ratio = scale / view.scale;
  return { scale, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio };
}
