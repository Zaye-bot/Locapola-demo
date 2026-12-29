export function overlayExitClasses(active: boolean): string {
  return active ? '' : 'motion-exit pointer-events-none';
}
