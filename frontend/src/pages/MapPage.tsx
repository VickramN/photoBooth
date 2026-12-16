import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAlbumSummaries } from "../albums/useAlbums";
import { errorMessage } from "../api/errorMessages";
import { useLogout, useProfile } from "../auth/useAuth";
import { useUploads } from "@/upload/uploadContext";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CreateAlbumDialog } from "../components/CreateAlbumDialog";
import { AlbumMap } from "../map/AlbumMap";
import { LocationPanel } from "@/components/LocationPanel";
import { groupByLocation, toLocationCandidate } from "@/map/groupByLocation";
import type { LocationCandidate } from "@/api/locations";

export function MapPage() {
  const { data: profile } = useProfile();
  const { data: albums, isPending, isError, error } = useAlbumSummaries();
  const logoutMutation = useLogout();
  const navigate = useNavigate();
  const { summary: uploadSummary, reset: resetUploads } = useUploads();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [newAlbumForm, setNewAlbumForm] = useState<{
    key: number;
    location: LocationCandidate | null;
  }>({
    key: 0,
    location: null,
  });
  const [creating, setCreating] = useState(false);
  // The open pin lives in the URL (?pin=), so Back from an album and a reload both reopen its panel.
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedKey = searchParams.get("pin");
  function setSelectedKey(key: string | null) {
    // replace: opening and closing the panel shouldn't add history entries of their own.
    setSearchParams(key === null ? {} : { pin: key }, { replace: true });
  }
  // Look the group up from the latest albums on every render, so the open panel shows
  // changes such as a deleted album. If a pin's last album is deleted, its group
  // disappears, selectedGroup becomes null, and the panel closes by itself.
  const groups = useMemo(() => groupByLocation(albums ?? []), [albums]);
  const selectedGroup =
    groups.find((group) => group.key === selectedKey) ?? null;

  function logOut() {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        // The next account on this browser shouldn't see this one's uploads in the tray.
        resetUploads();
        navigate("/login");
      },
    });
  }
  return (
    <main className="relative h-dvh w-full">
      <AlbumMap
        albums={albums ?? []}
        onSelectGroup={(group) => setSelectedKey(group.key)}
      />

      <div className="absolute top-3 left-3 z-[1000] rounded-lg bg-white/90 px-4 py-3 shadow">
        <p className="text-sm">Logged in as {profile?.username}</p>
        {isPending && <p className="text-sm">Loading albums…</p>}
        {isError && (
          <p className="text-sm text-red-700">{errorMessage(error)}</p>
        )}
        {albums?.length === 0 && <p className="text-sm">No albums yet.</p>}
        <button
          className="mt-2 text-sm underline"
          onClick={() =>
            uploadSummary.inProgress > 0 ? setConfirmingLogout(true) : logOut()
          }
          disabled={logoutMutation.isPending}
        >
          Log out
        </button>
      </div>

      {/* Sits above Leaflet's attribution text in the bottom-right corner, which must stay visible. */}
      <button
        type="button"
        onClick={() => setCreating(true)}
        aria-label="New album"
        className="absolute right-4 bottom-10 z-[1000] flex h-10 w-10 items-center justify-center rounded-md bg-[#E0DFD5] text-gunmetal hover:bg-sand-dark"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      <LocationPanel
        group={selectedGroup}
        onClose={() => setSelectedKey(null)}
        onAddAlbum={() => {
          if (!selectedGroup) {
            return;
          }
          const location = toLocationCandidate(selectedGroup);
          // Close the panel first so only one modal is open at a time.
          setNewAlbumForm((form) => ({ key: form.key + 1, location }));
          setSelectedKey(null);
          setCreating(true);
        }}
      />
      <CreateAlbumDialog
        open={creating}
        formKey={newAlbumForm.key}
        initialLocation={newAlbumForm.location}
        onClose={() => setCreating(false)}
        onCreated={() =>
          setNewAlbumForm((form) => ({ key: form.key + 1, location: null }))
        }
      />
      <ConfirmDialog
        open={confirmingLogout}
        title="Log out while uploading?"
        message={`${uploadSummary.inProgress} photo${uploadSummary.inProgress === 1 ? " hasn't" : "s haven't"} finished uploading. Logging out stops them, and they'll need to be added again.`}
        confirmLabel="Log out"
        pendingLabel="Logging out…"
        pending={logoutMutation.isPending}
        error={null}
        onConfirm={logOut}
        onCancel={() => setConfirmingLogout(false)}
      />
    </main>
  );
}
