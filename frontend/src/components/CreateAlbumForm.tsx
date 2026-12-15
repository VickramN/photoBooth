import { useRef, useState, type SubmitEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import type { AlbumResponse } from "../api/albums";
import { ApiError } from "@/api/client";
import { errorMessage } from "../api/errorMessages";
import { searchLocations, type LocationCandidate } from "../api/locations";
import { useCreateAlbum } from "../albums/useAlbums";
import type { SkippedFile } from "../upload/fileCheck";
import { useUploadQueue } from "../upload/useUploadQueue";
import { ImageDropzone } from "./ImageDropzone";
import { UploadProgress } from "./UploadProgress";
import { readCapturedate, suggestTripDates } from "@/upload/photoDates";

interface CreateAlbumFormProps {
  initialLocation: LocationCandidate | null;
  onCreated: (album: AlbumResponse) => void;
}

export function CreateAlbumForm({
  initialLocation,
  onCreated,
}: CreateAlbumFormProps) {
  const [albumName, setAlbumName] = useState("");
  // These starting values are only read when the form mounts. MapPage changes the form's
  // key to remount it with a new location, such as the pin's from "Add album".
  const [city, setCity] = useState(initialLocation?.cityName ?? "");
  const [region, setRegion] = useState(initialLocation?.regionName ?? "");
  const [country, setCountry] = useState(initialLocation?.countryName ?? "");
  const [picked, setPicked] = useState<LocationCandidate | null>(
    initialLocation,
  );
  const [photos, setPhotos] = useState<File[]>([]);
  const [skippedPhotos, setSkippedPhotos] = useState<SkippedFile[]>([]);
  const [createdAlbum, setCreatedAlbum] = useState<AlbumResponse | null>(null);
  const [tripStart, setTripStart] = useState("");
  const [tripEnd, setTripEnd] = useState("");
  const [datesEditedByUser, setDatesEditedByUser] = useState(false);
  const [datesFromPhotos, setDatesFromPhotos] = useState(false);
  const dateReadRef = useRef(0);
  const uploads = useUploadQueue();

  const searchMutation = useMutation({ mutationFn: searchLocations });
  const createMutation = useCreateAlbum();

  const canSearch =
    city.trim() !== "" && country.trim() !== "" && !searchMutation.isPending;
  const tripDatesError =
    tripEnd === ""
      ? null
      : tripStart === ""
        ? "Add a start, or clear the end date."
        : null;

  const serverDatesError =
    createMutation.error instanceof ApiError &&
    createMutation.error.fields?.tripDatesValid !== undefined;

  const canCreate =
    albumName.trim() !== "" &&
    picked !== null &&
    tripDatesError === null &&
    !createMutation.isPending;
  // Editing the location after picking a result would leave coordinates that no longer
  // match the text, so any edit clears the pick and the old results.
  function editLocation(setter: (value: string) => void, value: string) {
    setter(value);
    setPicked(null);
    searchMutation.reset();
  }

  async function suggestDatesFromPhotos(files: File[]) {
    if (datesEditedByUser) {
      return;
    }

    const readId = ++dateReadRef.current;
    const captureDates = await Promise.all(files.map(readCapturedate));
    if (readId !== dateReadRef.current) {
      return;
    }

    const suggestion = suggestTripDates(captureDates);
    setTripStart(suggestion.start ?? "");
    setTripEnd(suggestion.end ?? "");
    setDatesFromPhotos(suggestion.start !== null);
  }

  function editTripDates(setter: (value: string) => void, value: string) {
    setter(value);
    setDatesEditedByUser(true);
    setDatesFromPhotos(false);
  }

  function handleSearch() {
    setPicked(null);
    searchMutation.mutate({ city, region, country });
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!picked) {
      return;
    }
    createMutation.mutate(
      {
        albumName: albumName.trim(),
        cityName: picked.cityName,
        regionName: picked.regionName,
        regionCode: picked.regionCode,
        countryName: picked.countryName,
        lat: picked.lat,
        lang: picked.lang,
        tripStartDate: tripStart === "" ? null : tripStart,
        tripEndDate: tripEnd === "" ? null : tripEnd,
      },
      {
        onSuccess: (album) => {
          if (photos.length === 0) {
            onCreated(album);
            return;
          }
          // The album exists now, so the photos have an id to upload to.
          setCreatedAlbum(album);
          uploads.start(album.id, photos);
        },
      },
    );
  }

  const results = searchMutation.data;

  if (createdAlbum) {
    return (
      <div className="form-stack">
        <p className="text-sm text-gray-800">
          <strong>{createdAlbum.albumName}</strong> was created.
        </p>
        <UploadProgress
          summary={uploads.summary}
          pausedUntil={uploads.pausedUntil}
          onRetry={uploads.retryFailed}
        />
        <button
          type="button"
          className="btn-primary"
          disabled={!uploads.summary.finished}
          onClick={() => onCreated(createdAlbum)}
        >
          {uploads.summary.finished ? "Done" : "Uploading…"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="form-stack">
      <label className="field">
        Album name
        <input
          className="input"
          value={albumName}
          onChange={(e) => setAlbumName(e.target.value)}
          required
          maxLength={255}
        />
      </label>

      <fieldset className="form-stack rounded-lg border border-gray-200 p-4">
        <legend className="px-1 text-sm font-semibold text-gray-800">
          Location
        </legend>
        <label className="field">
          City
          <input
            className="input"
            value={city}
            onChange={(e) => editLocation(setCity, e.target.value)}
            maxLength={100}
          />
        </label>
        <label className="field">
          State or region <span className="hint">(optional)</span>
          <input
            className="input"
            value={region}
            onChange={(e) => editLocation(setRegion, e.target.value)}
            maxLength={100}
          />
        </label>
        <label className="field">
          Country
          <input
            className="input"
            value={country}
            onChange={(e) => editLocation(setCountry, e.target.value)}
            maxLength={100}
          />
        </label>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleSearch}
          disabled={!canSearch}
        >
          {searchMutation.isPending ? "Searching…" : "Search"}
        </button>

        {searchMutation.isError && (
          <p role="alert" className="alert-error">
            {errorMessage(searchMutation.error)}
          </p>
        )}

        {results && results.length === 0 && (
          <p className="text-sm text-gray-600">
            No places found. Check the spelling, or try adding a state or
            region.
          </p>
        )}

        {results && results.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-gray-800">
              Choose the right place:
            </p>
            <ul className="flex flex-col gap-2">
              {results.map((candidate) => (
                <li key={`${candidate.lat},${candidate.lang}`}>
                  <button
                    type="button"
                    onClick={() => setPicked(candidate)}
                    aria-pressed={picked === candidate}
                    className="flex w-full items-center justify-between gap-3 rounded-md border border-gray-300 px-3 py-2 text-left text-sm hover:bg-gray-50 aria-[pressed=true]:border-blue-600 aria-[pressed=true]:bg-blue-50 aria-[pressed=true]:ring-2 aria-[pressed=true]:ring-blue-500/30"
                  >
                    <span>{candidate.displayName}</span>
                    {picked === candidate && (
                      <span className="shrink-0 text-xs font-semibold text-blue-700">
                        Selected
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            <p className="hint">
              Search results &copy;{" "}
              <a
                className="link"
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
              >
                OpenStreetMap contributors
              </a>
            </p>
          </div>
        )}
      </fieldset>

      <ImageDropzone
        files={photos}
        skipped={skippedPhotos}
        onChange={(files, skipped) => {
          setPhotos(files);
          setSkippedPhotos(skipped);
          void suggestDatesFromPhotos(files);
        }}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold text-gray-800">
          Trip dates <span className="hint">(optional)</span>
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <label className="field">
            Start
            <input
              type="date"
              className="input"
              value={tripStart}
              onChange={(e) => editTripDates(setTripStart, e.target.value)}
              aria-invalid={tripDatesError !== null || serverDatesError}
            />
          </label>
          <label className="field">
            End
            <input
              type="date"
              className="input"
              value={tripEnd}
              min={tripStart || undefined}
              onChange={(e) => editTripDates(setTripEnd, e.target.value)}
              aria-invalid={tripDatesError !== null || serverDatesError}
            />
          </label>
        </div>
        {datesFromPhotos && (
          <p className="hint">
            Filled in from when your photos were taken. Change them if they're
            off.
          </p>
        )}
        {tripDatesError && (
          <p role="alert" className="alert-error">
            {tripDatesError}
          </p>
        )}
      </fieldset>

      {createMutation.isError && (
        <p role="alert" className="alert-error">
          {errorMessage(createMutation.error)}
        </p>
      )}

      <button type="submit" className="btn-primary" disabled={!canCreate}>
        {createMutation.isPending ? "Creating…" : "Create album"}
      </button>
      {!picked && (
        <p className="hint -mt-2 text-center">
          Search and choose a place to enable Create album.
        </p>
      )}
    </form>
  );
}
