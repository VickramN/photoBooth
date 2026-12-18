import { useId } from "react";
import { useParams } from "react-router";
import { useAlbum } from "../albums/useAlbums";
import { useAlbumNavigation } from "../albums/albumNavigation";
import { AlbumView } from "../components/AlbumView";
import { AlbumFrame } from "@/components/AlbumFrame";

export function AlbumPage() {
  const { id = "" } = useParams();
  const { data: album } = useAlbum(id);
  const { closeFromPage, minimize } = useAlbumNavigation(id, album);
  const titleId = useId();

  return (
    <main className="h-dvh bg-gunmetal">
      <AlbumFrame albumId={id} variant="page">
        <div className="mx-auto max-w-7xl">
          <AlbumView
            albumId={id}
            variant="page"
            titleId={titleId}
            onBack={closeFromPage}
            onToggleSize={minimize}
          />
        </div>
      </AlbumFrame>
    </main>
  );
}
