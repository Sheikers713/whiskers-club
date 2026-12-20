export const PHOTO_WIDTHS = [480, 1200] as const;

export function photoUrl(storageKey: string, width: (typeof PHOTO_WIDTHS)[number] = 1200): string {
  return `/media/${storageKey}.w${width}.webp`;
}

/** A 1200×630 JPEG of the photo for link previews (Open Graph), made on first request. */
export function sharePhotoUrl(storageKey: string): string {
  return `/media/${storageKey}.og.jpg`;
}
