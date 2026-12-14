import { Component, type ErrorInfo, type ReactNode } from 'react'

const LABEL = 'text-[0.8125rem] font-semibold text-muted-foreground'
const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
const QUIET =
  'flex min-h-12 w-full items-center justify-center rounded-full bg-foreground/[0.07] px-5 text-[0.9375rem] font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.11] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (!this.state.hasError) return this.props.children
    if (this.props.fallback) return this.props.fallback
    return (
      <main
        className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(2rem+env(safe-area-inset-top))]"
        data-testid="error-boundary"
      >
        <p className={LABEL}>Something broke</p>
        <h1 className="mt-3 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">This screen stopped working</h1>
        <p className="mt-2 text-base text-muted-foreground">
          What you have saved is still on this phone. Try again, or restart the app.
        </p>
        <div className="mt-6 space-y-2">
          <button type="button" onClick={this.handleReset} className={PRIMARY} data-testid="button-error-retry">
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={QUIET}
            data-testid="button-error-reload"
          >
            Restart the app
          </button>
        </div>

        {this.state.error && (
          <details className="mt-auto pt-10 text-sm text-muted-foreground">
            <summary className="flex min-h-11 cursor-pointer items-center">Details, for a bug report</summary>
            <pre className="mt-2 overflow-auto whitespace-pre-wrap rounded-xl bg-foreground/[0.06] p-3 font-mono text-xs text-foreground">
              {this.state.error.toString()}
            </pre>
          </details>
        )}
      </main>
    )
  }
}
