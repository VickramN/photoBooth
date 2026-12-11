import { useEffect, useRef, useState } from "react";
import { CreateAlbumForm } from "./CreateAlbumForm";

interface CreateAlbumDialogProps {
  open: boolean;
  onClose: () => void;
}

export function CreateAlbumDialog({ open, onClose }: CreateAlbumDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Changing the key gives the form a fresh start for the next album.
  const [formKey, setFormKey] = useState(0);

  // showModal() opens the dialog in the browser's top layer: above the map, with focus moved
  // inside, Tab kept inside, and Escape closing it. close() returns focus to the button that opened it.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      // Fires however the dialog closes (Escape, the close button, or close()), so the
      // parent's open state always matches what's on screen.
      onClose={onClose}
      // A click on the dialog element itself (not its contents) is a click on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      aria-labelledby="create-album-title"
      className="m-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/40"
    >
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="create-album-title" className="text-2xl font-semibold">
            New album
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md px-2 py-1 text-2xl leading-none text-gray-500 hover:bg-gray-100"
          >
            &times;
          </button>
        </div>
        {/*
          The form stays mounted while the dialog is closed, so closing it mid-upload
          doesn't stop the uploads, and a half-filled form is still there when reopened.
        */}
        <CreateAlbumForm
          key={formKey}
          onCreated={() => {
            onClose();
            setFormKey((key) => key + 1);
          }}
        />
      </div>
    </dialog>
  );
}
