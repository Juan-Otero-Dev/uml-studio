// Save the current drawing as an SVG file or as a PNG picture. Both happen in the browser.

// "Checkout flow (v2)" becomes "checkout-flow-v2" and "Café" stays "café"; an empty title is just "diagram".
export function fileName(svgText) {
  const title = /<title>([^<]*)<\/title>/.exec(svgText)?.[1] ?? '';
  const slug = title.toLowerCase().replace(/&[a-z]+;|&#\d+;/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  return slug || 'diagram';
}

// The drawing's own size, read from its width and height attributes.
export function sizeOf(svgText) {
  const [, width, height] = /<svg[^>]*\swidth="(\d+)"[^>]*\sheight="(\d+)"/.exec(svgText) ?? [];
  return { width: Number(width), height: Number(height) };
}

function save(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // some browsers start the download after click() returns, so free the file a moment later
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function saveSvg(svgText) {
  save(new Blob([svgText], { type: 'image/svg+xml' }), `${fileName(svgText)}.svg`);
}

// Paint the SVG onto a canvas at twice its size, so the PNG stays sharp on high-density screens and in slides.
async function pngOf(svgText, scale = 2) {
  const { width, height } = sizeOf(svgText);
  const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function savePng(svgText) {
  save(await pngOf(svgText), `${fileName(svgText)}.png`);
}

// Safari only allows this straight from a click, so the picture is handed over as a promise.
export const copyPng = (svgText) => navigator.clipboard.write([new ClipboardItem({ 'image/png': pngOf(svgText) })]);
