"use client";

import Image from "next/image";

const SKYLINE_IMG_WIDTH = 2000;
const SKYLINE_IMG_HEIGHT = 1131;

interface CityLayerProps {
  readonly priority?: boolean;
}

/**
 * Decorative self-hosted skyline silhouette layered behind atmospheric smog haze.
 */
export function CityLayer({ priority = false }: CityLayerProps) {
  return (
    <div className="city" aria-hidden="true">
      <div className="city-layer__wrap">
        <Image
          src="/images/city.webp"
          alt=""
          width={SKYLINE_IMG_WIDTH}
          height={SKYLINE_IMG_HEIGHT}
          sizes="100vw"
          priority={priority}
        />
      </div>
      <i className="haze2" />
    </div>
  );
}
