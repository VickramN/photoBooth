import { useEffect, useId, useRef } from "react";
import { useParams } from "react-router";
import { useAlbum } from "../albums/useAlbums";
import { useAlbumNavigation } from "../albums/albumNavigation";
import { AlbumView } from "./AlbumView";

export function AlbumModal() {
  const { id = "" } = useParams();
  const { data: album } = useAlbum(id);
  const { back, maximize } = useAlbumNavigation(id, album);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Open for as long as this route is showing. It stacks on top of the location panel.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  // Every way out (back arrow, backdrop, Escape) closes the dialog, and the close event is
  // the one place that navigates. close() also puts focus back on the polaroid that opened it.
  function leave() {
    dialogRef.current?.close();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={back}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          leave();
        }
      }}
      aria-labelledby={titleId}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto rounded-xl bg-sand p-6 shadow-xl backdrop:bg-black/40"
    >
      <AlbumView
        albumId={id}
        variant="modal"
        titleId={titleId}
        onBack={leave}
        onToggleSize={maximize}
      />
    </dialog>
  );
}
