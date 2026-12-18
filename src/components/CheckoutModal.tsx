import { useEffect, useRef, useState } from 'react';
import { DISCLAIMER_TEXT } from '../config/brand';
import { useApp } from '../context/AppContext';
import { loadPayPal } from '../lib/paypal';
import type { PayPalButtons } from '../lib/paypal';
import { paypalCharge, paypalMeUrl } from '../lib/pricing';
import Modal from './Modal';
import { IconCheck, IconDownload, IconLock, IconPrint } from './Icons';

interface Props {
  open: boolean;
  mode: 'pdf' | 'print';
  templateId: string;
  templateTitle: string;
  usd: number;
  blanks: number;
  onClose: () => void;
  /** called when the user is cleared to download / print */
  onApproved: () => void;
}

export default function CheckoutModal({ open, mode, templateId, templateTitle, usd, blanks, onClose, onApproved }: Props) {
  const { country, settings, isUnlocked, unlock, openLegal, toast } = useApp();
  const [ack, setAck] = useState(false);
  const [sdkState, setSdkState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [sdkError, setSdkError] = useState('');
  const [meOpened, setMeOpened] = useState(false);
  const btnHost = useRef<HTMLDivElement | null>(null);

  const paid = usd > 0 && !isUnlocked(templateId);
  const charge = paypalCharge(usd, country);
  const clientId = settings.paypalClientId.trim();
  const me = paypalMeUrl(settings.paypalMeLink, charge);

  useEffect(() => {
    if (open) {
      setAck(false);
      setMeOpened(false);
      setSdkState('idle');
    }
  }, [open, templateId]);

  // render PayPal Smart Buttons once the disclaimer is acknowledged
  useEffect(() => {
    if (!open || !paid || !ack || !clientId) return;
    let cancelled = false;
    let buttons: PayPalButtons | null = null;
    setSdkState('loading');
    loadPayPal(clientId, charge.currency)
      .then(async () => {
        if (cancelled || !window.paypal || !btnHost.current) return;
        btnHost.current.innerHTML = '';
        buttons = window.paypal.Buttons({
          style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'pay', height: 44 },
          createOrder: (_d, actions) =>
            actions.order.create({
              intent: 'CAPTURE',
              purchase_units: [{ description: `${templateTitle} (GlobalDocx Pro)`.slice(0, 120), custom_id: templateId, amount: { currency_code: charge.currency, value: charge.value } }],
            }),
          onApprove: async (_data, actions) => {
            const res = await actions.order.capture();
            if (res.status === 'COMPLETED') {
              unlock(templateId, res.id ?? 'paypal');
              toast('Payment received. Your document is unlocked.');
              onApproved();
            } else {
              toast('Payment was not completed. You have not been charged.', 'err');
            }
          },
          onCancel: () => toast('Payment cancelled.', 'info'),
          onError: () => toast('PayPal could not complete the payment. Please try again.', 'err'),
        });
        if (!buttons.isEligible()) throw new Error('PayPal checkout is not available for this currency or region.');
        await buttons.render(btnHost.current);
        if (!cancelled) setSdkState('ready');
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setSdkError(e instanceof Error ? e.message : 'PayPal failed to load.');
        setSdkState('error');
      });
    return () => {
      cancelled = true;
      buttons?.close().catch(() => undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, paid, ack, clientId, charge.currency, charge.value, templateId]);

  const Icon = mode === 'pdf' ? IconDownload : IconPrint;
  const verb = mode === 'pdf' ? 'Download PDF' : 'Print';
  const noMethod = paid && !clientId && !me;

  return (
    <Modal open={open} onClose={onClose} title={paid ? `Unlock & ${verb.toLowerCase()}` : verb} size="md">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-navy">{templateTitle}</p>
            <p className="text-xs text-slate-500">
              {country.flag} {country.name}
            </p>
          </div>
          {paid ? (
            <div className="text-right">
              <p className="text-lg font-extrabold text-navy">{charge.label}</p>
              {charge.convertedToUsd && <p className="text-[11px] text-slate-500">charged in USD</p>}
            </div>
          ) : (
            <span className="chip bg-emerald-100 text-emerald-800">{usd > 0 ? 'Unlocked' : 'FREE'}</span>
          )}
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] leading-relaxed text-amber-950">
          {DISCLAIMER_TEXT}{' '}
          <button type="button" onClick={() => openLegal('disclaimer')} className="font-semibold underline">
            Full disclaimer
          </button>
        </div>

        {blanks > 0 && (
          <p className="rounded-lg bg-slate-100 px-3 py-2 text-[13px] text-slate-700">
            {blanks} field{blanks === 1 ? ' is' : 's are'} still blank. They will appear as lines (________) you can fill in by hand.
          </p>
        )}

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-800">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600" />
          <span>I understand this is a self-help template, not legal advice, and I will have it checked by a qualified local lawyer and complete any required stamp duty or notarization before signing.</span>
        </label>

        {!paid && (
          <button type="button" disabled={!ack} onClick={onApproved} className="btn-primary w-full py-3">
            <Icon /> {verb}
          </button>
        )}

        {paid && !ack && (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <IconLock width={16} height={16} /> Tick the box above to continue to payment.
          </p>
        )}

        {paid && ack && (
          <div className="space-y-3">
            {noMethod && (
              <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                Online checkout is not set up yet. The site owner needs to add a PayPal Client ID or PayPal.me link (Admin panel or src/config/paypal.ts).
              </p>
            )}
            {clientId && (
              <div>
                {sdkState === 'loading' && <p className="py-3 text-center text-sm text-slate-500">Loading secure PayPal checkout…</p>}
                {sdkState === 'error' && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{sdkError}</p>}
                <div ref={btnHost} className="min-h-[8px]" />
              </div>
            )}
            {me && (
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{clientId ? 'Or pay with a PayPal link' : 'Pay with PayPal'}</p>
                <a
                  href={me.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMeOpened(true)}
                  className="btn w-full bg-[#0070ba] py-3 text-white hover:bg-[#005ea6]"
                >
                  Pay {me.hasAmount ? charge.label : ''} with PayPal
                </a>
                {!me.hasAmount && <p className="mt-2 text-xs text-slate-500">Enter the amount {charge.label} on the PayPal page.</p>}
                {meOpened && (
                  <button
                    type="button"
                    className="btn-primary mt-3 w-full"
                    onClick={() => {
                      unlock(templateId, `paypalme-${Date.now()}`);
                      toast('Thank you! Your document is unlocked.');
                      onApproved();
                    }}
                  >
                    <IconCheck /> I have completed the payment
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        <p className="text-center text-[11px] text-slate-400">Secure payment by PayPal. One purchase unlocks unlimited downloads of this template on this device.</p>
      </div>
    </Modal>
  );
}
