export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  kind: 'image' | 'pdf' | 'text';
  data: string; // base64 (no prefix) for image/pdf, plain text for text
  previewUrl?: string; // object URL for images
  size: number;
}

export interface AttachmentMetadata {
  id: string;
  name: string;
  mimeType: string;
  kind: 'image' | 'pdf' | 'text';
  previewUrl?: string;
  size: number;
}

const MAX_IMAGE_EDGE = 1800;
const MAX_BYTES = 3_500_000; // keep under Vercel's 4.5 MB body limit
export const MAX_ATTACHMENTS = 4;

const TEXT_EXT =
  /\.(txt|md|csv|json|js|ts|tsx|jsx|py|java|c|cpp|html|css|xml|yml|yaml|log)$/i;

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error ?? new Error('Failed to read attachment.'));
    r.readAsDataURL(blob);
  });
}

async function compressImage(file: Blob): Promise<Blob> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(
      'Could not decode this image in your browser. Please use JPG, PNG, WebP, or take a photo directly.'
    );
  }

  try {
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize image canvas.');
    }
    ctx.drawImage(bmp, 0, 0, w, h);

    for (const q of [0.9, 0.8, 0.7, 0.55]) {
      const blob: Blob | null = await new Promise((res) =>
        canvas.toBlob(res, 'image/jpeg', q)
      );
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
    throw new Error('Image is too large even after compression.');
  } finally {
    bmp.close();
  }
}

export async function fileToAttachment(file: File): Promise<Attachment> {
  const id = crypto.randomUUID();

  if (file.type.startsWith('image/') || /\.(heic|heif)$/i.test(file.name)) {
    const blob = await compressImage(file);
    return {
      id,
      name: file.name || `photo-${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      kind: 'image',
      data: await blobToBase64(blob),
      previewUrl: URL.createObjectURL(blob),
      size: blob.size,
    };
  }

  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    if (file.size > MAX_BYTES) throw new Error('PDF must be under 3.5 MB.');
    return {
      id,
      name: file.name,
      mimeType: 'application/pdf',
      kind: 'pdf',
      data: await blobToBase64(file),
      size: file.size,
    };
  }

  if (file.type.startsWith('text/') || TEXT_EXT.test(file.name)) {
    if (file.size > 200_000) throw new Error('Text file must be under 200 KB.');
    return {
      id,
      name: file.name,
      mimeType: 'text/plain',
      kind: 'text',
      data: await file.text(),
      size: file.size,
    };
  }

  throw new Error('Unsupported file type. Use image, PDF or text.');
}
