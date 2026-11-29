import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react';
import { TUTORIAL_STEPS, TutorialStep } from '../../pages/tutorial/tutorialSteps';

interface TutorialCardProps {
  step: TutorialStep;
  currentStepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onClose: () => void;
  onComplete: () => void;
  onTriggerStepAction?: (stepId: string) => void;
}

export function TutorialCard({
  step,
  currentStepIndex,
  onStepChange,
  onClose,
  onComplete,
  onTriggerStepAction,
}: TutorialCardProps) {
  const isFirst = currentStepIndex === 0;
  const isLast = currentStepIndex === TUTORIAL_STEPS.length - 1;
  const progressPct = ((currentStepIndex + 1) / TUTORIAL_STEPS.length) * 100;

  return (
    <aside
      role="dialog"
      aria-label="Panduan Interaktif PustakaTetangga"
      className="fixed bottom-5 right-5 z-[45] w-[calc(100vw-2.5rem)] max-w-sm rounded-lg border border-zinc-900 bg-white shadow-2xl overflow-hidden"
    >
      <div className="h-1 w-full bg-zinc-100">
        <div
          className="h-full bg-[#1D4ED8] transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>
      <div className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
            <Compass className="h-4 w-4 shrink-0" />
            <span className="font-mono tabular-nums">
              Panduan · Langkah {currentStepIndex + 1} dari {TUTORIAL_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
            aria-label="Tutup panduan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-2">
          <h3 className="font-display text-base font-bold text-zinc-900">{step.title}</h3>
          <p className="text-xs text-zinc-600 leading-relaxed">{step.description}</p>
          <p className="rounded-md bg-[#FAF9F5] border border-[#E6E4DD] px-3 py-2 text-[11px] text-zinc-600 leading-relaxed">
            <strong className="text-zinc-900">Tips:</strong> {step.tip}
          </p>
        </div>
        {step.actionLabel && onTriggerStepAction && (
          <button
            type="button"
            onClick={() => onTriggerStepAction(step.id)}
            className="w-full rounded-md border border-[#1D4ED8] bg-blue-50/50 px-3 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 transition-colors cursor-pointer"
          >
            {step.actionLabel}
          </button>
        )}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6E4DD]">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => onStepChange(currentStepIndex - 1)}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali</span>
          </button>
          <div className="flex items-center gap-1.5">
            {TUTORIAL_STEPS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onStepChange(index)}
                aria-label={`Langkah ${index + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  index === currentStepIndex
                    ? 'w-4 bg-[#1D4ED8]'
                    : 'w-1.5 bg-zinc-300 hover:bg-zinc-400'
                }`}
              />
            ))}
          </div>
          {isLast ? (
            <button
              type="button"
              onClick={onComplete}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Selesai</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onStepChange(currentStepIndex + 1)}
              className="inline-flex items-center gap-1 rounded-md bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <span>Lanjut</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
