import { X } from 'lucide-react';
import { InteractiveTutorial } from '../components/InteractiveTutorial';
import { LocationRequiredDialog } from '../components/LocationRequiredDialog';
import { AppController } from './useAppController';

type OverlayProps = Pick<AppController,
  'tutorialOpen' | 'tutorialStepIndex' | 'handleTutorialStepChange' |
  'handleCloseTutorial' | 'handleCompleteTutorial' | 'handleTriggerStepAction' |
  'toast' | 'setToast'
  | 'locationPromptOpen' | 'setLocationPromptOpen' | 'setActiveTab'
>;

export function AppOverlays({ app }: { app: OverlayProps }) {
  return (
    <>
      <InteractiveTutorial
        isOpen={app.tutorialOpen}
        currentStepIndex={app.tutorialStepIndex}
        onStepChange={app.handleTutorialStepChange}
        onClose={app.handleCloseTutorial}
        onComplete={app.handleCompleteTutorial}
        onTriggerStepAction={app.handleTriggerStepAction}
      />
      {app.locationPromptOpen && (
        <LocationRequiredDialog
          onClose={() => app.setLocationPromptOpen(false)}
          onOpenAccount={() => {
            app.setLocationPromptOpen(false);
            app.setActiveTab('profile-account');
          }}
        />
      )}
      {app.toast && (
        <div
          role="status"
          className={`fixed right-5 z-50 flex items-center gap-3 rounded-md border px-4 py-3 text-xs font-medium shadow-lg max-w-md transition-opacity duration-150 ${
            app.tutorialOpen ? 'top-20' : 'bottom-5'
          } ${app.toast.ok ? 'border-zinc-800 bg-zinc-900 text-white' : 'border-rose-700 bg-rose-700 text-white'}`}
        >
          <span>{app.toast.text}</span>
          <button
            type="button"
            onClick={() => app.setToast(null)}
            className="text-white/70 hover:text-white cursor-pointer"
            aria-label="Tutup pesan"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
