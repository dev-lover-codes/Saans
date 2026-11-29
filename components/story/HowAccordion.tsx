"use client";

import { useState } from "react";

interface Step {
  readonly num: string;
  readonly title: string;
  readonly body: string;
}

const STEPS: readonly Step[] = [
  {
    num: "01",
    title: "Read the air",
    body: "We fetch the hourly PM2.5 forecast for your city from Open-Meteo's free air-quality service. No account, no tracking.",
  },
  {
    num: "02",
    title: "Count what you breathe",
    body: "Dose = air quality × how fast you breathe × hours × how much outdoor air gets inside. Walking breathes about twice as much as resting, so timing matters.",
  },
  {
    num: "03",
    title: "Test one swap at a time",
    body: "Move the walk to a cleaner hour, shut windows at the peak, run a purifier, or wear a fitted mask. Each swap is compared with your normal day on its own, so savings are never double counted.",
  },
  {
    num: "04",
    title: "Explain it simply",
    body: "An AI writes a short, kind explanation for your family. It uses placeholders, and our server fills in the real numbers. If the AI is down, a built-in text is used instead.",
  },
];

/** Four-step accordion where only one row opens at a time. */
export function HowAccordion() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section className="how" id="how" aria-labelledby="how-heading">
      <div className="wrap">
        <div className="head reveal">
          <p className="eyebrow">02 · How it works</p>
          <h2 id="how-heading">Four steps. No black box.</h2>
          <p className="lede">
            The numbers come from a plain formula you can read. The AI only
            explains; it never invents a number.
          </p>
        </div>

        <div className="accordion reveal">
          {STEPS.map((step, index) => {
            const isOpen = openIndex === index;
            const btnId = `accordion-button-${index + 1}`;
            const panelId = `accordion-panel-${index + 1}`;
            return (
              <div
                key={step.num}
                className={`accordion__row${isOpen ? " accordion__row--open" : ""}`}
              >
                <button
                  type="button"
                  className="accordion__button"
                  id={btnId}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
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
          })}
        </div>
      </div>
    </section>
  );
}
