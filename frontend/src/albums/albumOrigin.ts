// Where the clicked polaroid was on screen, so the album modal can grow out of it.
// It isn't React state: it's set just before navigating, and read once by the modal that opens.
const origins = new Map<string, DOMRect>();

export function setAlbumOrigin(albumId: string, rect: DOMRect) {
  origins.set(albumId, rect);
}

export function peekAlbumOrigin(albumId: string): DOMRect | null {
  return origins.get(albumId) ?? null;
}

export function clearAlbumOrigin(albumId: string) {
  origins.delete(albumId);
}
