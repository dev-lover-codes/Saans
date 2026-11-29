/** Three dark glass-accented benefit cards explaining Saans principles. */
export function Benefits() {
  return (
    <section className="benefits" aria-labelledby="benefits-heading">
      <div className="wrap">
        <div className="head reveal">
          <p className="eyebrow">05 · Why families use it</p>
          <h2 id="benefits-heading">Made for real homes.</h2>
        </div>

        <div className="bgrid">
          <article className="benefit-card benefit-card--rust reveal">
            <h3>Honest numbers</h3>
            <p>
              Every saving shows a range (±25%) and the assumptions behind it.
              If we are unsure, we say so.
            </p>
          </article>
          <article className="benefit-card benefit-card--sky reveal">
            <h3>Fits your day</h3>
            <p>
              School run, market trip, evening walk. Tell Saans your routine and
              it plans around the cleanest hours.
            </p>
          </article>
          <article className="benefit-card benefit-card--leaf reveal">
            <h3>Low-cost first</h3>
            <p>
              Closing a window at the right hour is free. Saans shows free swaps
              before anything you need to buy.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
