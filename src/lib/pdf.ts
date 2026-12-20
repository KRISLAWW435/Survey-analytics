import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const MARGIN_MM = 10;
const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_MM * 2;
const CONTENT_HEIGHT_MM = A4_HEIGHT_MM - MARGIN_MM * 2;
const SECTION_GAP_MM = 5;

let cachedFontEmbedCSS: string | null = null;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function getSafeFontEmbedCSS(): Promise<string> {
  if (cachedFontEmbedCSS !== null) return cachedFontEmbedCSS;

  const fontLinks = Array.from(
    document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis.com"]')
  );
  if (fontLinks.length === 0) {
    cachedFontEmbedCSS = '';
    return cachedFontEmbedCSS;
  }

  const embeddedBlocks: string[] = [];

  for (const link of fontLinks) {
    try {
      const res = await fetch(link.href, { mode: 'cors', credentials: 'omit' });
      if (!res.ok) continue;
      const css = await res.text();
      const blocks = css.match(/(?:\/\*[^*]*\*\/\s*)?@font-face\s*\{[^}]+\}/g) || [];
      const relevantBlocks = blocks.filter((block) => {
        const subsetMatch = block.match(/\/\*\s*([^*]+?)\s*\*\//);
        if (!subsetMatch) return true;
        const subset = subsetMatch[1].toLowerCase();
        return subset.includes('cyrillic') || subset.includes('latin');
      });

      const resolved = await Promise.all(
        relevantBlocks.map(async (block) => {
          const urlMatch = block.match(/url\(["']?([^"')]+)["']?\)/);
          if (!urlMatch) return '';
          try {
            const fontRes = await fetch(urlMatch[1], { mode: 'cors', credentials: 'omit' });
            if (!fontRes.ok) return '';
            const dataUrl = await blobToDataUrl(await fontRes.blob());
            if (!dataUrl) return '';
            return block.replace(urlMatch[0], `url("${dataUrl}")`);
          } catch {
            return '';
          }
        })
      );

      embeddedBlocks.push(...resolved.filter(Boolean));
    } catch {
      // Offline or blocked network: fall back cleanly to system fonts without SecurityError
    }
  }

  cachedFontEmbedCSS = embeddedBlocks.join('\n');
  return cachedFontEmbedCSS;
}

function addCanvasSliceToPdf(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  cursorY: number,
  pxPerMm: number
): number {
  const totalHeightMm = canvas.height / pxPerMm;
  if (totalHeightMm <= CONTENT_HEIGHT_MM - cursorY) {
    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      MARGIN_MM,
      MARGIN_MM + cursorY,
      canvas.width / pxPerMm,
      totalHeightMm,
      undefined,
      'FAST'
    );
    return cursorY + totalHeightMm + SECTION_GAP_MM;
  }

  // If the section fits cleanly on a fresh page, start a new page first
  if (cursorY > 0 && totalHeightMm <= CONTENT_HEIGHT_MM) {
    pdf.addPage();
    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      MARGIN_MM,
      MARGIN_MM,
      canvas.width / pxPerMm,
      totalHeightMm,
      undefined,
      'FAST'
    );
    return totalHeightMm + SECTION_GAP_MM;
  }

  // Otherwise slice tall section across multiple pages
  let offsetPx = 0;
  let y = cursorY;
  while (offsetPx < canvas.height) {
    const remainingMm = CONTENT_HEIGHT_MM - y;
    const sliceHeightPx = Math.min(
      canvas.height - offsetPx,
      Math.max(1, Math.floor(remainingMm * pxPerMm))
    );
    if (remainingMm < 12 && y > 0) {
      pdf.addPage();
      y = 0;
      continue;
    }

    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = sliceHeightPx;
    const ctx = sliceCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(
        canvas,
        0,
        offsetPx,
        canvas.width,
        sliceHeightPx,
        0,
        0,
        canvas.width,
        sliceHeightPx
      );
      pdf.addImage(
        sliceCanvas.toDataURL('image/png'),
        'PNG',
        MARGIN_MM,
        MARGIN_MM + y,
        sliceCanvas.width / pxPerMm,
        sliceHeightPx / pxPerMm,
        undefined,
        'FAST'
      );
    }

    offsetPx += sliceHeightPx;
    if (offsetPx < canvas.height) {
      pdf.addPage();
      y = 0;
    } else {
      y += sliceHeightPx / pxPerMm + SECTION_GAP_MM;
    }
  }

  return y;
}

export async function downloadReportPdf(container: HTMLElement, fileName: string): Promise<void> {
  // Capture offscreen at a fixed A4-proportioned desktop width so mobile viewports produce a crisp PDF
  const sandbox = document.createElement('div');
  sandbox.style.position = 'fixed';
  sandbox.style.left = '-9999px';
  sandbox.style.top = '0';
  sandbox.style.width = '794px';
  sandbox.style.background = '#ffffff';
  sandbox.style.zIndex = '-1';
  sandbox.style.pointerEvents = 'none';

  const clone = container.cloneNode(true) as HTMLElement;
  clone.style.width = '794px';
  clone.style.maxWidth = '794px';
  clone.style.maxHeight = 'none';
  clone.style.overflow = 'visible';
  clone.style.padding = '12px 16px';
  sandbox.appendChild(clone);
  document.body.appendChild(sandbox);

  try {
    // Ensure cloned images are decoded before rasterizing
    const imgs = Array.from(clone.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            })
      )
    );

    const blocks = Array.from(clone.querySelectorAll<HTMLElement>('[data-pdf-block]'));
    const targets = blocks.length > 0 ? blocks : [clone];

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const captureWidth = clone.scrollWidth || 794;
    const pixelRatio = 2;
    const pxPerMm = (captureWidth * pixelRatio) / CONTENT_WIDTH_MM;

    let cursorY = 0;
    const fontEmbedCSS = await getSafeFontEmbedCSS();

    for (const block of targets) {
      // Wrap block in a white container so margins/borders don't clip
      const canvas = await toCanvas(block, {
        backgroundColor: '#ffffff',
        pixelRatio,
        width: captureWidth - 32,
        style: {
          width: `${captureWidth - 32}px`,
          margin: '0',
        },
        cacheBust: false,
        skipAutoScale: true,
        skipFonts: true,
        fontEmbedCSS,
      });

      const blockPxPerMm = canvas.width / CONTENT_WIDTH_MM || pxPerMm;
      cursorY = addCanvasSliceToPdf(pdf, canvas, cursorY, blockPxPerMm);
    }

    pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
  } finally {
    sandbox.remove();
  }
}
