const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export function isForcedDemoMode(): boolean {
  return env.VITE_DEMO_MODE === 'true';
}
