const SECURITY_HEADERS: Record<string, string> = {
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests",
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
}

/* مسارات مش بتاعة الموقع: ملفات إعدادات ومجلدات تطوير.
   لازم ترجع 404 حقيقي بدل ما ترجع صفحة الموقع بـ200، عشان أي فحص
   أمان ما يفتكرش إن الملفات دي مكشوفة. */
const BLOCKED_PREFIXES = [
  '/.git', '/.env', '/.wrangler', '/.turso', '/.cf-', '/.dev.vars', '/.vscode',
  '/node_modules', '/functions', '/docs/backups', '/package.json', '/package-lock.json',
  '/wrangler.toml', '/tsconfig', '/vite.config', '/.well-known/appspecific',
]

function notFound() {
  return new Response('Not found', {
    status: 404,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' },
  })
}

export const onRequest = async (context: any) => {
  const url = new URL(context.request.url)
  const path = url.pathname
  const isApi = path.startsWith('/api/')

  if (!isApi && BLOCKED_PREFIXES.some((p) => path === p || path.startsWith(p + '/') || path.startsWith(p))) {
    const res = notFound()
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v)
    return res
  }

  const response = await context.next()
  const headers = new Headers(response.headers)
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value)
  }

  /* أي مسار شكله ملف (آخره امتداد) ورجع HTML يبقى ده fallback بتاع الـSPA
     لملف مش موجود => 404. مسارات التطبيق مفيهاش نقط، فالتنقل شغال زي ما هو. */
  if (!isApi && (context.request.method === 'GET' || context.request.method === 'HEAD')) {
    const last = path.slice(path.lastIndexOf('/') + 1)
    const fileLike = /\.[a-z0-9]{1,10}$/i.test(last)
    const contentType = headers.get('content-type') || ''
    if (fileLike && contentType.includes('text/html')) {
      const res = notFound()
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v)
      return res
    }
  }

  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}
