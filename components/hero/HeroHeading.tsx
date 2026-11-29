import { cssVars } from "@/lib/ui/cssVars";

const CHAR_DELAY_STEP_MS = 30;
const CHAR_DELAY_BASE_MS = 200;

const HEADING_WORDS = (() => {
  let charCounter = 0;
  return ["Breathe", "on", "a", "budget"].map((word) => ({
    word,
    chars: word.split("").map((char) => ({ char, index: charCounter++ })),
  }));
})();

interface HeroHeadingProps {
  readonly reducedMotion: boolean;
}

/** Staggered character-by-character hero display heading with word-level wrapping. */
export function HeroHeading({ reducedMotion }: HeroHeadingProps) {
  return (
    <h1 id="hero-heading" aria-label="Breathe on a budget">
      <span aria-hidden="true">
        {HEADING_WORDS.map(({ word, chars }, wordIndex) => (
          <span key={word}>
            <span className="hero-heading__word">
              {chars.map(({ char, index }) => {
                const delay = reducedMotion
                  ? 0
                  : index * CHAR_DELAY_STEP_MS + CHAR_DELAY_BASE_MS;
                return (
                  <span
                    key={index}
                    className="hero-heading__char"
                    style={cssVars({ "--char-delay": `${delay}ms` })}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
            {wordIndex < HEADING_WORDS.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </h1>
  );
}
