/**
 * تجهيز صورة الملف الشخصي في المتصفح.
 *
 * بيشتغل مع أي صورة من كاميرا الموبايل:
 * - بيعرف نوع الملف من محتواه (magic bytes) مش من امتداده، لأن كاميرا الآيفون بتبعت HEIC
 *   وكاميرا أندرويد ساعات بتبعت ملف باسم غلط.
 * - لو الصيغة مش مدعومة في المتصفح (HEIC/AVIF) بيحوّلها لـJPEG قبل أي حاجة.
 * - بيصغّر تدريجيًا (نص بالنص) عشان الـcanvas ما يقعش على صور 12 ميجابكسل، وبعدها بيقصّها مربعة.
 * - بيقلّل الجودة والحجم لحد ما الملف يدخل تحت حد السيرفر.
 */

export const PHOTO_MAX_BYTES = 400 * 1024
const MAX_INPUT_BYTES = 60 * 1024 * 1024
const SIZES = [320, 256, 200]
const QUALITIES = [0.85, 0.72, 0.6, 0.5]

export type PhotoKind = 'jpeg' | 'png' | 'webp' | 'gif' | 'bmp' | 'heic' | 'avif' | 'unknown'

export class PhotoError extends Error {}

const readHead = (file: File) => file.slice(0, 32).arrayBuffer().then((buf) => new Uint8Array(buf))

function ascii(bytes: Uint8Array, start: number, end: number) {
  let out = ''
  for (let i = start; i < end; i++) out += String.fromCharCode(bytes[i])
  return out
}

export async function sniffImageKind(file: File): Promise<PhotoKind> {
  const head = await readHead(file)
  if (head.length < 12) return 'unknown'
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'jpeg'
  if (head[0] === 0x89 && ascii(head, 1, 4) === 'PNG') return 'png'
  if (ascii(head, 0, 4) === 'GIF8') return 'gif'
  if (head[0] === 0x42 && head[1] === 0x4d) return 'bmp'
  if (ascii(head, 0, 4) === 'RIFF' && ascii(head, 8, 12) === 'WEBP') return 'webp'
  if (ascii(head, 4, 8) === 'ftyp') {
    const brand = ascii(head, 8, 12)
    if (brand === 'avif' || brand === 'avis') return 'avif'
    return 'heic'
  }
  return 'unknown'
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new PhotoError(message)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      },
    )
  })
}

/** HEIC/HEIF من كاميرا الآيفون: بنفكّها لبيانات بكسل بـlibheif (wasm) جوّه المتصفح */
async function decodeHeic(file: Blob): Promise<ImageData> {
  const mod: any = await import('heic-decode')
  const decodeHeicFile = mod.default || mod
  const buffer = new Uint8Array(await file.arrayBuffer())
  const { width, height, data } = await decodeHeicFile({ buffer })
  if (!width || !height || !data) throw new Error('heic decode returned nothing')
  return new ImageData(new Uint8ClampedArray(data), width, height)
}

type Decoded = { source: CanvasImageSource; width: number; height: number; release: () => void }

async function decode(blob: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' } as ImageBitmapOptions)
      return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() }
    } catch {
      /* جرّب الطريقة التانية */
    }
    try {
      const bmp = await createImageBitmap(blob)
      return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() }
    } catch {
      /* جرّب <img> */
    }
  }
  const url = URL.createObjectURL(blob)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.decoding = 'async'
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('image decode failed'))
      el.src = url
    })
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      release: () => URL.revokeObjectURL(url),
    }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

/** يصغّر الصورة نص بالنص لحد ما توصل لحجم مناسب، وبعدها يقصّها مربعة */
function toSquareCanvas(src: CanvasImageSource, width: number, height: number, target: number): HTMLCanvasElement {
  let w = width
  let h = height
  let stage = document.createElement('canvas')
  stage.width = w
  stage.height = h
  const ctx = stage.getContext('2d')
  if (!ctx) throw new PhotoError('المتصفح مش قادر يجهّز الصورة')
  ctx.drawImage(src, 0, 0, w, h)

  while (Math.max(w, h) / 2 >= target * 1.5) {
    const nw = Math.max(1, Math.round(w / 2))
    const nh = Math.max(1, Math.round(h / 2))
    const next = document.createElement('canvas')
    next.width = nw
    next.height = nh
    const nctx = next.getContext('2d')
    if (!nctx) break
    nctx.imageSmoothingEnabled = true
    nctx.imageSmoothingQuality = 'high'
    nctx.drawImage(stage, 0, 0, nw, nh)
    stage = next
    w = nw
    h = nh
  }

  const side = Math.min(w, h)
  const out = document.createElement('canvas')
  out.width = target
  out.height = target
  const octx = out.getContext('2d')
  if (!octx) throw new PhotoError('المتصفح مش قادر يجهّز الصورة')
  octx.imageSmoothingEnabled = true
  octx.imageSmoothingQuality = 'high'
  octx.drawImage(stage, (w - side) / 2, (h - side) / 2, side, side, 0, 0, target, target)
  return out
}

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new PhotoError('المتصفح مش قادر يجهّز الصورة'))),
      'image/jpeg',
      quality,
    )
  })
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new PhotoError('تعذر تجهيز الصورة'))
    reader.readAsDataURL(blob)
  })
}

