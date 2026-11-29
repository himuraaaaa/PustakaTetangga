import { useCallback, useEffect, useState } from 'react';
import { TutorialCard } from '../../components/tutorial/TutorialCard';
import { TutorialSpotlight } from '../../components/tutorial/TutorialSpotlight';
import { TUTORIAL_STEPS } from './tutorialSteps';

export { TUTORIAL_STEPS } from './tutorialSteps';
export type { TutorialStep } from './tutorialSteps';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface InteractiveTutorialProps {
  isOpen: boolean;
  currentStepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onClose: () => void;
  onComplete: () => void;
  onTriggerStepAction?: (stepId: string) => void;
}

const SPOTLIGHT_PADDING = 10;

export function InteractiveTutorial({
  isOpen,
  currentStepIndex,
  onStepChange,
  onClose,
  onComplete,
  onTriggerStepAction,
}: InteractiveTutorialProps) {
  const step = TUTORIAL_STEPS[currentStepIndex] ?? TUTORIAL_STEPS[0];
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);

  const measureTarget = useCallback(() => {
    if (!isOpen) {
      setTargetRect(null);
      return;
    }
    const element = document.querySelector(`[data-tour="${step.target}"]`);
    if (!(element instanceof HTMLElement)) {
      setTargetRect(null);
      return;
    }
    const rect = element.getBoundingClientRect();
    setTargetRect({
      top: Math.max(4, rect.top - SPOTLIGHT_PADDING),
      left: Math.max(4, rect.left - SPOTLIGHT_PADDING),
      width: rect.width + SPOTLIGHT_PADDING * 2,
      height: rect.height + SPOTLIGHT_PADDING * 2,
    });
  }, [isOpen, step.target]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setTargetRect(null);
      return;
    }
    let rafId = 0;
    const scheduleMeasure = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(measureTarget);
    };
    scheduleMeasure();
    const retryTimer = window.setTimeout(scheduleMeasure, 110);
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, { passive: true, capture: true });

    const element = document.querySelector(`[data-tour="${step.target}"]`);
    const resizeObserver =
      element instanceof HTMLElement && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleMeasure)
        : null;
    if (element instanceof HTMLElement && resizeObserver) resizeObserver.observe(element);
    const mutationObserver = new MutationObserver(scheduleMeasure);
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(retryTimer);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure, { capture: true });
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
    };
  }, [isOpen, step.target, measureTarget]);

  if (!isOpen) return null;
  return (
    <>
      <TutorialSpotlight targetRect={targetRect} />
      <TutorialCard
        step={step}
        currentStepIndex={currentStepIndex}
        onStepChange={onStepChange}
        onClose={onClose}
        onComplete={onComplete}
        onTriggerStepAction={onTriggerStepAction}
      />
    </>
  );
}
