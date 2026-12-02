import { Component, type ReactNode } from "react";

// A failed lazy page chunk (common in Vite dev after dependencies are re-optimized,
// or after a deploy) recovers with one reload instead of leaving a blank screen.
const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|Outdated Optimize Dep|Loading chunk/i;
const RELOAD_KEY = "clario:chunk-reload-at";

type Props = { resetKey: string; children: ReactNode };
type State = { error: Error | null };

export default class RouteErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    if (import.meta.env.DEV) console.error("Route failed to render", error);
    if (!CHUNK_ERROR.test(error.message)) return;
    try {
      const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
      if (Date.now() - last < 10_000) return; // Avoid a reload loop; show the fallback instead.
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch { /* Reload once even without storage. */ }
    window.location.reload();
  }

  componentDidUpdate(previous: Props) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <main role="alert" className="flex min-h-svh items-center justify-center bg-[var(--page-background,#fffdf8)] px-6 text-[#182137]">
      <div className="max-w-md rounded-2xl border border-[var(--border,#e4e2db)] bg-[var(--surface-raised,#fffdf8)] p-8">
        <h1 className="text-2xl font-semibold tracking-tight">This page couldn&apos;t load.</h1>
        <p className="mt-3 text-sm leading-6 text-[#55595c]">{CHUNK_ERROR.test(error.message) ? "The app was updated while it was open." : "Something went wrong while opening this page."}</p>
        {import.meta.env.DEV && <pre className="mt-4 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-[#f3f1eb] p-3 text-xs">{error.message}</pre>}
        <div className="mt-6 flex gap-4">
          <button type="button" onClick={() => window.location.reload()} className="cursor-pointer rounded-lg bg-[#4566ed] px-5 py-3 text-sm font-semibold text-white">Reload</button>
          <a href="/dashboard" className="py-3 text-sm underline">Go to dashboard</a>
        </div>
      </div>
    </main>;
  }
}
