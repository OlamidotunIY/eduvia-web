import { globalLoadingStore } from '@/shared/store/loading-state';
import { SplashScreen } from './splash-screen';

export function GlobalLoadingOverlay() {
  const active = globalLoadingStore((state) => state.active);
  const title = globalLoadingStore((state) => state.title);
  const subtitle = globalLoadingStore((state) => state.subtitle);
  const steps = globalLoadingStore((state) => state.steps);

  if (!active) return null;

  return (
    <SplashScreen
      overlay
      message={title}
      subtitle={subtitle}
      steps={steps}
    />
  );
}
