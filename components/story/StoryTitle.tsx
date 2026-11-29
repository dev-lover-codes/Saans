import { formatRange } from "@/lib/model/swaps";

interface StoryTitleProps {
  readonly topSaved: number;
}

/** Frosted glass section title overlay inside the sticky swap scroll story. */
export function StoryTitle({ topSaved }: StoryTitleProps) {
  return (
    <div className="story-title">
      <p className="eyebrow">03 · Small swaps</p>
      <h2 id="story-heading">
        Four small swaps. The biggest saves <span>{formatRange(topSaved)}</span>{" "}
        µg a day.
      </h2>
    </div>
  );
}
