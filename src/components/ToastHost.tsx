import { useApp } from '../context/AppContext';

export default function ToastHost() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[120] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => dismissToast(t.id)}
          className={`pointer-events-auto max-w-md animate-fadeUp rounded-xl px-4 py-3 text-left text-sm font-medium shadow-lg ${
            t.kind === 'err' ? 'bg-red-600 text-white' : t.kind === 'info' ? 'bg-slate-800 text-white' : 'bg-navy text-white'
          }`}
        >
          <span className={`mr-2 ${t.kind === 'err' ? '' : 'text-emerald-400'}`}>{t.kind === 'err' ? '⚠' : '✓'}</span>
          {t.text}
        </button>
      ))}
    </div>
  );
}
