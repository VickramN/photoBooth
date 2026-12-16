import { useId } from "react";
import { useParams } from "react-router";
import { useAlbum } from "../albums/useAlbums";
import { useAlbumNavigation } from "../albums/albumNavigation";
import { AlbumView } from "../components/AlbumView";

export function AlbumPage() {
  const { id = "" } = useParams();
  const { data: album } = useAlbum(id);
  const { back, minimize } = useAlbumNavigation(id, album);
  const titleId = useId();

  return (
    <main className="min-h-dvh bg-sand px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <AlbumView
          albumId={id}
          variant="page"
          titleId={titleId}
          onBack={back}
          onToggleSize={minimize}
        />
      </div>
    </main>
  );
}
