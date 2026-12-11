//Mirror the backend rules so bad file are caught before upload
export const ACCEPTED_TYPES = ["image/jpeg", "image/png"];
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export type SkipReason = "type" | "size";

export interface SkippedFile {
  file: File;
  reason: SkipReason;
}

export function checkFiles(files: File[]): {
  accepted: File[];
  skipped: SkippedFile[];
} {
  const accepted: File[] = [];
  const skipped: SkippedFile[] = [];
  for (const file of files) {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      skipped.push({ file, reason: "type" });
    } else if (file.size > MAX_FILE_BYTES) {
      skipped.push({ file, reason: "size" });
    } else {
      accepted.push(file);
    }
  }
  return { accepted, skipped };
}
