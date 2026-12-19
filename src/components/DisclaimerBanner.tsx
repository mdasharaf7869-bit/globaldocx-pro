import { DISCLAIMER_TEXT } from '../config/brand';
import { useApp } from '../context/AppContext';
import { IconShield } from './Icons';

export default function DisclaimerBanner() {
  const { openLegal } = useApp();
  return (
    <div className="border-y border-emerald-200 bg-emerald-50">
      <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-2.5">
        <IconShield className="mt-0.5 shrink-0 text-brand" />
        <div className="min-w-0 text-[11.5px] leading-relaxed text-slate-700 sm:text-[13px]">
          <p className="line-clamp-3 sm:line-clamp-none">
            <strong className="text-navy">{DISCLAIMER_TEXT.split(':')[0]}:</strong>
            {DISCLAIMER_TEXT.slice(DISCLAIMER_TEXT.indexOf(':') + 1)}{' '}
            <button type="button" className="hidden font-semibold text-brand underline sm:inline" onClick={() => openLegal('disclaimer')}>
              Read full disclaimer
            </button>
          </p>
          <button type="button" className="mt-0.5 inline-flex min-h-[44px] items-center font-semibold text-brand underline sm:hidden" onClick={() => openLegal('disclaimer')}>
            Read full disclaimer
          </button>
        </div>
      </div>
    </div>
  );
}
