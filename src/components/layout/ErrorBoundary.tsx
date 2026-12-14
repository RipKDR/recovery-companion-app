import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Phone } from 'lucide-react'
import { crisisLinesFor, emergencyLineFor, naHelplineFor, type CrisisLine } from '@/components/emergency/emergency-content'
import { deviceRegion } from '@/components/safety-plan/crisis-resources'
import { RowAnchor, RowGlyph } from '@/components/ui/section'

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
const QUIET =
  'flex min-h-12 w-full items-center justify-center rounded-full bg-foreground/[0.07] px-5 text-[0.9375rem] font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.11] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/**
 * When the app breaks, SOS breaks with it, so the first lines are here too: a phone link needs no app to work. The
 * store may be what broke, so the phone's own zone picks the country.
 */
function firstLines(): CrisisLine[] {
  const region = deviceRegion()
  const first = crisisLinesFor(region)[0]
  const na = naHelplineFor(region)
  return [first, na, emergencyLineFor(region)].filter((line): line is CrisisLine => line !== undefined && line !== null)
}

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
        <h1 className="mt-3 text-2xl font-bold tracking-[-0.02em] text-foreground">This screen stopped working</h1>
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

        <section aria-labelledby="error-lines" className="mt-10 border-t border-border/80 pt-4">
          <h2 id="error-lines" className={LABEL}>
            If you need someone now
          </h2>
          <ul className="mt-1">
            {firstLines().map((line) => (
              <li key={line.testId}>
                <RowAnchor
                  href={line.href}
                  ariaLabel={line.ariaLabel}
                  testId={line.testId}
                  leading={
                    <RowGlyph>
                      <Phone className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                    </RowGlyph>
                  }
                  title={line.name}
                  detail={line.description}
                  trailing={
                    <span className="shrink-0 font-mono text-[0.875rem] font-semibold tracking-[0.02em] text-foreground">
                      {line.number}
                    </span>
                  }
                />
              </li>
            ))}
          </ul>
        </section>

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
