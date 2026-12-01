import { useMemo, useState } from "react";
import { api } from "../api";
import { findMatches, formatDate, isResolved, isType, parseAiResult } from "../utils/match";

function ScoreBar({ score }) {
  const tone = score >= 70 ? "high" : score >= 50 ? "mid" : "low";
  return (
    <div className="score-bar" aria-label={`Match score ${score} out of 100`}>
      <div className={`score-fill ${tone}`} style={{ width: `${score}%` }} />
      <span>{score}%</span>
    </div>
  );
}

export default function ItemModal({ item, items, user, onClose, onClaim, onNeedLogin }) {
  const [ai, setAi] = useState({});

  const matches = useMemo(() => findMatches(item, items), [item, items]);
  const resolved = isResolved(item);
  const lost = isType(item, "LOST");

  const hasPin = item.latitude != null && item.longitude != null;
  const mapLink = hasPin
    ? `https://www.google.com/maps?q=${item.latitude},${item.longitude}`
    : `https://www.google.com/maps/search/${encodeURIComponent(item.location || "")}`;

  async function compareWithAi(other) {
    if (!user) {
      onNeedLogin();
      return;
    }

    setAi((current) => ({ ...current, [other.id]: { busy: true } }));

    const describe = (entry) =>
      `Name: ${entry.itemName}\nCategory: ${entry.category}\nDescription: ${entry.description}\nLocation: ${entry.location}\nDate: ${entry.dateReported}`;

    try {
      const data = await api.post("/matches/suggest", {
        lostDescription: describe(lost ? item : other),
        foundDescription: describe(lost ? other : item),
      });
      setAi((current) => ({ ...current, [other.id]: parseAiResult(data.result) }));
    } catch (err) {
      setAi((current) => ({ ...current, [other.id]: { error: err.message } }));
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="claim-modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <button className="modal-close" type="button" aria-label="Close details" onClick={onClose}>
          ×
        </button>

        {item.imageUrl && (
          <div className="detail-image">
            <img src={item.imageUrl} alt={item.itemName} />
          </div>
        )}

        <div className="detail-badges">
          <span className={lost ? "item-badge lost inline" : "item-badge found inline"}>
            {item.itemType}
          </span>
          {resolved && <span className="status-pill approved">Returned</span>}
        </div>

        <h2 id="detail-title">{item.itemName}</h2>
        <p className="detail-description">{item.description}</p>

        <dl className="detail-facts">
          <div>
            <dt>Category</dt>
            <dd>{item.category || "Other"}</dd>
          </div>
          <div>
            <dt>Reported</dt>
            <dd>{formatDate(item.dateReported)}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>
              {item.location || "Not provided"}
              {(hasPin || item.location) && (
                <>
                  {" · "}
                  <a href={mapLink} target="_blank" rel="noreferrer">
                    Open map
                  </a>
                </>
              )}
            </dd>
          </div>
        </dl>

        <button
          className="button button-primary submit-button"
          type="button"
          disabled={resolved}
          onClick={() => onClaim(item)}
        >
          {resolved ? "Already returned" : lost ? "I found this item" : "Claim this item"}
        </button>

        {!resolved && (
          <div className="match-section">
            <h3>Possible {lost ? "found" : "lost"} matches</h3>

            {matches.length === 0 ? (
              <p className="field-hint">
                No close matches yet. Check back soon: new reports are compared automatically.
              </p>
            ) : (
              <ul className="match-list">
                {matches.map(({ item: other, score }) => {
                  const result = ai[other.id];
                  return (
                    <li key={other.id} className="match-row">
                      <div className="match-top">
                        <strong>{other.itemName}</strong>
                        <small>
                          {other.location || "Unknown place"} · {formatDate(other.dateReported)}
                        </small>
                      </div>
                      <ScoreBar score={score} />

                      {result?.error && <p className="error-message">{result.error}</p>}

                      {result && !result.busy && !result.error && (
                        <div className="ai-match-result" role="status">
                          <strong>
                            AI says{result.score != null ? `: ${result.score}% likely` : ""}
                          </strong>
                          <p>{result.reason}</p>
                        </div>
                      )}

                      <button
                        className="text-button"
                        type="button"
                        onClick={() => compareWithAi(other)}
                        disabled={result?.busy}
                      >
                        {result?.busy ? "Asking AI…" : "Compare with AI"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
