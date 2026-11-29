import { useMemo, useState } from 'react';
import type { RegisterCopyPayload } from '../../engine/lendingEngine';
import type { AppState, Book, CopyCondition } from '../../types/p2p';
import { AddCopyForm } from '../../components/add-copy/AddCopyForm';
import { AddCopyPreview } from '../../components/add-copy/AddCopyPreview';
import { AddCopyGuestNotice } from '../../components/add-copy/AddCopyGuestNotice';
import { ArrowLeft } from 'lucide-react';

export interface AddCopyViewProps {
  state: AppState;
  onRegisterCopy: (payload: RegisterCopyPayload) => void;
  onBack: () => void;
  onQuickSwitchMember: () => void;
}

const CONDITION_OPTIONS: {
  value: CopyCondition;
  label: string;
  desc: string;
}[] = [
  { value: 'Baru', label: 'Seperti Baru', desc: 'Mulus, hampir tanpa lipatan atau coretan.' },
  { value: 'Baik', label: 'Baik & Terawat', desc: 'Sudah dibaca namun halaman dan sampul tetap rapi.' },
  { value: 'Cukup', label: 'Cukup', desc: 'Ada bekas pemakaian wajar (lipatan/stabilo ringan).' },
];

export function AddCopyView({
  state,
  onRegisterCopy,
  onBack,
  onQuickSwitchMember,
}: AddCopyViewProps) {
  const activeUser = state.users.find((user) => user.id === state.active_user_id);
  const isGuest = !activeUser || activeUser.role === 'guest';
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [categoryId, setCategoryId] = useState(state.categories[0]?.id ?? '');
  const [isbn, setIsbn] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [matchedBookId, setMatchedBookId] = useState<string>();
  const [condition, setCondition] = useState<CopyCondition>('Baik');
  const [notes, setNotes] = useState('');

  const matchedBook: Book | undefined = useMemo(() => {
    if (matchedBookId) {
      const byId = state.books.find((book) => book.id === matchedBookId);
      if (byId && byId.title.trim().toLowerCase() === title.trim().toLowerCase()) {
        return byId;
      }
    }
    const normalizedTitle = title.trim().toLowerCase();
    const normalizedAuthor = author.trim().toLowerCase();
    if (!normalizedTitle) return undefined;
    return state.books.find((book) =>
      book.title.trim().toLowerCase() === normalizedTitle &&
      (!normalizedAuthor || book.author.trim().toLowerCase() === normalizedAuthor)
    );
  }, [matchedBookId, title, author, state.books]);

  const titleSuggestions = useMemo(() => {
    const query = title.trim().toLowerCase();
    if (query.length < 2 || matchedBook) return [];
    return state.books.filter((book) =>
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query)
    ).slice(0, 4);
  }, [title, matchedBook, state.books]);

  const selectSuggestion = (book: Book) => {
    setMatchedBookId(book.id);
    setTitle(book.title);
    setAuthor(book.author);
    setCategoryId(book.category_id);
    setIsbn(book.isbn);
    setSynopsis(book.synopsis);
    setCoverUrl(book.cover_url);
  };
  const selectedCategory = state.categories.find(
    (category) => category.id === (matchedBook?.category_id ?? categoryId)
  );
  const ownedSameBookCount = matchedBook
    ? state.book_copies.filter((copy) =>
      copy.owner_id === state.active_user_id && copy.book_id === matchedBook.id
    ).length
    : 0;
  const previewTitle = title.trim() || 'Judul Buku Baru';
  const previewAuthor = author.trim() || 'Nama Penulis';
  const previewSynopsis = synopsis.trim() || matchedBook?.synopsis ||
    'Sinopsis singkat akan muncul di sini dan di halaman katalog.';
  const previewCoverUrl = coverUrl ?? matchedBook?.cover_url ?? null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !author.trim() || !previewCoverUrl) return;
    onRegisterCopy({
      bookId: matchedBook?.id,
      title,
      author,
      categoryId: matchedBook?.category_id ?? categoryId,
      isbn,
      synopsis,
      coverUrl: previewCoverUrl,
      condition,
      notes,
    });
  };

  if (isGuest) {
    return <AddCopyGuestNotice onBack={onBack} onQuickSwitchMember={onQuickSwitchMember} />;
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-[#FAF9F5] hover:text-zinc-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke Rak Buku Saya</span>
      </button>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <AddCopyForm
          state={state}
          matchedBook={matchedBook}
          title={title}
          author={author}
          categoryId={categoryId}
          isbn={isbn}
          synopsis={synopsis}
          coverUrl={previewCoverUrl}
          condition={condition}
          notes={notes}
          titleSuggestions={titleSuggestions}
          conditionOptions={CONDITION_OPTIONS}
          onSubmit={handleSubmit}
          onBack={onBack}
          onTitleChange={(value) => { setTitle(value); setMatchedBookId(undefined); setCoverUrl(null); }}
          onAuthorChange={(value) => { setAuthor(value); setMatchedBookId(undefined); setCoverUrl(null); }}
          onCategoryChange={setCategoryId}
          onIsbnChange={setIsbn}
          onSynopsisChange={setSynopsis}
          onCoverChange={setCoverUrl}
          onConditionChange={setCondition}
          onNotesChange={setNotes}
          onSelectSuggestion={selectSuggestion}
        />
        <AddCopyPreview
          title={previewTitle}
          author={previewAuthor}
          synopsis={previewSynopsis}
          coverUrl={previewCoverUrl}
          condition={condition}
          isbn={isbn}
          category={selectedCategory}
          matchedBook={matchedBook}
          ownedSameBookCount={ownedSameBookCount}
          city={activeUser.city}
        />
      </div>
    </div>
  );
}
