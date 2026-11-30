import { LoaderCircle } from 'lucide-react';
import { MouseEventHandler, ReactNode } from 'react';

interface AuthActionButtonProps {
  children: ReactNode;
  loadingLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  variant?: 'primary' | 'secondary';
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

export function AuthActionButton({
  children,
  loadingLabel = 'Memproses...',
  loading = false,
  disabled = false,
  type = 'button',
  variant = 'primary',
  onClick,
}: AuthActionButtonProps) {
  const variantClass = variant === 'primary'
    ? 'bg-[#1D4ED8] text-white hover:bg-blue-800'
    : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variantClass}`}
    >
      {loading && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />}
      <span>{loading ? loadingLabel : children}</span>
    </button>
  );
}
