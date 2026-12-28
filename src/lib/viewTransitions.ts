type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

export function runViewTransition(update: () => void): void {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const transitionDocument = document as ViewTransitionDocument;

  if (reduceMotion || !transitionDocument.startViewTransition) {
    update();
    return;
  }

  const transition = transitionDocument.startViewTransition(update);
  void transition.finished.catch(() => {
    // The DOM update still applies if a browser cancels the visual transition.
  });
}
