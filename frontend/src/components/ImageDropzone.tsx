import { useState, type DragEvent } from "react";
import { checkFiles, type SkippedFile } from "../upload/fileCheck";

interface ImageDropzoneProps {
  files: File[];
  skipped: SkippedFile[];
  onChange: (files: File[], skipped: SkippedFile[]) => void;
}

function sameFile(a: File, b: File) {
  return (
    a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
  );
}

function formatMegabytes(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ImageDropzone({
  files,
  skipped,
  onChange,
}: ImageDropzoneProps) {
  const [dragging, setDragging] = useState(false);

  // New picks are added to the current selection, so photos can be chosen in several rounds.
  function addFiles(list: FileList | null) {
    if (!list) {
      return;
    }
    const { accepted, skipped: newlySkipped } = checkFiles(Array.from(list));
    const fresh = accepted.filter(
      (file) => !files.some((existing) => sameFile(existing, file)),
    );
    onChange([...files, ...fresh], [...skipped, ...newlySkipped]);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  const skippedByType = skipped.filter((s) => s.reason === "type").length;
  const skippedBySize = skipped.filter((s) => s.reason === "size").length;

  return (
    <div className="flex flex-col gap-2">
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-6 text-center text-sm focus-within:ring-2 focus-within:ring-blue-500/30 ${
          dragging
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 hover:bg-gray-50"
        }`}
      >
        <span className="font-medium text-gray-800">Add photos</span>
        <span className="hint">
          Drop photos here or click to choose. JPEG or PNG, up to 20 MB each.
        </span>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png"
          className="sr-only"
          onChange={(event) => {
            addFiles(event.target.files);
            // Clear the input so choosing the same file again still fires onChange.
            event.target.value = "";
          }}
        />
      </label>

      {files.length > 0 && (
        <div className="flex items-center justify-between text-sm text-gray-700">
          <span>
            {files.length} photo{files.length === 1 ? "" : "s"} selected (
            {formatMegabytes(totalBytes)})
          </span>
          <button
            type="button"
            className="link text-sm"
            onClick={() => onChange([], [])}
          >
            Clear
          </button>
        </div>
      )}

      {skipped.length > 0 && (
        <p className="hint">
          {skippedByType > 0 && `${skippedByType} skipped: not JPEG or PNG. `}
          {skippedBySize > 0 && `${skippedBySize} skipped: over 20 MB.`}
        </p>
      )}
    </div>
  );
}
