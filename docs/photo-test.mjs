import sharp from 'sharp'
import { connect } from '@tursodatabase/serverless'
const base = 'https://ta7sil-v2.pages.dev'
const H = { 'content-type': 'application/json', origin: base }
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: 'qa_pc_th', password: 'Qa!e77bab16fded' }) })
const cookie = (login.headers.get('set-cookie') || '').split(';')[0]
const uid = (await (await fetch(base + '/api/auth/me', { headers: { cookie } })).json()).user.id
const noise = Buffer.alloc(600 * 600 * 3)
for (let i = 0; i < noise.length; i++) noise[i] = (i * 37) % 256
const src = await sharp(noise, { raw: { width: 600, height: 600, channels: 3 } }).jpeg().toBuffer()
const photo = await sharp(src).resize(320, 320, { fit: 'cover' }).jpeg({ quality: 85 }).toBuffer()
const thumb = await sharp(src).resize(96, 96, { fit: 'cover' }).webp({ quality: 80 }).toBuffer()
const up = await fetch(base + '/api/profile/photo', { method: 'POST', headers: { ...H, cookie }, body: JSON.stringify({ dataUrl: 'data:image/jpeg;base64,' + photo.toString('base64'), thumbDataUrl: 'data:image/webp;base64,' + thumb.toString('base64') }) })
const full = await fetch(base + `/api/photos/${uid}`, { headers: { cookie } })
const small = await fetch(base + `/api/photos/${uid}?size=thumb`, { headers: { cookie } })
const fb = await full.arrayBuffer(); const sb = await small.arrayBuffer()
const c = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const row = await c.get('SELECT byte_size, thumb_size, thumb_mime FROM user_photos WHERE user_id = ?', uid)
console.log(JSON.stringify({ upload: up.status, full: fb.byteLength, thumb: sb.byteLength, thumbType: small.headers.get('content-type'), db: row }))
