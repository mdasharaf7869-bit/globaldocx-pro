import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { PAGE_W_PX } from '../lib/pdf';

/** Shows an A4-width page scaled down to fit the available width (phones, small tablets). */
export default function ScaledPaper({ children }: { children: ReactNode }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [h, setH] = useState(1123);
  useEffect(() => {
    const w = wrapRef.current;
    const p = paperRef.current;
    if (!w || !p) return;
    const measure = () => {
      setScale(Math.min(1, (w.clientWidth - 2) / PAGE_W_PX));
      setH(p.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(w);
    ro.observe(p);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={wrapRef} className="overflow-hidden rounded-xl bg-slate-200/70">
      <div style={{ height: h * scale, width: PAGE_W_PX * scale }} className="mx-auto">
        <div ref={paperRef} style={{ width: PAGE_W_PX, transform: `scale(${scale})`, transformOrigin: 'top left', padding: '48px 0 56px' }} className="bg-white shadow-paper">
          {children}
        </div>
      </div>
    </div>
  );
}
