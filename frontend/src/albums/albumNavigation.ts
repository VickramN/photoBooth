import { useLocation, useNavigate, type Location } from "react-router";
import { locationKey } from "../map/groupByLocation";

export interface AlbumLocationState {
  // The page drawn under the album when it's shown as a modal. Absent: the album is the full page.
  backgroundLocation?: Partial<Location>;
  // True when the album was opened by clicking a polaroid, so the previous history entry
  // is the map with this album's pin open.
  openedFromMap?: boolean;
}

// History state can be anything (or nothing, after a pasted link), so check its shape.
export function readAlbumState(state: unknown): AlbumLocationState {
  if (typeof state !== "object" || state === null) {
    return {};
  }
  const { backgroundLocation, openedFromMap } = state as AlbumLocationState;
  return {
    backgroundLocation:
      typeof backgroundLocation === "object" && backgroundLocation !== null
        ? backgroundLocation
        : undefined,
    openedFromMap: openedFromMap === true,
  };
}

export function mapWithPin(pin: string | null): Partial<Location> {
  return pin === null
    ? { pathname: "/map" }
    : { pathname: "/map", search: `?${new URLSearchParams({ pin })}` };
}

// Back, maximize and minimize for an album. The pin comes from the album's coordinates, so it's
// known even when the album was opened from a pasted link (null until the album has loaded).
export function useAlbumNavigation(
  albumId: string,
  coordinates: { lat: number; lang: number } | undefined,
) {
  const navigate = useNavigate();
  const location = useLocation();
  const { openedFromMap } = readAlbumState(location.state);
  const pin = coordinates
    ? locationKey(coordinates.lat, coordinates.lang)
    : null;
  const albumPath = `/albums/${albumId}`;

  return {
    back() {
      if (openedFromMap) {
        navigate(-1);
      } else {
        navigate(mapWithPin(pin), { replace: true });
      }
    },
    maximize() {
      navigate(albumPath, {
        replace: true,
        state: { openedFromMap } satisfies AlbumLocationState,
      });
    },
    minimize() {
      navigate(albumPath, {
        replace: true,
        state: {
          openedFromMap,
          backgroundLocation: mapWithPin(pin),
        } satisfies AlbumLocationState,
      });
    },
  };
}
