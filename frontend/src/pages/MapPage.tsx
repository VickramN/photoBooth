import { Link, useNavigate } from "react-router";
import { useAlbumSummaries } from "../albums/useAlbums";
import { errorMessage } from "../api/errorMessages";
import { useLogout, useProfile } from "../auth/useAuth";
import { AlbumMap } from "../map/AlbumMap";

export function MapPage() {
  const { data: profile } = useProfile();
  const { data: albums, isPending, isError, error } = useAlbumSummaries();
  const logoutMutation = useLogout();
  const navigate = useNavigate();

  return (
    <main className="relative h-dvh w-full">
      <AlbumMap albums={albums ?? []} />

      <div className="absolute top-3 left-3 z-[1000] rounded-lg bg-white/90 px-4 py-3 shadow">
        <p className="text-sm">Logged in as {profile?.username}</p>
        {isPending && <p className="text-sm">Loading albums…</p>}
        {isError && (
          <p className="text-sm text-red-700">{errorMessage(error)}</p>
        )}
        {albums?.length === 0 && <p className="text-sm">No albums yet.</p>}
        <Link to="/albums/new" className="mt-2 block text-sm underline">
          NEw Album
        </Link>
        <button
          className="mt-2 text-sm underline"
          onClick={() =>
            logoutMutation.mutate(undefined, {
              onSettled: () => navigate("/login"),
            })
          }
          disabled={logoutMutation.isPending}
        >
          Log out
        </button>
      </div>
    </main>
  );
}