export type PreparedPhoto = { dataUrl: string; bytes: number; kind: PhotoKind; width: number; height: number; thumbDataUrl?: string }

/* صورة مصغّرة 96×96 WebP للوحات والقوائم: الصورة الكاملة 320px بتتبعت
   في الملف الشخصي بس، والقوائم بتاخد المصغّرة */
const THUMB_SIZE = 96
const THUMB_QUALITY = 0.8

function encodeAs(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new PhotoError('المتصفح مش قادر يجهّز الصورة'))),
      type,
      quality,
    )
  })
}

async function makeThumb(source: CanvasImageSource, width: number, height: number): Promise<string | undefined> {
  try {
    const canvas = toSquareCanvas(source, width, height, THUMB_SIZE)
    let blob = await encodeAs(canvas, 'image/webp', THUMB_QUALITY)
    if (blob.type !== 'image/webp') blob = await encodeAs(canvas, 'image/jpeg', THUMB_QUALITY)
    return await toDataUrl(blob)
  } catch {
    return undefined
  }
}

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (!file || file.size === 0) throw new PhotoError('الملف فاضي — اختار صورة تانية')
  if (file.size > MAX_INPUT_BYTES) throw new PhotoError('الصورة أكبر من 60 ميجا. اختار صورة أصغر أو خد سكرين شوت منها.')

  let kind = await sniffImageKind(file)
  if (kind === 'unknown') {
    throw new PhotoError('الملف ده مش صورة معروفة. اختار صورة من الكاميرا أو من المعرض (JPG أو PNG أو HEIC).')
  }

  let decoded: Decoded
  if (kind === 'heic' || kind === 'avif') {
    try {
      const pixels = await withTimeout(decodeHeic(file), 30000, 'الصورة بصيغة HEIC وخدت وقت طويل في التحويل. جرّب صورة تانية.')
      const canvas = document.createElement('canvas')
      canvas.width = pixels.width
      canvas.height = pixels.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('no 2d context')
      ctx.putImageData(pixels, 0, 0)
      decoded = { source: canvas, width: pixels.width, height: pixels.height, release: () => undefined }
      kind = 'jpeg'
    } catch (err: any) {
      if (err instanceof PhotoError) throw err
      throw new PhotoError('صورة الآيفون دي (HEIC) مش قادرين نفتحها في المتصفح ده. من الآيفون: اختار الصورة من «المعرض» مش من «الملفات»، أو خد سكرين شوت وارفعها.')
    }
  } else {
    try {
      decoded = await decode(file)
    } catch {
      throw new PhotoError('الصورة دي تالفة أو ناقصة، مش قادرين نفتحها. جرّب صورة تانية أو خد سكرين شوت منها.')
    }
  }

  try {
    if (!decoded.width || !decoded.height) throw new PhotoError('الصورة دي تالفة أو ناقصة، مش قادرين نفتحها.')
    for (const size of SIZES) {
      const canvas = toSquareCanvas(decoded.source, decoded.width, decoded.height, size)
      for (const quality of QUALITIES) {
        const encoded = await encode(canvas, quality)
        if (encoded.size <= PHOTO_MAX_BYTES) {
          const thumbDataUrl = await makeThumb(decoded.source, decoded.width, decoded.height)
          return { dataUrl: await toDataUrl(encoded), bytes: encoded.size, kind, width: size, height: size, thumbDataUrl }
        }
      }
    }
  } finally {
    decoded.release()
  }
  throw new PhotoError('الصورة كبيرة جدًا حتى بعد التصغير. جرّب صورة تانية.')
}
