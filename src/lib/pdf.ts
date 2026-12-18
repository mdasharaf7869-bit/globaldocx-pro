import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

/** A4 geometry. The sheet is laid out 794 CSS px wide (= 210 mm at 96 dpi). */
export const PAGE_W_PX = 794;
const PDF_W_MM = 210;
const PDF_H_MM = 297;
const MARGIN_TOP_MM = 18;
const MARGIN_BOTTOM_MM = 18;
const MM_PER_PX = PDF_W_MM / PAGE_W_PX;
/** content height available on one page, in CSS px */
export const PAGE_CONTENT_PX = Math.floor((PDF_H_MM - MARGIN_TOP_MM - MARGIN_BOTTOM_MM) / MM_PER_PX);


type Html2Canvas = typeof import('html2canvas').default;

let driftK: number | null = null;

/**
 * Some browser/html2canvas combinations paint text a little lower than the browser lays it out
 * (roughly half a font-size). We measure that once with a probe: a bold "H" whose bottom edge sits exactly on the
 * text baseline. Returns the drift as a fraction of the font size (0 when text is already exact).
 */
async function measureDriftK(html2canvas: Html2Canvas): Promise<number> {
  if (driftK !== null) return driftK;
  const size = 48;
  const probe = document.createElement('div');
  probe.style.cssText = `position:fixed;left:-20000px;top:0;width:220px;height:110px;background:#fff;color:#000;margin:0;padding:0;font:${size}px/1.65 Georgia,'Times New Roman',serif;`;
  probe.innerHTML = '<span>HHH</span><span style="display:inline-block;width:1px;height:0;vertical-align:baseline"></span>';
  document.body.appendChild(probe);
  try {
    const marker = probe.lastElementChild as HTMLElement;
    const baseline = marker.getBoundingClientRect().top - probe.getBoundingClientRect().top;
    const canvas = await html2canvas(probe, { scale: 1, backgroundColor: '#ffffff', logging: false });
    const ctx = canvas.getContext('2d');
    if (!ctx) return (driftK = 0);
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let lastRow = -1;
    for (let y = height - 1; y >= 0 && lastRow < 0; y--) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (data[i] < 110 && data[i + 3] > 200) {
          lastRow = y;
          break;
        }
      }
    }
    if (lastRow < 0) return (driftK = 0);
    const drift = lastRow + 1 - baseline;
    driftK = Math.abs(drift) < 1.5 ? 0 : Math.max(-1, Math.min(1, drift / size));
    return driftK;
  } catch {
    return (driftK = 0);
  } finally {
    probe.remove();
  }
}

/** Lift every text run by k x font-size (borders and backgrounds stay where they are). */
function compensateTextDrift(root: HTMLElement, k: number) {
  if (!k) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const n of nodes) {
    if (!n.nodeValue || !n.nodeValue.trim()) continue;
    const parent = n.parentElement;
    if (!parent) continue;
    const fs = parseFloat(getComputedStyle(parent).fontSize) || 14;
    const span = document.createElement('span');
    span.style.cssText = `position:relative;top:${(-k * fs).toFixed(2)}px;`;
    parent.insertBefore(span, n);
    span.appendChild(n);
  }
}

interface Unit {
  top: number;
  bottom: number;
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

async function waitForImages(root: HTMLElement) {
  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) =>
      img.complete && img.naturalWidth > 0
        ? Promise.resolve()
        : new Promise<void>((res) => {
            img.addEventListener('load', () => res(), { once: true });
            img.addEventListener('error', () => res(), { once: true });
          })
    )
  );
}

