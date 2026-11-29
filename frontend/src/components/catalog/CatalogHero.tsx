import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import heroReadingShelfImg from '../../assets/images/hero_reading_shelf_1795949971128.jpg';
import type { CatalogModel } from './catalogTypes';

interface Props {
  model: CatalogModel;
  bookCount: number;
  onNavigateMyCopies?: () => void;
  onStartTutorial?: () => void;
  onScrollToCatalog: () => void;
}

export function CatalogHero({ model, bookCount, onNavigateMyCopies, onStartTutorial, onScrollToCatalog }: Props) {
  const slides = [
    { eyebrow: 'Komunitas Tukar Baca Sekota', title: 'Pinjam buku asli langsung dari rak teman sekota.',
      description: 'Saling pinjam buku fisik gratis tanpa biaya sewa, cukup ketemuan langsung.' },
    { eyebrow: 'Cara Pinjamnya', title: 'Pilih buku, ketemuan, lalu kembalikan sesuai janji.',
      description: 'Ajukan ke pemilik buku terdekat, konfirmasi saat serah-terima, lalu baca sampai tuntas.' },
    { eyebrow: 'Ikut Berbagi Koleksi', title: 'Punya buku nganggur? Titipkan di rak komunitas.',
      description: 'Atur sendiri lokasi ketemuan dan jeda kapan saja kalau buku sedang ingin dibaca ulang.' },
  ];
  const labels = ['Kenalan', 'Cara Pinjam', 'Ikut Berbagi'];
  return <section aria-label="Sorotan PustakaTetangga" className="relative overflow-hidden rounded-lg border border-[#E6E4DD] bg-zinc-900">
    <img src={heroReadingShelfImg} alt="Sudut baca komunitas dengan rak buku kayu dan buku terbuka di dekat jendela"
      className="absolute inset-0 h-full w-full object-cover object-center" />
    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-zinc-950/92 via-zinc-950/72 to-zinc-950/25" />
    <div className="relative z-10 overflow-hidden">
      <div className="flex transition-transform duration-300 ease-out" style={{ transform: `translateX(-${model.introSlide * 100}%)` }}>
        {slides.map((slide, index) => <div key={slide.eyebrow} className="w-full shrink-0 px-6 py-5 sm:px-8 sm:py-6">
          <div className="max-w-xl space-y-2">
            <p className="text-[11px] font-medium tracking-wide text-amber-200/90">{slide.eyebrow}</p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">{slide.title}</h2>
            <p className="text-xs sm:text-sm text-zinc-200/95">{slide.description}</p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {index === 0 && <>
                <button type="button" onClick={onScrollToCatalog} className="inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-bold text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap"><span>Lihat Buku</span><ArrowDown className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => { model.setOnlyAvailable(true); model.setPage(1); onScrollToCatalog(); }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/40 bg-zinc-950/35 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"><span>Yang Tersedia</span><ArrowRight className="h-3.5 w-3.5" /></button>
                <span className="text-[11px] text-zinc-300 tabular-nums pl-1">{bookCount} judul · {model.availableCopiesCount} tersedia</span>
              </>}
              {index === 1 && <>
                {onStartTutorial && <button type="button" onClick={onStartTutorial} className="inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-bold text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap"><span>Panduan Layar</span><ArrowRight className="h-3.5 w-3.5" /></button>}
                <button type="button" onClick={onScrollToCatalog} className="inline-flex items-center gap-1.5 rounded-md border border-white/40 bg-zinc-950/35 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"><span>Cari Buku</span><ArrowDown className="h-3.5 w-3.5" /></button>
              </>}
              {index === 2 && <>
                {onNavigateMyCopies && <button type="button" onClick={onNavigateMyCopies} className="inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-bold text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap"><span>Titipkan Buku</span><ArrowRight className="h-3.5 w-3.5" /></button>}
                <button type="button" onClick={onScrollToCatalog} className="inline-flex items-center gap-1.5 rounded-md border border-white/40 bg-zinc-950/35 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"><span>Lihat Buku</span><ArrowDown className="h-3.5 w-3.5" /></button>
              </>}
            </div>
          </div>
        </div>)}
      </div>
    </div>
    <div className="relative z-10 border-t border-white/15 bg-zinc-950/55 px-6 sm:px-8 py-2 flex items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {labels.map((label, index) => <button key={label} type="button" onClick={() => model.setIntroSlide(index)}
          className={`py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${model.introSlide === index ? 'border-white text-white font-semibold' : 'border-transparent text-zinc-300/80 hover:text-white font-medium'}`}>
          <span className="font-mono text-[11px] opacity-75 mr-1.5">0{index + 1}</span><span>{label}</span>
        </button>)}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button type="button" onClick={() => model.setIntroSlide((slide) => (slide + 2) % 3)} aria-label="Slide sebelumnya"
          className="rounded border border-white/25 bg-zinc-950/40 p-1 text-white/85 hover:bg-white/15 hover:text-white cursor-pointer"><ChevronLeft className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => model.setIntroSlide((slide) => (slide + 1) % 3)} aria-label="Slide berikutnya"
          className="rounded border border-white/25 bg-zinc-950/40 p-1 text-white/85 hover:bg-white/15 hover:text-white cursor-pointer"><ChevronRight className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  </section>;
}
