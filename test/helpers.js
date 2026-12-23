// Read positions back out of a finished drawing.
const numbers = (d) => d.match(/-?[\d.]+/g).map(Number);

export function boxOf(svg, name) {
  const [, d] = new RegExp(`data-name="${name}"[^>]*><path d="([^"]*)"`).exec(svg);
  const points = numbers(d);
  const [xs, ys] = [points.filter((_, i) => i % 2 === 0), points.filter((_, i) => i % 2)];
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}
export const leftOf = (svg, name) => boxOf(svg, name).left;
// each line as its corner points; only for lines without curves
export const wires = (svg) => [...svg.matchAll(/data-from="([^"]*)" data-to="([^"]*)"[^>]*><path class="wire" d="([^"]*)"/g)].map(([, from, to, d]) => {
  const n = numbers(d);
  return { from, to, points: n.flatMap((x, i) => (i % 2 ? [] : [[x, n[i + 1]]])) };
});
