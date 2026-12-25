"use client";

import { useState } from "react";
import Image from "next/image";

export function PortraitImage({
  src,
  alt,
  fallbackText,
  className = "object-cover",
}: {
  src: string;
  alt: string;
  fallbackText: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-neutral text-neutral-content p-4 text-center select-none">
        <span className="text-2xl font-extrabold tracking-widest text-primary">
          {fallbackText}
        </span>
        <span className="text-[10px] uppercase tracking-wider opacity-70 mt-1">
          ZCS Official Portrait
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        sizes="(max-width: 640px) 100vw, 176px"
        onError={() => setFailed(true)}
        className={className}
      />
    </div>
  );
}
