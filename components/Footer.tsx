import { ASSUMPTION_NOTES } from "@/lib/model/constants";

/** Site footer displaying credits, model assumptions from constants.ts, and medical disclaimer. */
export function Footer() {
  return (
    <footer role="contentinfo">
      <div className="wrap fgrid">
        <div>
          <svg
            className="ring"
            viewBox="0 0 54 54"
            fill="none"
            stroke="#ffc58a"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="27" cy="27" r="22" />
            <circle cx="27" cy="27" r="14" strokeDasharray="4 5" />
            <circle cx="27" cy="27" r="5" fill="#ffc58a" />
          </svg>
          <p>
            <strong
              style={{
                color: "#f6efe4",
                fontFamily: "Georgia, serif",
                fontSize: "20px",
              }}
            >
              Saans
            </strong>
            <br />
            Your Breath Budget for smoggy days.
          </p>
          <p style={{ marginTop: "12px" }}>
            <a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a>{" "}
            (CC BY 4.0). Real-time station AQI via{" "}
            <a href="https://waqi.info/">World Air Quality Index Project</a>.
          </p>
        </div>

        <div>
          <h5>Assumptions</h5>
          <ul>
            {ASSUMPTION_NOTES.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>

        <div>
          <h5>Please note</h5>
          <p>
            Education only. Not medical advice. Saans does not diagnose or treat
            anything. If someone has trouble breathing, call a doctor or local
            emergency number.
          </p>
        </div>
      </div>
    </footer>
  );
}
