const CHAR_DELAY_STEP_MS = 30;
const CHAR_DELAY_BASE_MS = 200;

const HEADING_WORDS = (() => {
  let idx = 0;
  return ["Breathe", "on", "a", "budget"].map((word) => ({
    word,
    chars: word.split("").map((ch) => ({ ch, index: idx++ })),
  }));
})();

interface HeroHeadingProps {
  readonly reducedMotion: boolean;
}

/** Staggered character-by-character hero display heading with word-level wrapping. */
export function HeroHeading({ reducedMotion }: HeroHeadingProps) {
  return (
    <h1 id="h1" aria-label="Breathe on a budget">
      <span aria-hidden="true">
        {HEADING_WORDS.map(({ word, chars }, wi) => (
          <span key={word}>
            <span style={{ whiteSpace: "nowrap", display: "inline-block" }}>
              {chars.map(({ ch, index }) => {
                const delay = reducedMotion
                  ? 0
                  : index * CHAR_DELAY_STEP_MS + CHAR_DELAY_BASE_MS;
                return (
                  <span
                    key={index}
                    className="ch"
                    style={{ animationDelay: `${delay}ms` }}
                  >
                    {ch}
                  </span>
                );
              })}
            </span>
            {wi < HEADING_WORDS.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </h1>
  );
}
