import type { HostInstance } from 'react-native';

export const PICTURE_WIDTH = 1080;

/** See sharePicture.ts */
export type Shared = 'shared' | 'downloaded';

/** Phones open their share menu. Laptops mostly have none, so there it downloads */
export async function sharePicture(card: HostInstance): Promise<Shared> {
  // Large, and only needed here, so load it now
  const { default: draw } = await import('html2canvas-pro');
  const element = card as unknown as HTMLElement;
  const canvas = await draw(element, {
    scale: PICTURE_WIDTH / element.offsetWidth,
    backgroundColor: null,
    logging: false,
  });
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (made) => (made ? resolve(made) : reject(new Error('No picture'))),
      'image/png',
    );
  });
  const file = new File([blob], 'blurt.png', { type: 'image/png' });
  const onPhone = matchMedia('(pointer: coarse)').matches;
  if (onPhone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      // They closed the menu without choosing. That is not a fault
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
      // Otherwise it is not allowed here, so download it
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return 'downloaded';
}
