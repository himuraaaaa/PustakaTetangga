import { BookOpen } from 'lucide-react';
import { ReactNode } from 'react';

interface AuthPageLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthPageLayout({
  title,
  description,
  children,
  footer,
}: AuthPageLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF9F5] px-5 py-10">
      <section className="w-full max-w-md rounded-xl border border-[#E6E4DD] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-7">
          <div className="mb-5 flex items-center gap-2 text-[#1D4ED8]">
            <BookOpen className="h-5 w-5" />
            <span className="font-display text-sm font-bold text-zinc-900">
              PustakaTetangga
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-zinc-900">
            {title}
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-zinc-500">
            {description}
          </p>
        </div>
        {children}
        <div className="mt-6 border-t border-[#E6E4DD] pt-4">{footer}</div>
      </section>
    </main>
  );
}
