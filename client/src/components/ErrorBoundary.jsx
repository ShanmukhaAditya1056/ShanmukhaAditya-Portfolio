import { Component } from 'react';

/** A lazy chunk that no longer exists (new deploy) or never arrived. React.lazy keeps the rejection, so only a reload helps. */
export const isChunkError = (e) => /dynamically imported module|Importing a module script failed|Failed to fetch|preload CSS/i.test(String(e?.message));

/**
 * Keeps one broken part from blanking the site. `fallback` replaces the default recovery panel (null = drop the
 * part silently); a new `resetKey` (e.g. the route) clears the error; `onError` undoes page-level side effects.
 */
export default class ErrorBoundary extends Component {
  state = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error) {
    return { error };
  }

  static getDerivedStateFromProps(props, state) {
    return props.resetKey === state.key ? null : { error: null, key: props.resetKey };
  }

  componentDidCatch(error) {
    this.props.onError?.(error);
  }

  retry = () => (isChunkError(this.state.error) ? window.location.reload() : this.setState({ error: null }));

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <div role="alert" data-error-boundary={this.props.name} className="surface mx-auto my-10 w-[min(560px,calc(100%-32px))] p-6 text-center">
        <p className="type-h3">{this.props.title ?? 'This part did not load.'}</p>
        <p className="type-body mt-2 text-[14.5px]">The rest of the site still works.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" className="pg-btn" onClick={this.retry}>
            Try again
          </button>
          <a className="pg-btn" href="/">
            Back to the home page
          </a>
        </div>
      </div>
    );
  }
}
