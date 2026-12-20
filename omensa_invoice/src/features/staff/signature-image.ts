// Turns a photo or scan of a signature into what the backend takes and the invoice prints: a PNG of
// at most 600 × 220 px, cropped to the ink, with the paper made transparent so the signature sits
// cleanly on the signature line (as Omensa-Invoice.html did).

const MAX_WIDTH = 600
const MAX_HEIGHT = 220

function loadImage(file: Blob) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => { URL.revokeObjectURL(url); resolve(image) }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file isn't an image this browser can read.")) }
    image.src = url
  })
}

export async function prepareSignature(file: Blob): Promise<{ png: Blob; preview: string }> {
  const image = await loadImage(file)
  // Work at a sensible size: big enough to keep the strokes, small enough to be quick.
  const work = Math.min(1, 1600 / image.width, 1600 / image.height)
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(image.width * work), height: Math.round(image.height * work) })
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) throw new Error("This browser can't process images.")
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)

  // Near-white paper becomes transparent, fading at the edges of the strokes; find the ink's bounds.
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const d = pixels.data
  let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4
      const light = (d[i] + d[i + 1] + d[i + 2]) / 3
      if (light > 200) d[i + 3] = Math.max(0, Math.round((255 - light) * 4.6))
      if (d[i + 3] > 40) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) throw new Error("No signature found in that image. Use a dark pen on white paper.")
  ctx.putImageData(pixels, 0, 0)

  const margin = 4
  const cropX = Math.max(0, minX - margin), cropY = Math.max(0, minY - margin)
  const cropW = Math.min(canvas.width, maxX + margin + 1) - cropX, cropH = Math.min(canvas.height, maxY + margin + 1) - cropY
  const scale = Math.min(1, MAX_WIDTH / cropW, MAX_HEIGHT / cropH)
  const out = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(cropW * scale)), height: Math.max(1, Math.round(cropH * scale)) })
  const outCtx = out.getContext("2d")
  if (!outCtx) throw new Error("This browser can't process images.")
  outCtx.imageSmoothingQuality = "high"
  outCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, out.width, out.height)

  const png = await new Promise<Blob>((resolve, reject) => out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The image couldn't be saved."))), "image/png"))
  return { png, preview: out.toDataURL("image/png") }
}
