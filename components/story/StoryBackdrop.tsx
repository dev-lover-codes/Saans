import { CityLayer } from "@/components/hero/CityLayer";

/** Layered sun, drifting haze, bird silhouettes, and skyline inside {@link SwapStory}. */
export function StoryBackdrop() {
  return (
    <>
      <div className="sun" aria-hidden="true" />
      <div className="haze" aria-hidden="true" />
      <div className="haze haze--high" aria-hidden="true" />
      <svg
        className="birds"
        viewBox="0 0 400 40"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M40 20q8-10 16 0q8-10 16 0" />
        <path d="M150 10q6-8 12 0q6-8 12 0" />
        <path d="M290 24q7-9 14 0q7-9 14 0" />
      </svg>
      <CityLayer />
    </>
  );
}
