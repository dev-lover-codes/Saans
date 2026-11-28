"use client";

import Image from "next/image";

interface CityLayerProps {
  readonly priority?: boolean;
}

/**
 * Decorative self-hosted skyline silhouette layered behind atmospheric smog haze.
 */
export function CityLayer({ priority = false }: CityLayerProps) {
  return (
    <div className="city" aria-hidden="true">
      <div className="cw">
        <Image
          src="/images/city.webp"
          alt=""
          width={2000}
          height={1131}
          sizes="100vw"
          priority={priority}
        />
      </div>
      <i className="haze2" />
    </div>
  );
}
