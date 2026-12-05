import { Component } from 'react'

export default class RouteErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    const { t } = this.props
    return (
      <section className="page-wrap dashboard-state-card" role="alert">
        <h1>{t.common.routeUnavailable}</h1>
        <p>{t.common.reloadHint}</p>
        <button className="button button-primary" onClick={() => window.location.reload()}>
          {t.common.reload}
        </button>
      </section>
    )
  }
}
