import { BookPlus } from 'lucide-react';
import type { AppState, Book, CopyCondition } from '../../types/p2p';
import { AddCopyIdentityFields } from './AddCopyIdentityFields';
import { AddCopyDetailsFields } from './AddCopyDetailsFields';

interface ConditionOption {
  value: CopyCondition;
  label: string;
  desc: string;
}

interface AddCopyFormProps {
  state: AppState;
  matchedBook?: Book;
  title: string;
  author: string;
  categoryId: string;
  isbn: string;
  synopsis: string;
  coverUrl: string | null;
  condition: CopyCondition;
  notes: string;
  titleSuggestions: Book[];
  conditionOptions: ConditionOption[];
  onSubmit: (event: React.FormEvent) => void;
  onBack: () => void;
  onTitleChange: (value: string) => void;
  onAuthorChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onIsbnChange: (value: string) => void;
  onSynopsisChange: (value: string) => void;
  onCoverChange: (value: string | null) => void;
  onConditionChange: (value: CopyCondition) => void;
  onNotesChange: (value: string) => void;
  onSelectSuggestion: (book: Book) => void;
}

export function AddCopyForm(props: AddCopyFormProps) {
  const { matchedBook, title, author, coverUrl, condition, onSubmit, onBack } = props;
  return (
    <form
      onSubmit={onSubmit}
      className="lg:col-span-7 rounded-lg border border-[#E6E4DD] bg-white p-6 space-y-5"
    >
      <div className="flex items-start gap-2.5 border-b border-[#F0EFE9] pb-4">
        <BookPlus className="h-5 w-5 text-[#1D4ED8] mt-0.5 shrink-0" />
        <div>
          <h2 className="font-display text-base font-bold text-zinc-900">
            Bagikan Buku dari Rakmu
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Tulis judul dan detail bukumu di bawah ini agar pembaca lain di sekitarmu bisa meminjamnya.
          </p>
        </div>
      </div>
      <AddCopyIdentityFields
        state={props.state}
        matchedBook={matchedBook}
        title={title}
        author={author}
        categoryId={props.categoryId}
        coverUrl={coverUrl}
        titleSuggestions={props.titleSuggestions}
        onTitleChange={props.onTitleChange}
        onAuthorChange={props.onAuthorChange}
        onCategoryChange={props.onCategoryChange}
        onCoverChange={props.onCoverChange}
        onSelectSuggestion={props.onSelectSuggestion}
      />
      <AddCopyDetailsFields
        matchedBook={matchedBook}
        isbn={props.isbn}
        synopsis={props.synopsis}
        condition={condition}
        notes={props.notes}
        conditionOptions={props.conditionOptions}
        onIsbnChange={props.onIsbnChange}
        onSynopsisChange={props.onSynopsisChange}
        onConditionChange={props.onConditionChange}
        onNotesChange={props.onNotesChange}
      />
      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#F0EFE9]">
        <button
          type="button"
          onClick={onBack}
          className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={!title.trim() || !author.trim() || !coverUrl}
          className="rounded-md bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Simpan ke Rak Saya
        </button>
      </div>
    </form>
  );
}
