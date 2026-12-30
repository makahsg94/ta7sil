import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { error: Error | null }

/** بدل الشاشة البيضا: رسالة مفهومة + زرار إعادة تحميل، وبنسجّل الخطأ في الكونسول */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('app crashed', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div className="content" style={{ padding: 24 }}>
        <div className="panel">
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>حصلت مشكلة في تحميل الصفحة</h2>
          <p className="panel-note" style={{ lineHeight: 1.9 }}>
            الصفحة دي مش قادرة تفتح دلوقتي. جرّب تعمل تحديث، ولو المشكلة فضلت ابعت الرسالة اللي تحت.
          </p>
          <p className="small" dir="ltr" style={{ fontFamily: 'var(--mono)', background: 'var(--surface-2, #f2f5f3)', padding: '10px 12px', borderRadius: 8, marginTop: 12, overflowX: 'auto' }}>
            {error.message || String(error)}
          </p>
          <button className="btn" style={{ marginTop: 14 }} onClick={() => window.location.reload()}>
            تحديث الصفحة
          </button>
        </div>
      </div>
    )
  }
}
