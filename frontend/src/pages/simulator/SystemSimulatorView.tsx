import { useState } from 'react';
import { AppState } from '../../types/p2p';
import { ConcurrencySimulator } from '../../components/simulator/ConcurrencySimulator';
import { SimulationClockControls } from '../../components/simulator/SimulationClockControls';

interface SystemSimulatorViewProps {
  state: AppState;
  onRunConcurrency: (copyId: string, candidateIds: string[]) => void;
  onAdvanceClock: (days: number) => void;
  onRunCron: () => void;
  onResetSeed: () => void;
}

export function SystemSimulatorView({
  state,
  onRunConcurrency,
  onAdvanceClock,
  onRunCron,
  onResetSeed,
}: SystemSimulatorViewProps) {
  const availableCopies = state.book_copies.filter((copy) => copy.status === 'available');
  const [targetCopyId, setTargetCopyId] = useState(
    availableCopies[0]?.id ?? state.book_copies[0]?.id ?? ''
  );
  const memberUsers = state.users.filter((user) => user.role === 'member');
  const selectedCopy = state.book_copies.find((copy) => copy.id === targetCopyId);
  const eligibleCandidates = memberUsers.filter(
    (user) => user.id !== selectedCopy?.owner_id
  );
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>(() =>
    eligibleCandidates.slice(0, 3).map((user) => user.id)
  );

  const toggleCandidate = (userId: string) => {
    setSelectedCandidates((previousSelection) =>
      previousSelection.includes(userId)
        ? previousSelection.filter((candidateId) => candidateId !== userId)
        : [...previousSelection, userId]
    );
  };

  const handleCopyChange = (copyId: string) => {
    setTargetCopyId(copyId);
    const nextCopy = state.book_copies.find((copy) => copy.id === copyId);
    const nextCandidates = memberUsers
      .filter((user) => user.id !== nextCopy?.owner_id)
      .slice(0, 3)
      .map((user) => user.id);
    setSelectedCandidates(nextCandidates);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <ConcurrencySimulator
        state={state}
        targetCopyId={targetCopyId}
        eligibleCandidates={eligibleCandidates}
        selectedCandidates={selectedCandidates}
        onCopyChange={handleCopyChange}
        onToggleCandidate={toggleCandidate}
        onRunConcurrency={onRunConcurrency}
      />
      <SimulationClockControls
        state={state}
        onAdvanceClock={onAdvanceClock}
        onRunCron={onRunCron}
        onResetSeed={onResetSeed}
      />
    </div>
  );
}
