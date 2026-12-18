import { formatLongDate, formatMoney } from '../lib/format';

export interface InvoiceItem {
  id: string;
  desc: string;
  qty: string;
  price: string;
}

export interface InvoiceState {
  currency: string;
  symbol: string;
  currencyTouched: boolean;
  taxLabel: string;
  number: string;
  issueDate: string;
  dueDate: string;
  fromName: string;
  fromAddress: string;
  fromTax: string;
  fromEmail: string;
  fromPhone: string;
  logo: string | null;
  toName: string;
  toAddress: string;
  toTax: string;
  toEmail: string;
  items: InvoiceItem[];
  discountPct: string;
  taxPct: string;
  paid: string;
  notes: string;
  payment: string;
}

const num = (s: string) => {
  const n = Number(String(s).replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export function computeTotals(inv: InvoiceState) {
  const rows = inv.items.map((i) => ({ ...i, amount: num(i.qty) * num(i.price) }));
  const subtotal = rows.reduce((a, r) => a + r.amount, 0);
  const discount = (subtotal * num(inv.discountPct)) / 100;
  const taxable = subtotal - discount;
  const tax = (taxable * num(inv.taxPct)) / 100;
  const total = taxable + tax;
  const paid = num(inv.paid);
  return { rows, subtotal, discount, tax, total, paid, due: total - paid };
}

export default function InvoiceSheet({ inv }: { inv: InvoiceState }) {
  const t = computeTotals(inv);
  const m = (n: number) => formatMoney(n, inv.currency, inv.symbol);
  const lines = (s: string) => s.split('\n').filter((x) => x.trim());
  const Party = ({ label, name, address, tax, email, phone }: { label: string; name: string; address: string; tax: string; email: string; phone?: string }) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <p style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.12em', color: '#059669', textTransform: 'uppercase', margin: '0 0 6px' }}>{label}</p>
      <p style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0f172a' }}>{name || '—'}</p>
      {lines(address).map((l, i) => (
        <p key={i} style={{ margin: 0, color: '#475569' }}>{l}</p>
      ))}
      {tax && <p style={{ margin: '4px 0 0', color: '#475569' }}>Tax ID: {tax}</p>}
      {email && <p style={{ margin: 0, color: '#475569' }}>{email}</p>}
      {phone && <p style={{ margin: 0, color: '#475569' }}>{phone}</p>}
    </div>
  );
  const cell = (flex: string, align: 'left' | 'right' = 'left') => ({ flex, textAlign: align, padding: '0 8px' } as const);

  return (
    <div
      className="doc-sheet"
      style={{ fontFamily: "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', sans-serif", fontSize: 13, lineHeight: 1.5, color: '#0f172a' }}
    >
      <div data-block style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 24, paddingBottom: 18, borderBottom: '3px solid #0f172a', marginBottom: 22 }}>
        <div style={{ minWidth: 0 }}>
          {inv.logo && <img src={inv.logo} alt="" style={{ maxHeight: 64, maxWidth: 200, objectFit: 'contain', display: 'block', marginBottom: 8 }} />}
          <p style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{inv.fromName || 'Your Business Name'}</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <p style={{ fontSize: 34, fontWeight: 800, letterSpacing: '.06em', margin: 0, color: '#059669', lineHeight: 1 }}>INVOICE</p>
          <p style={{ margin: '8px 0 0', color: '#475569' }}># {inv.number || '—'}</p>
          <p style={{ margin: 0, color: '#475569' }}>Issued: {inv.issueDate ? formatLongDate(inv.issueDate) : '—'}</p>
          <p style={{ margin: 0, color: '#475569' }}>Due: {inv.dueDate ? formatLongDate(inv.dueDate) : '—'}</p>
        </div>
      </div>

      <div data-block style={{ display: 'flex', gap: 32, marginBottom: 24 }}>
        <Party label="From" name={inv.fromName} address={inv.fromAddress} tax={inv.fromTax} email={inv.fromEmail} phone={inv.fromPhone} />
        <Party label="Bill to" name={inv.toName} address={inv.toAddress} tax={inv.toTax} email={inv.toEmail} />
      </div>

      <div data-block data-keep-next="true" style={{ display: 'flex', background: '#0f172a', color: '#fff', fontWeight: 700, fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase', padding: '9px 0', borderRadius: '6px 6px 0 0' }}>
        <div style={cell('1 1 0')}>Description</div>
        <div style={{ ...cell('0 0 64px', 'right') }}>Qty</div>
        <div style={{ ...cell('0 0 110px', 'right') }}>Unit price</div>
        <div style={{ ...cell('0 0 120px', 'right') }}>Amount</div>
      </div>
      {t.rows.map((r) => (
        <div key={r.id} data-block style={{ display: 'flex', padding: '9px 0', borderBottom: '1px solid #e2e8f0', alignItems: 'flex-start' }}>
          <div style={{ ...cell('1 1 0'), whiteSpace: 'pre-wrap' }}>{r.desc || '—'}</div>
          <div style={cell('0 0 64px', 'right')}>{r.qty || '0'}</div>
          <div style={cell('0 0 110px', 'right')}>{m(num(r.price))}</div>
          <div style={{ ...cell('0 0 120px', 'right'), fontWeight: 600 }}>{m(r.amount)}</div>
        </div>
      ))}

      <div data-block style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <div style={{ width: 300 }}>
          <Row label="Subtotal" value={m(t.subtotal)} />
          {num(inv.discountPct) > 0 && <Row label={`Discount (${num(inv.discountPct)}%)`} value={`- ${m(t.discount)}`} />}
          {num(inv.taxPct) > 0 && <Row label={`${inv.taxLabel || 'Tax'} (${num(inv.taxPct)}%)`} value={m(t.tax)} />}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #0f172a', marginTop: 6, paddingTop: 8, fontSize: 15, fontWeight: 800 }}>
            <span>Total ({inv.currency})</span>
            <span>{m(t.total)}</span>
          </div>
          {t.paid > 0 && <Row label="Amount paid" value={`- ${m(t.paid)}`} />}
          {t.paid > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, padding: '8px 10px', background: '#ecfdf5', color: '#065f46', fontWeight: 800, borderRadius: 6 }}>
              <span>Balance due</span>
              <span>{m(t.due)}</span>
            </div>
          )}
        </div>
      </div>

      {inv.payment.trim() && (
        <div data-block style={{ marginTop: 26 }}>
          <p style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.12em', color: '#059669', textTransform: 'uppercase', margin: '0 0 4px' }}>Payment details</p>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#334155' }}>{inv.payment}</p>
        </div>
      )}
      {inv.notes.trim() && (
        <div data-block style={{ marginTop: 16 }}>
          <p style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.12em', color: '#059669', textTransform: 'uppercase', margin: '0 0 4px' }}>Notes &amp; terms</p>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#334155' }}>{inv.notes}</p>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', color: '#475569' }}>
      <span>{label}</span>
      <span style={{ color: '#0f172a' }}>{value}</span>
    </div>
  );
}
