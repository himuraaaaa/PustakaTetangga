import type { Book, CopyCondition } from '../../types/p2p';
import { Check } from 'lucide-react';

interface ConditionOption {
  value: CopyCondition;
  label: string;
  desc: string;
}

interface AddCopyDetailsFieldsProps {
  matchedBook?: Book;
  isbn: string;
  synopsis: string;
  condition: CopyCondition;
  notes: string;
  conditionOptions: ConditionOption[];
  onIsbnChange: (value: string) => void;
  onSynopsisChange: (value: string) => void;
  onConditionChange: (value: CopyCondition) => void;
  onNotesChange: (value: string) => void;
}

export function AddCopyDetailsFields({
  matchedBook,
  isbn,
  synopsis,
  condition,
  notes,
  conditionOptions,
  onIsbnChange,
  onSynopsisChange,
  onConditionChange,
  onNotesChange,
}: AddCopyDetailsFieldsProps) {
  return (
    <>
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-zinc-800">Kondisi Buku Saat Ini</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {conditionOptions.map((option) => {
            const isSelected = condition === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onConditionChange(option.value)}
                className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#1D4ED8] bg-blue-50/50'
                    : 'border-[#E6E4DD] bg-white hover:border-zinc-300 hover:bg-[#FAF9F5]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-xs font-semibold ${isSelected ? 'text-[#1D4ED8]' : 'text-zinc-900'}`}>
                    {option.label}
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />}
                </div>
                <p className="mt-1 text-[11px] text-zinc-500 leading-snug">{option.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="add-copy-notes" className="block text-xs font-semibold text-zinc-800">
          Catatan & Titik Ketemuan{' '}
          <span className="font-normal text-zinc-400">(opsional)</span>
        </label>
        <textarea
          id="add-copy-notes"
          rows={2}
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          placeholder="Contoh: Bisa ketemuan di Stasiun MRT Dukuh Atas atau area kampus saat jam makan siang."
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
        />
      </div>

      {!matchedBook && (
        <div className="space-y-4 pt-3 border-t border-[#F0EFE9]">
          <div className="space-y-1.5">
            <label htmlFor="add-copy-isbn" className="block text-xs font-semibold text-zinc-800">
              ISBN <span className="font-normal text-zinc-400">(opsional)</span>
            </label>
            <input
              id="add-copy-isbn"
              type="text"
              value={isbn}
              onChange={(event) => onIsbnChange(event.target.value)}
              placeholder="Contoh: 978-602-03-8591-6"
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="add-copy-synopsis" className="block text-xs font-semibold text-zinc-800">
              Sinopsis <span className="font-normal text-zinc-400">(opsional)</span>
            </label>
            <textarea
              id="add-copy-synopsis"
              rows={3}
              value={synopsis}
              onChange={(event) => onSynopsisChange(event.target.value)}
              placeholder="Tuliskan ringkasan cerita atau pembahasan utama buku ini..."
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>
      )}
    </>
  );
}
