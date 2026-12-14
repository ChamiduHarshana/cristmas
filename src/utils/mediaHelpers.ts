/**
 * Client-side media compression & URL utilities.
 * Resizes/compresses photos and validates audio blobs before saving to Firestore/Storage.
 */

export async function compressImageFile(
  file: File,
  maxDimension = 720,
  quality = 0.72,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format. Please choose a JPG, PNG, or WebP photo.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable for image compression.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        // Try initial quality, step down if still above Firestore rule ceiling (320KB chars)
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 300000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.52);
        }
        if (dataUrl.length > 320000) {
          reject(new Error('Photo is still too large after compression. Please choose a smaller image.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function blobToDataUrl(blob: Blob, maxChars = 420000): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read audio recording.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      if (result.length > maxChars) {
        reject(new Error('Audio clip is too large (max ~350 KB). Please record a shorter voice note (under 25s).'));
        return;
      }
      resolve(result);
    };
    reader.readAsDataURL(blob);
  });
}

export function buildSurpriseShareUrl(surpriseId: string): string {
  const url = new URL(window.location.origin);
  url.searchParams.set('id', surpriseId);
  return url.toString();
}

export function buildWhatsAppShareUrl(surpriseId: string, recipientName: string, senderName: string): string {
  const link = buildSurpriseShareUrl(surpriseId);
  const text = `Merry Christmas ${recipientName}! ${senderName} sent you an Instant 3D Christmas AR Surprise. Tap to open in 3D & Camera AR: ${link}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
