'use client';

export const MAX_TEAM_LOGO_FILE_BYTES = 10 * 1024 * 1024;
const MAX_PNG_DATA_URL_LENGTH = 220_000;
const MAX_FALLBACK_DATA_URL_LENGTH = 240_000;

function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Impossibile leggere il file immagine.'));
    img.src = src;
  });
}

function renderResized(
  img: HTMLImageElement,
  maxDim: number,
  format: 'image/png' | 'image/jpeg',
  quality?: number,
): string {
  const natW = img.naturalWidth || img.width || maxDim;
  const natH = img.naturalHeight || img.height || maxDim;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const w = Math.max(1, Math.round(natW * scale));
  const h = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas non disponibile nel browser.');
  }

  if (format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, 0, 0, w, h);
  return format === 'image/jpeg'
    ? canvas.toDataURL('image/jpeg', quality ?? 0.85)
    : canvas.toDataURL('image/png');
}

/**
 * Converte il file logo scelto dall'utente in una data URL compatta
 * (PNG trasparente quando possibile, altrimenti JPEG su fondo bianco)
 * adatta a Firestore e all'inserimento diretto nei PDF senza problemi CORS.
 */
export async function processTeamLogoFile(file: File): Promise<string> {
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Seleziona un file immagine valido (PNG, JPG o WebP).');
  }
  if (file.size > MAX_TEAM_LOGO_FILE_BYTES) {
    throw new Error('Il file supera il limite massimo di 10 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageFromSrc(objectUrl);

    let dataUrl = renderResized(img, 240, 'image/png');
    if (dataUrl.length > MAX_PNG_DATA_URL_LENGTH) {
      dataUrl = renderResized(img, 160, 'image/png');
    }
    if (dataUrl.length > MAX_FALLBACK_DATA_URL_LENGTH) {
      dataUrl = renderResized(img, 160, 'image/jpeg', 0.85);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function measureImageDataUrl(
  dataUrl: string,
): Promise<{ width: number; height: number } | null> {
  if (!dataUrl || typeof Image === 'undefined') return null;
  try {
    const img = await loadImageFromSrc(dataUrl);
    if (!img.naturalWidth || !img.naturalHeight) return null;
    return { width: img.naturalWidth, height: img.naturalHeight };
  } catch {
    return null;
  }
}
