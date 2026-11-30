import { AddCopyView } from '../components/AddCopyView';
import { AdminView } from '../components/AdminView';
import { CatalogView } from '../components/CatalogView';
import { LendingWorkspace } from '../components/LendingWorkspace';
import { MyCopiesView } from '../components/MyCopiesView';
import { ReputationNotificationsView } from '../components/ReputationNotificationsView';
import { UserProfileView } from '../components/UserProfileView';
import { ManageAccountView } from '../pages/user-profile/ManageAccountView';
import { MyLoanHistoryView } from '../pages/user-profile/MyLoanHistoryView';
import { MyReputationView } from '../pages/user-profile/MyReputationView';
import { calculateProfileMetrics } from '../pages/user-profile/profileMetrics';
import {
  adminAddBook, adminAddCategory, approveLoan, cancelLoan, confirmHandover,
  joinWaitlist, leaveWaitlist, rejectLoan, removeBookCopy, requestExtension,
  rateLoan, requestLoan, registerBookCopyEntry, resolveExtension, returnLoan, updateCopyDetails,
  getActiveLoanCountForUser,
} from '../engine/lendingEngine';
import { apiRequest } from '../features/api/client';
import { AppController } from './useAppController';

export function AppContent({ app }: { app: AppController }) {
  const { state, activeTab, setActiveTab, applyAction, handleSwitchActor } = app;
  const activeUserId = state.active_user_id;
  const runAction = (
    localResult: ReturnType<typeof requestLoan>,
    request: () => Promise<unknown>,
    successMessage: string,
    onSuccess?: () => void,
  ) => {
    if (!app.backendMode) {
      applyAction(localResult);
      if (localResult.ok) onSuccess?.();
      return;
    }
    void app.runBackendAction(request, successMessage).then((success) => {
      if (success) onSuccess?.();
    });
  };

  if (activeTab === 'catalog') {
    return <CatalogView
      state={state}
      onRequestLoan={(copyId, durationDays) => {
        if (app.activeUser.role !== 'guest' && !app.activeUser.city.trim()) {
          app.setLocationPromptOpen(true);
          return;
        }
        const actionResult = requestLoan(state, activeUserId, copyId, durationDays);
        runAction(
          actionResult,
          () => apiRequest('/loans', {
            method: 'POST',
            body: { copy_id: copyId, duration_days: durationDays },
          }),
          'Permintaan pinjam berhasil diajukan.',
          () => setActiveTab('loans'),
        );
      }}
      onJoinWaitlist={(copyId) => runAction(
        joinWaitlist(state, activeUserId, copyId),
        () => apiRequest(`/copies/${copyId}/waitlist`, { method: 'POST', body: {} }),
        'Kamu berhasil masuk daftar tunggu.',
      )}
      onLeaveWaitlist={(copyId) => runAction(
        leaveWaitlist(state, activeUserId, copyId),
        () => apiRequest(`/copies/${copyId}/waitlist`, { method: 'DELETE' }),
        'Kamu keluar dari daftar tunggu.',
      )}
      onNavigateMyCopies={() => setActiveTab('my-copies')}
      onStartTutorial={app.startTutorial}
      tourOpenDemoBookSignal={app.tourOpenDemoBookSignal}
    />;
  }

  if (activeTab === 'loans') {
    return <LendingWorkspace
      key={activeUserId}
      state={state}
      onCancel={(loanId) => runAction(
        cancelLoan(state, activeUserId, loanId),
        () => apiRequest(`/loans/${loanId}/cancel`, { method: 'POST', body: {} }),
        'Pengajuan pinjam dibatalkan.',
      )}
      onConfirmHandover={(loanId) => runAction(
        confirmHandover(state, activeUserId, loanId),
        () => apiRequest(`/loans/${loanId}/handover/confirm`, { method: 'POST', body: {} }),
        'Konfirmasi serah-terima berhasil dicatat.',
      )}
      onRequestExtension={(loanId) => runAction(
        requestExtension(state, activeUserId, loanId),
        () => apiRequest(`/loans/${loanId}/extension`, { method: 'POST', body: {} }),
        'Permintaan perpanjangan berhasil dikirim.',
      )}
      onNavigateCatalog={() => setActiveTab('catalog')}
      onQuickSwitchMember={() => handleSwitchActor('u-raka')}
    />;
  }

  if (activeTab === 'my-copies') {
    return <MyCopiesView
      key={activeUserId}
      state={state}
      backendMode={app.backendMode}
      onNavigateAddCopy={() => setActiveTab('add-copy')}
      onUpdateCopy={(copyId, updates) => runAction(
        updateCopyDetails(state, activeUserId, copyId, updates),
        () => apiRequest(`/copies/${copyId}`, {
          method: 'PATCH',
          body: {
            condition: updates.condition,
            status: updates.status,
            notes: updates.notes,
          },
        }),
        'Perubahan eksemplar berhasil disimpan.',
      )}
      onRemoveCopy={(copyId) => runAction(
        removeBookCopy(state, activeUserId, copyId),
        () => apiRequest(`/copies/${copyId}`, { method: 'DELETE' }),
        'Eksemplar berhasil dihapus.',
      )}
      onApprove={(loanId) => runAction(
        approveLoan(state, activeUserId, loanId),
        () => apiRequest(`/loans/${loanId}/approve`, { method: 'POST', body: {} }),
        'Permintaan pinjam disetujui.',
      )}
      onReject={(loanId, reason) => runAction(
        rejectLoan(state, activeUserId, loanId, reason),
        () => apiRequest(`/loans/${loanId}/reject`, { method: 'POST', body: { reason } }),
        'Permintaan pinjam ditolak.',
      )}
      onConfirmHandover={(loanId) => runAction(
        confirmHandover(state, activeUserId, loanId),
        () => apiRequest(`/loans/${loanId}/handover/confirm`, { method: 'POST', body: {} }),
        'Konfirmasi serah-terima berhasil dicatat.',
      )}
      onResolveExtension={(loanId, approve) => runAction(
        resolveExtension(state, activeUserId, loanId, approve),
        () => apiRequest(`/loans/${loanId}/extension/resolve`, {
          method: 'POST',
          body: { approve },
        }),
        approve ? 'Perpanjangan disetujui.' : 'Perpanjangan ditolak.',
      )}
      onReturn={(loanId) => runAction(
        returnLoan(state, activeUserId, loanId),
        () => apiRequest(`/loans/${loanId}/return`, { method: 'POST', body: {} }),
        'Pengembalian buku berhasil dicatat.',
      )}
      onQuickSwitchMember={() => handleSwitchActor('u-raka')}
    />;
  }

  if (activeTab === 'add-copy') {
    return <AddCopyView
      key={activeUserId}
      state={state}
      onRegisterCopy={(payload) => {
        const actionResult = registerBookCopyEntry(state, activeUserId, payload);
        runAction(
          actionResult,
          () => apiRequest('/copies', {
            method: 'POST',
            body: {
              book_id: payload.bookId,
              title: payload.title,
              author: payload.author,
              category_id: payload.categoryId,
              isbn: payload.isbn,
              synopsis: payload.synopsis,
              cover_url: payload.coverUrl,
              condition: payload.condition,
              notes: payload.notes,
            },
          }),
          'Koleksi berhasil didaftarkan.',
          () => setActiveTab('my-copies'),
        );
      }}
      onBack={() => setActiveTab('my-copies')}
      onQuickSwitchMember={() => handleSwitchActor('u-raka')}
    />;
  }

  if (activeTab === 'reputation') {
    return <ReputationNotificationsView
      state={state}
      onMarkRead={app.onMarkRead}
      onMarkAllRead={app.onMarkAllRead}
      onLeaveWaitlist={(copyId) => runAction(
        leaveWaitlist(state, activeUserId, copyId),
        () => apiRequest(`/copies/${copyId}/waitlist`, { method: 'DELETE' }),
        'Kamu keluar dari daftar tunggu.',
      )}
    />;
  }

  if (activeTab === 'profile') {
    return <UserProfileView
      state={state}
      inspectedUserId={app.inspectedUserId}
      onNavigateReputation={() => setActiveTab('profile-reputation')}
      onNavigateLoanHistory={() => setActiveTab('profile-loans')}
      onNavigateAccount={() => setActiveTab('profile-account')}
    />;
  }

  if (
    activeTab === 'profile-reputation' ||
    activeTab === 'profile-loans' ||
    activeTab === 'profile-account'
  ) {
    const profileUser = state.users.find((user) => user.id === activeUserId) ?? app.activeUser;
    const metrics = calculateProfileMetrics(state, profileUser.id);
    if (activeTab === 'profile-reputation') {
      return (
        <MyReputationView
          profileUser={profileUser}
          metrics={metrics}
          events={state.reputation_events.filter((event) => event.user_id === profileUser.id)}
          activeLoanCount={getActiveLoanCountForUser(state, profileUser.id)}
          onBack={() => setActiveTab('profile')}
        />
      );
    }
    if (activeTab === 'profile-loans') {
      return (
        <MyLoanHistoryView
          state={state}
          metrics={metrics}
          onBack={() => setActiveTab('profile')}
          onNavigateCatalog={() => setActiveTab('catalog')}
          onRateLoan={(loanId, score) => runAction(
            rateLoan(state, activeUserId, loanId, score),
            () => apiRequest(`/loans/${loanId}/rating`, {
              method: 'POST',
              body: { score },
            }),
            'Penilaian berhasil disimpan.',
          )}
        />
      );
    }
    return (
      <ManageAccountView
        user={profileUser}
        backendMode={app.backendMode}
        hasPasswordProvider={app.hasPasswordProvider}
        onBack={() => setActiveTab('profile')}
        onSaveCity={app.handleUpdateCity}
        onChangePassword={app.handleChangePassword}
      />
    );
  }

  if (activeTab === 'admin') {
    return <AdminView
      state={state}
      onAddCategory={(categoryName) => runAction(
        adminAddCategory(state, activeUserId, categoryName),
        () => apiRequest('/admin/categories', {
          method: 'POST',
          body: { name: categoryName },
        }),
        'Kategori berhasil ditambahkan.',
      )}
      onAddBook={(bookPayload) => runAction(
        adminAddBook(state, activeUserId, bookPayload),
        () => apiRequest('/admin/books', { method: 'POST', body: bookPayload }),
        'Buku berhasil ditambahkan ke katalog.',
      )}
      onSwitchToAdmin={() => app.backendMode ? app.handleLogout() : handleSwitchActor('u-admin')}
    />;
  }

  return null;
}
