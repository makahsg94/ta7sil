/**
 * طبقة توافق بين كود المنصة (اللي مكتوب لـ D1) وقاعدة Turso.
 *
 * الفكرة: كل الكود بينده `env.DB.prepare(sql).bind(...).all()/first()/run()`
 * و`env.DB.batch([...])` — وده بالظبط واجهة D1. هنا بنعمل نفس الواجهة فوق
 * مكتبة Turso الرسمية للسيرفرليس (fetch فقط، شغالة على Cloudflare Workers)،
 * فمفيش أي استعلام في المشروع محتاج يتغير.
 *
 * التشغيل: لو فيه `TURSO_URL` (و`TURSO_TOKEN`) في البيئة، كل الاستعلامات تروح
 * لـ Turso. لو مش موجودين، المنصة تكمل على D1 زي ما هي — فالسويتش والرجوع
 * مجرد سر في إعدادات Pages، من غير أي نشر كود.
 */

import { connect, type Connection } from '@tursodatabase/serverless'

type BindValue = string | number | boolean | null | undefined | ArrayBuffer | Uint8Array

/** D1 بيقبل null/رقم/نص/ArrayBuffer — بنطبّع أي قيمة تانية قبل ما تتبعت. */
function norm(v: BindValue): any {
  if (v === undefined) return null
  if (typeof v === 'boolean') return v ? 1 : 0
  return v
}

function metaOf(r: any) {
  return {
    changes: Number(r?.rowsAffected ?? 0),
    last_row_id: Number(r?.lastInsertRowid ?? 0),
    duration: Number(r?.queryDurationMs ?? 0),
    rows_read: Number(r?.rowsRead ?? 0),
    rows_written: Number(r?.rowsWritten ?? 0),
  }
}

/** استعلام واحد بواجهة D1 (bind سلسلة، ثم first/all/run). */
export class TursoStatement {
  constructor(
    private conn: Connection,
    readonly sql: string,
    readonly args: any[] = [],
  ) {}

  bind(...values: BindValue[]) {
    return new TursoStatement(this.conn, this.sql, values.map(norm))
  }

  /** أول صف كـ object، أو قيمة عمود واحد لو اتمرر اسمه — زي D1. */
  async first<T = any>(colName?: string): Promise<T | any> {
    const row: any = await this.conn.get(this.sql, ...this.args)
    if (!row) return null
    if (colName) return (row as any)[colName] ?? null
    return row
  }

  async all<T = any>(): Promise<{ results: T[]; success: true; meta: any }> {
    const rows: any[] = (await this.conn.all(this.sql, ...this.args)) || []
    return { results: rows as T[], success: true, meta: metaOf({}) }
  }

  async run<T = any>(): Promise<{ results: T[]; success: true; meta: any }> {
    const r: any = await this.conn.run(this.sql, ...this.args)
    return { results: [], success: true, meta: metaOf(r) }
  }

  /** صفوف كمصفوفات (مش مستخدمة في الكود حاليًا، بس موجودة للتوافق). */
  async raw<T = any>(opts?: { columnNames?: boolean }): Promise<any[]> {
    const rows: any[] = (await this.conn.all(this.sql, ...this.args)) || []
    const out = rows.map((r: any) => Object.values(r))
    if (opts?.columnNames) out.unshift(Object.keys(rows[0] || {}))
    return out
  }
}

/** قاعدة البيانات بواجهة D1 فوق Turso. */
export class TursoDb {
  constructor(private conn: Connection) {}

  prepare(sql: string) {
    return new TursoStatement(this.conn, sql)
  }

  /**
   * D1.batch بيشغّل كل الاستعلامات في معاملة واحدة (يا كلهم يا ولا واحد).
   * بنفس السلوك هنا: وضع immediate، والنتيجة لكل استعلام على شكل D1.
   */
  async batch(statements: TursoStatement[]) {
    const results: any[] = await this.conn.batch(
      statements.map((s) => ({ sql: s.sql, args: s.args })),
      'immediate',
    )
    return statements.map((s, i) => {
      const r: any = results?.[i] || {}
      return { results: (r.rows as any[]) || [], success: true, meta: metaOf(r) }
    })
  }

  /** D1.exec — تنفيذ نص فيه أكتر من استعلام. */
  async exec(sql: string) {
    await this.conn.exec(sql)
    return { count: 0, duration: 0 }
  }
}

/** اختيار المحرك: Turso لو الأسرار موجودة، وإلا D1 (الافتراضي والاحتياطي). */
export function makeDb(env: any): any {
  const url = env?.TURSO_URL
  const token = env?.TURSO_TOKEN
  if (!url || !token) return env?.DB
  return new TursoDb(connect({ url, authToken: token }))
}

/** هل الطلب الحالي شغال على Turso؟ (للتشخيص في الهيدرز) */
export function dbDriver(env: any): 'turso' | 'd1' {
  return env?.TURSO_URL && env?.TURSO_TOKEN ? 'turso' : 'd1'
}
