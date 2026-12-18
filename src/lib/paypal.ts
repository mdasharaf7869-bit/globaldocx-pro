/* Minimal typings + loader for the PayPal JS SDK (Smart Buttons). */
export interface PayPalActions {
  order: {
    create(o: {
      intent: 'CAPTURE';
      purchase_units: { description?: string; custom_id?: string; amount: { currency_code: string; value: string } }[];
    }): Promise<string>;
    capture(): Promise<{ id?: string; status?: string }>;
  };
}

export interface PayPalButtonsConfig {
  style?: { layout?: 'vertical' | 'horizontal'; color?: 'gold' | 'blue' | 'silver' | 'white' | 'black'; shape?: 'rect' | 'pill'; label?: string; height?: number };
  createOrder: (data: unknown, actions: PayPalActions) => Promise<string>;
  onApprove: (data: { orderID: string }, actions: PayPalActions) => Promise<void>;
  onError?: (err: unknown) => void;
  onCancel?: () => void;
}

export interface PayPalButtons {
  render(target: HTMLElement): Promise<void>;
  close(): Promise<void>;
  isEligible(): boolean;
}

declare global {
  interface Window {
    paypal?: { Buttons: (c: PayPalButtonsConfig) => PayPalButtons };
  }
}

let loadedKey = '';
let loading: Promise<void> | null = null;

/** Load (or reload, when the currency changes) the PayPal SDK. */
export function loadPayPal(clientId: string, currency: string): Promise<void> {
  const key = `${clientId}|${currency}`;
  if (window.paypal && loadedKey === key) return Promise.resolve();
  if (loading && loadedKey === key) return loading;

  // PayPal only allows one currency per SDK load: remove the old script first.
  document.querySelectorAll('script[data-gdx-paypal]').forEach((s) => s.remove());
  try {
    delete window.paypal;
  } catch {
    window.paypal = undefined;
  }

  loadedKey = key;
  loading = new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${encodeURIComponent(currency)}&intent=capture&components=buttons`;
    s.async = true;
    s.setAttribute('data-gdx-paypal', '1');
    s.onload = () => (window.paypal ? resolve() : reject(new Error('PayPal SDK did not initialise')));
    s.onerror = () => {
      loadedKey = '';
      reject(new Error('Could not reach PayPal. Check your connection or ad-blocker.'));
    };
    document.head.appendChild(s);
  });
  return loading;
}
