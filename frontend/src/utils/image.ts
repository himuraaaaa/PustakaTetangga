/**
 * Utilities untuk menangani gambar sampul buku.
 * Semua gambar disimpan sebagai data URL di localStorage (tidak butuh server).
 */

/** Konversi File menjadi data URL base64 */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Resize gambar agar tidak terlalu besar disimpan di localStorage.
 * Max 600 x 800 px, kualitas WebP 0.82.
 */
export function resizeImageDataUrl(
  dataUrl: string,
  maxW = 600,
  maxH = 800
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img;
      const scale = Math.min(1, maxW / w, maxH / h);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas tidak tersedia.'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const webpDataUrl = canvas.toDataURL('image/webp', 0.82);
      if (!webpDataUrl.startsWith('data:image/webp;base64,')) {
        reject(new Error('Browser ini tidak mendukung konversi gambar ke WebP.'));
        return;
      }
      resolve(webpDataUrl);
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar.'));
    img.src = dataUrl;
  });
}

/** Estimasi ukuran data URL dalam KB */
export function dataUrlSizeKb(dataUrl: string): number {
  // base64: setiap 4 karakter = 3 bytes, kurangi header "data:...;base64,"
  const base64 = dataUrl.split(',')[1] ?? '';
  return Math.round((base64.length * 3) / 4 / 1024);
}
