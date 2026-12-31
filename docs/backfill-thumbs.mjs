/* مصغّرات للحسابات القديمة: 96×96 WebP من الصورة المخزّنة نفسها */
import sharp from 'sharp'
import { connect } from '@tursodatabase/serverless'
const c = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const rows = await c.all('SELECT user_id, bytes, byte_size, thumb_size FROM user_photos')
const out = []
for (const r of rows) {
  if (r.thumb_size) { out.push([r.user_id.slice(0, 8), 'had', r.thumb_size]); continue }
  const src = r.bytes instanceof ArrayBuffer ? Buffer.from(new Uint8Array(r.bytes)) : Buffer.from(r.bytes)
  const thumb = await sharp(src).resize(96, 96, { fit: 'cover' }).webp({ quality: 80 }).toBuffer()
  await c.run('UPDATE user_photos SET thumb_mime = ?, thumb_bytes = ?, thumb_size = ? WHERE user_id = ?', 'image/webp', thumb, thumb.length, r.user_id)
  out.push([r.user_id.slice(0, 8), 'made', `${r.byte_size}->${thumb.length}`])
}
console.log(JSON.stringify(out))
