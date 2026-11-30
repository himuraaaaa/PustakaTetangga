import { ImagePlus, Trash2, AlertCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { dataUrlSizeKb, fileToDataUrl, resizeImageDataUrl } from '../../utils/image';

interface BookImageFieldProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  title: string;
  required?: boolean;
  /** Jika true, tampilkan hanya preview (read-only dari katalog) */
  readOnly?: boolean;
  catalogNote?: string;
}

export function BookImageField({
  value,
  onChange,
  title,
  required = false,
  readOnly = false,
  catalogNote,
}: BookImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar (JPG, PNG, WebP, dll.).');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const raw = await fileToDataUrl(file);
      const resized = await resizeImageDataUrl(raw);
      const sizeKb = dataUrlSizeKb(resized);
      if (sizeKb > 500) {
        setError(`Gambar masih terlalu besar (${sizeKb} KB). Coba foto yang lebih kecil.`);
        setLoading(false);
        return;
      }
      onChange(resized);
    } catch (error) {
      setError(
        error instanceof Error &&
          error.message === 'Browser ini tidak mendukung konversi gambar ke WebP.'
          ? error.message
          : 'Gagal memproses gambar. Pastikan formatnya didukung browser dan coba file lain.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // reset input agar file yang sama bisa dipilih ulang
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  if (readOnly && value) {
    return (
      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-zinc-800">
          Sampul Buku
        </span>
        <div className="flex items-start gap-3">
          <img
            src={value}
            alt={`Sampul ${title}`}
            className="h-24 w-16 rounded object-cover border border-[#E6E4DD] shrink-0"
          />
          {catalogNote && (
            <p className="text-[11px] text-zinc-500 leading-snug pt-1">
              {catalogNote}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-zinc-800">
        Sampul Buku{' '}
        <span className="font-normal text-zinc-400">
          ({required ? 'wajib' : 'opsional'})
        </span>
      </span>

      {value ? (
        /* Preview + tombol ganti / hapus */
        <div className="flex items-start gap-3">
          <img
            src={value}
            alt={`Sampul ${title}`}
            className="h-28 w-20 rounded object-cover border border-[#E6E4DD] shrink-0"
          />
          <div className="space-y-2 pt-1">
            <p className="text-[11px] text-zinc-500 leading-snug">
              {value.startsWith('data:')
                ? `${dataUrlSizeKb(value)} KB · WebP · Klik ganti untuk foto baru.`
                : 'Sampul katalog · Klik ganti untuk foto baru.'}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={loading}
                className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                Ganti Foto
              </button>
              <button
                type="button"
                onClick={() => { onChange(null); setError(null); }}
                className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                Hapus
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Drop zone */
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => !loading && inputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#E6E4DD] bg-[#FAF9F5] py-6 cursor-pointer hover:border-[#1D4ED8] hover:bg-blue-50/30 transition-colors"
        >
          {loading ? (
            <span className="text-xs text-zinc-500 animate-pulse">Memproses gambar…</span>
          ) : (
            <>
              <ImagePlus className="h-6 w-6 text-zinc-400" />
              <div className="text-center space-y-0.5">
                <p className="text-xs font-medium text-zinc-700">
                  Klik atau seret foto sampul ke sini
                </p>
                <p className="text-[11px] text-zinc-400">
                  Format gambar yang didukung browser → WebP · maks. ~500 KB
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-1.5 rounded-md bg-red-50 border border-red-200 px-3 py-2">
          <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />
          <p className="text-[11px] text-red-600 leading-snug">{error}</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleInputChange}
        tabIndex={-1}
      />
    </div>
  );
}