/** Group [data-block] elements into units that must stay on one page and compute page cut positions. */
export function computeCuts(sheet: HTMLElement, usable = PAGE_CONTENT_PX): number[] {
  const base = sheet.getBoundingClientRect().top;
  const total = Math.ceil(sheet.scrollHeight);
  const els = Array.from(sheet.querySelectorAll<HTMLElement>('[data-block]'));
  const units: Unit[] = [];
  let pendingKeep = false;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    const top = r.top - base;
    const bottom = r.bottom - base;
    const keepPrev = el.dataset.keepPrev === 'true';
    if ((pendingKeep || keepPrev) && units.length) {
      units[units.length - 1].bottom = Math.max(units[units.length - 1].bottom, bottom);
    } else {
      units.push({ top, bottom });
    }
    pendingKeep = el.dataset.keepNext === 'true';
  }

  const cuts = [0];
  let pageStart = 0;
  for (const u of units) {
    if (u.bottom - pageStart > usable) {
      if (u.top - pageStart > 4) {
        pageStart = u.top;
        cuts.push(pageStart);
      }
      while (u.bottom - pageStart > usable) {
        pageStart += usable;
        cuts.push(pageStart);
      }
    }
  }
  cuts.push(total);
  // drop an empty trailing page
  while (cuts.length > 2 && cuts[cuts.length - 1] - cuts[cuts.length - 2] < 6) cuts.splice(cuts.length - 2, 1);
  return cuts;
}

export interface PdfOptions {
  filename: string;
  title?: string;
  pageNumbers?: boolean;
}

/**
 * Render a React node (an A4-width "sheet") off-screen and export it as a multi-page PDF.
 * Page breaks never cut through a paragraph, clause or signature block.
 */
export async function renderToPdf(node: ReactNode, opts: PdfOptions): Promise<void> {
  // heavy libraries are loaded only when someone actually exports
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  const k = await measureDriftK(html2canvas);
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:fixed;left:-20000px;top:0;width:${PAGE_W_PX}px;background:#fff;z-index:-1;pointer-events:none;`;
  document.body.appendChild(host);
  const root = createRoot(host);
  const pageHosts: HTMLElement[] = [];
  try {
    flushSync(() => root.render(node));
    if (document.fonts?.ready) await document.fonts.ready;
    await nextFrame();
    const sheet = host.firstElementChild as HTMLElement | null;
    if (!sheet) throw new Error('Nothing to export');
    await waitForImages(sheet);
    sheet.querySelectorAll('.no-export').forEach((n) => n.remove());

    const cuts = computeCuts(sheet);
    const pages = cuts.length - 1;
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    pdf.setProperties({ title: opts.title ?? opts.filename, creator: 'GlobalDocx Pro', subject: 'Generated document' });

    const scale = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1.5));

    for (let i = 0; i < pages; i++) {
      const start = cuts[i];
      const h = Math.max(1, Math.ceil(cuts[i + 1] - start)) + (i === pages - 1 ? 12 : 0);
      const wrap = document.createElement('div');
      wrap.style.cssText = `position:fixed;left:-20000px;top:0;width:${PAGE_W_PX}px;height:${h}px;overflow:hidden;background:#fff;`;
      const clone = sheet.cloneNode(true) as HTMLElement;
      clone.style.position = 'absolute';
      clone.style.left = '0';
      clone.style.top = `${-start}px`;
      clone.style.width = `${PAGE_W_PX}px`;
      wrap.appendChild(clone);
      document.body.appendChild(wrap);
      compensateTextDrift(clone, k);
      pageHosts.push(wrap);

      const canvas = await html2canvas(wrap, {
        scale,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
        width: PAGE_W_PX,
        height: h,
        windowWidth: PAGE_W_PX,
      });
      const img = canvas.toDataURL('image/jpeg', 0.93);
      if (i > 0) pdf.addPage('a4', 'portrait');
      pdf.addImage(img, 'JPEG', 0, MARGIN_TOP_MM, PDF_W_MM, h * MM_PER_PX, undefined, 'FAST');
      if ((opts.pageNumbers ?? true) && pages > 1) {
        pdf.setFontSize(8);
        pdf.setTextColor(120, 120, 120);
        pdf.text(`Page ${i + 1} of ${pages}`, PDF_W_MM / 2, PDF_H_MM - 9, { align: 'center' });
      }
      wrap.remove();
    }
    pdf.save(opts.filename.endsWith('.pdf') ? opts.filename : `${opts.filename}.pdf`);
  } finally {
    pageHosts.forEach((p) => p.remove());
    root.unmount();
    host.remove();
  }
}
