import { useEffect } from 'react';

/** Keeps the browser tab honest about which page is open, and restores it on unmount. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    // The same components run in the SSR render test, where there is no document.
    if (typeof document === 'undefined') return;
    const previous = document.title;
    document.title = `${title} · TEMBUS Console`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
