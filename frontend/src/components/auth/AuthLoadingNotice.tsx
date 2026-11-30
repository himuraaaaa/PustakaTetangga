import { LoaderCircle } from 'lucide-react';

interface AuthLoadingNoticeProps {
  title: string;
  description: string;
}

export function AuthLoadingNotice({ title, description }: AuthLoadingNoticeProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50 px-3.5 py-3 text-blue-900"
    >
      <LoaderCircle className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#1D4ED8]" />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-blue-800">{description}</p>
      </div>
    </div>
  );
}
