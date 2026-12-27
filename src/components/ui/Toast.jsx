import { CheckCircle2, X } from 'lucide-react';

export default function ToastContainer({ toasts = [], onDismiss }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 right-4 z-50 flex flex-col gap-2 md:bottom-5">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-center gap-2.5 rounded-xl border border-black/[0.07] bg-[#FFFCF8] px-3.5 py-2.5 text-xs font-medium text-[#2E2925] shadow-lg dark:border-white/[0.08] dark:bg-[#302621] dark:text-[#F5ECE2]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#72B0AB]" />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss?.(toast.id)}
            aria-label="Dismiss notification"
            className="ml-1 text-[#73685E] hover:text-[#2E2925] dark:text-[#C2B2A5] dark:hover:text-[#F5ECE2]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
