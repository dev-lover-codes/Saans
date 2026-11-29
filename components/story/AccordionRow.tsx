"use client";

/** Descriptor for a single expandable methodology step. */
export interface AccordionStep {
  readonly num: string;
  readonly title: string;
  readonly body: string;
}

interface AccordionRowProps {
  readonly step: AccordionStep;
  readonly index: number;
  readonly isOpen: boolean;
  readonly onToggle: () => void;
}

/** Single accessible accordion row displaying a numbered Saans method step. */
export function AccordionRow({
  step,
  index,
  isOpen,
  onToggle,
}: AccordionRowProps) {
  const btnId = `accordion-button-${index + 1}`;
  const panelId = `accordion-panel-${index + 1}`;

  return (
    <div className={`accordion__row${isOpen ? " accordion__row--open" : ""}`}>
      <button
        type="button"
        className="accordion__button"
        id={btnId}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="accordion__number">{step.num}</span>
        <span className="accordion__title">{step.title}</span>
      </button>
      <div
        className="accordion__panel"
        id={panelId}
        role="region"
        aria-labelledby={btnId}
      >
        <div>
          <p>{step.body}</p>
        </div>
      </div>
    </div>
  );
}
