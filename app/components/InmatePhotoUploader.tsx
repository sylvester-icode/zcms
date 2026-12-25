"use client";

import { useState } from "react";
import Image from "next/image";

export function InmatePhotoUploader({
  initialUrl = "",
  label = "Inmate Mugshot / Identification Photo",
}: {
  initialUrl?: string | null;
  label?: string;
}) {
  const [imageUrl, setImageUrl] = useState<string>(initialUrl || "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setUploading(true);

    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/upload/inmate-photo", {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed.");
      } else {
        setImageUrl(data.url);
      }
    } catch {
      setError("Network error while uploading photo.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-lg bg-base-200/60 border border-base-300">
      <input type="hidden" name="imageUrl" value={imageUrl} />

      {/* Preview Box */}
      <div className="relative w-24 h-28 rounded-lg overflow-hidden bg-base-300 border border-base-content/20 shrink-0 flex items-center justify-center">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt="Inmate Mugshot"
            fill
            unoptimized
            sizes="96px"
            className="object-cover"
          />
        ) : (
          <span className="text-[10px] uppercase tracking-wider opacity-60 text-center px-2">
            No Photo
          </span>
        )}
      </div>

      {/* File / Camera Input */}
      <div className="space-y-2 flex-1">
        <div className="text-xs font-semibold">{label}</div>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="user"
          disabled={uploading}
          onChange={handleFileChange}
          className="file-input file-input-bordered file-input-xs w-full max-w-xs"
        />
        <p className="text-[11px] opacity-60">
          JPG, PNG, or WebP (max 5 MB). On tablets/phones, opens camera directly.
        </p>
        {uploading && (
          <p className="text-xs text-primary font-medium">Uploading photo...</p>
        )}
        {error && <p className="text-xs text-error font-medium">{error}</p>}
      </div>
    </div>
  );
}
