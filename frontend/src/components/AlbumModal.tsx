import { useLayoutEffect, useId, useRef, useState, useCallback } from "react";
import { useLocation, useParams } from "react-router";
import { useAlbum } from "../albums/useAlbums";
import { readAlbumState, useAlbumNavigation } from "../albums/albumNavigation";
import { AlbumView } from "./AlbumView";
import { AlbumFrame } from "./AlbumFrame";

export function AlbumModal() {
  const { id = "" } = useParams();
  const { data: album } = useAlbum(id);
  const { back, maximize } = useAlbumNavigation(id, album);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const location = useLocation();
  const [closing, setClosing] = useState(
    () => readAlbumState(location.state).closeOnArrival ?? false,
  );

  // Open for as long as this route is showing. It stacks on top of the location panel.

  //Switched to useLayoutEffect for the animation. measures size before screen is loaded
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  // Every way out (back arrow, backdrop, Escape) closes the dialog, and the close event is
  // the one place that navigates. close() also puts focus back on the polaroid that opened it.
  function leave() {
    setClosing(true);
  }

  const finishClosing = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={back}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          leave();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        leave();
      }}
      aria-labelledby={titleId}
      className="m-auto max-h-none w-[calc(100%-2rem)] max-w-5xl overflow-visible bg-transparent p-0 backdrop:bg-black/20"
    >
      <AlbumFrame
        albumId={id}
        variant="modal"
        closing={closing}
        onClosed={finishClosing}
      >
        <AlbumView
          albumId={id}
          variant="modal"
          titleId={titleId}
          onBack={leave}
          onToggleSize={maximize}
        />
      </AlbumFrame>
    </dialog>
  );
}
