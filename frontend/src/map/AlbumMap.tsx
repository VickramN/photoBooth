import { useEffect, useMemo } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  ZoomControl,
  useMap,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.Default.css";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
import type { AlbumSummary } from "../api/albums";
import {
  groupByLocation,
  locationLabel,
  type LocationGroup,
} from "./groupByLocation";

const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY;
const TILE_URL = `https://api.maptiler.com/maps/streets-v4/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`;
const ATTRIBUTION =
  '<a href="https://www.maptiler.com/copyright/" target="_blank" rel="noreferrer">&copy; MapTiler</a> ' +
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">&copy; OpenStreetMap contributors</a>';

// Web map tiles stop at about 85.05 degrees north and south. Limiting latitude (but not longitude)
// stops panning past the top and bottom of the map while still letting it wrap sideways.
const MAX_LATITUDE = 85.0511;
const VERTICAL_LIMIT = L.latLngBounds(
  [-MAX_LATITUDE, -Infinity],
  [MAX_LATITUDE, Infinity],
);
// Leaflet's built-in marker icon looks for its images by a path that bundlers like Vite
// rename, so the pins show as broken images. Importing the files and building the icon
// ourselves gives Vite the real URLs.
const pinIcon = new L.Icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function FitToAlbums({ albums }: { albums: AlbumSummary[] }) {
  const map = useMap();

  useEffect(() => {
    if (albums.length === 0) {
      return;
    }
    const bounds = L.latLngBounds(
      albums.map((album) => [album.lat, album.lang]),
    );
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 10 });
  }, [albums, map]);

  return null;
}

function MapTilerLogo() {
  return (
    <a
      href="https://www.maptiler.com"
      target="_blank"
      rel="noreferrer"
      className="absolute bottom-2 left-2 z-[1000]"
    >
      <img
        src="https://api.maptiler.com/resources/logo.svg"
        alt="MapTiler logo"
        className="h-6"
      />
    </a>
  );
}

function LimitView() {
  const map = useMap();

  useEffect(() => {
    function updateMinZoom() {
      const height = map.getSize().y;
      const minZoom = Math.max(0, Math.ceil(Math.log2(height / 256)));
      map.setMinZoom(minZoom);
    }

    updateMinZoom();
    map.on("resize", updateMinZoom);
    return () => {
      map.off("resize", updateMinZoom);
    };
  }, [map]);

  return null;
}

interface AlbumMapProps {
  albums: AlbumSummary[];
  onSelectGroup: (group: LocationGroup) => void;
}

export function AlbumMap({ albums, onSelectGroup }: AlbumMapProps) {
  const groups = useMemo(() => groupByLocation(albums), [albums]);

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={[20, 0]}
        zoom={2}
        worldCopyJump
        maxBounds={VERTICAL_LIMIT}
        maxBoundsViscosity={1}
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          url={TILE_URL}
          attribution={ATTRIBUTION}
          tileSize={512}
          zoomOffset={-1}
          crossOrigin
        />
        <ZoomControl position="topright" />
        <LimitView />
        <FitToAlbums albums={albums} />
        <MarkerClusterGroup chunkedLoading showCoverageOnHover={true}>
          {groups.map((group) => {
            const albumCount =
              group.albums.length === 1
                ? "1 album"
                : `${group.albums.length} albums`;
            const label = `${locationLabel(group)}, ${albumCount}`;
            return (
              <Marker
                key={group.key}
                position={[group.lat, group.lng]}
                icon={pinIcon}
                title={label}
                alt={label}
                eventHandlers={{
                  click: () => onSelectGroup(group),
                  keydown: (event) => {
                    const { key } = event.originalEvent;
                    if (key == "Enter" || key === " ") {
                      event.originalEvent.preventDefault();
                      onSelectGroup(group);
                    }
                  },
                }}
              />
            );
          })}
        </MarkerClusterGroup>
      </MapContainer>
      <MapTilerLogo />
    </div>
  );
}
