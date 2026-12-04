export const MIN_COVER_WIDTH = 800;
export const MIN_COVER_HEIGHT = 450;
export const TARGET_COVER_WIDTH = 1200;
export const TARGET_COVER_HEIGHT = 675;

/**
 * Validates minimum landscape dimensions (800x450) and normalizes to a crisp
 * 1200x675 (16:9) JPEG data URI suitable for Marketplace showcase cards & hero gallery.
 */
export async function processShowcaseImage(file: File): Promise<{
  dataUrl: string;
  blob: Blob | null;
  sourceWidth: number;
  sourceHeight: number;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid PNG, JPG, or WebP image file.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image file must be under 10 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Could not read image file.'));
      element.src = objectUrl;
    });

    if (
      img.naturalWidth < MIN_COVER_WIDTH ||
      img.naturalHeight < MIN_COVER_HEIGHT
    ) {
      throw new Error(
        `Image is too small (${img.naturalWidth}×${img.naturalHeight}px). Minimum required size is ${MIN_COVER_WIDTH}×${MIN_COVER_HEIGHT}px.`,
      );
    }
    if (img.naturalWidth <= img.naturalHeight) {
      throw new Error(
        `Please upload a landscape image (width must exceed height). Detected ${img.naturalWidth}×${img.naturalHeight}px.`,
      );
    }

    const canvas = document.createElement('canvas');
    canvas.width = TARGET_COVER_WIDTH;
    canvas.height = TARGET_COVER_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process the image.');
    }

    const targetRatio = TARGET_COVER_WIDTH / TARGET_COVER_HEIGHT;
    const sourceRatio = img.naturalWidth / img.naturalHeight;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;

    if (sourceRatio > targetRatio) {
      sw = Math.round(img.naturalHeight * targetRatio);
      sx = Math.round((img.naturalWidth - sw) / 2);
    } else if (sourceRatio < targetRatio) {
      sh = Math.round(img.naturalWidth / targetRatio);
      sy = Math.round((img.naturalHeight - sh) / 2);
    }

    ctx.drawImage(
      img,
      sx,
      sy,
      sw,
      sh,
      0,
      0,
      TARGET_COVER_WIDTH,
      TARGET_COVER_HEIGHT,
    );

    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.86),
    );

    return {
      dataUrl,
      blob,
      sourceWidth: img.naturalWidth,
      sourceHeight: img.naturalHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
