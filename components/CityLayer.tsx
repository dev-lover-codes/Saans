"use client";

import { useState } from "react";

const BASE_CITY_URL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063252_b9f2fecf-9be0-485f-842f-3aa6bbc251f2.png&q=85";

/**
 * Decorative skyline layer with transparent sky.
 * If the external host ever fails, hides gracefully so sky + fog still render cleanly.
 */
export function CityLayer() {
  const [failed, setFailed] = useState(false);

  return (
    <div className="city" aria-hidden="true">
      {!failed && (
        <div className="cw">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            decoding="async"
            src={`${BASE_CITY_URL}&w=2000`}
            srcSet={`${BASE_CITY_URL}&w=1200 1200w, ${BASE_CITY_URL}&w=2000 2000w`}
            sizes="100vw"
            width={2000}
            height={1131}
            onError={() => setFailed(true)}
          />
        </div>
      )}
      <i className="haze2" />
    </div>
  );
}
