import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { formatDate, isResolved, isType } from "../utils/match";

const STEPS = ["Sent", "In review", "Decision"];

function Stepper({ status }) {
  const value = String(status || "PENDING").toUpperCase();
  const reached = value === "PENDING" ? 2 : 3;

  return (
    <ol className={`stepper ${value.toLowerCase()}`} aria-label={`Claim status: ${value}`}>
      {STEPS.map((label, index) => (
        <li key={label} className={index < reached ? "done" : ""}>
          <span />
          {index === 2 && value !== "PENDING" ? (value === "APPROVED" ? "Approved" : "Rejected") : label}
        </li>
      ))}
    </ol>
  );
}

export default function Dashboard({ user, onChanged, notify }) {
  const [tab, setTab] = useState("reports");
  const [reports, setReports] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mine, myClaims] = await Promise.all([
        api.get("/items/mine"),
        api.get("/claims/mine"),
      ]);
      setReports(Array.isArray(mine) ? mine : []);
      setClaims(Array.isArray(myClaims) ? myClaims : []);
    } catch (err) {
      notify("error", err.message);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleReturned(item) {
    try {
      await api.put(
        `/items/${item.id}/status?status=${isResolved(item) ? "OPEN" : "RESOLVED"}`,
      );
      notify("success", isResolved(item) ? "Report reopened." : "Marked as returned. 🎉");
      await load();
      onChanged();
    } catch (err) {
      notify("error", err.message);
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.itemName}"? Claims on it will be removed too.`)) return;
    try {
      await api.del(`/items/${item.id}`);
      notify("success", "Report deleted.");
      await load();
      onChanged();
    } catch (err) {
      notify("error", err.message);
    }
  }

  const open = reports.filter((item) => !isResolved(item)).length;
  const returned = reports.length - open;
  const pending = claims.filter((claim) => claim.status === "PENDING").length;

  return (
    <section className="dash section">
      <div className="dash-head">
        <div>
          <p className="eyebrow">Your dashboard</p>
          <h2>Hi, {user.fullName.split(" ")[0]} 👋</h2>
          <p className="field-hint">{user.email}</p>
        </div>
        <a className="button button-primary" href="#report">
          + New report
        </a>
      </div>

      <div className="dash-tiles">
        <div className="dash-tile"><strong>{reports.length}</strong><span>My reports</span></div>
        <div className="dash-tile"><strong>{open}</strong><span>Still open</span></div>
        <div className="dash-tile"><strong>{returned}</strong><span>Returned</span></div>
        <div className="dash-tile"><strong>{pending}</strong><span>Claims waiting</span></div>
      </div>

      <div className="dash-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "reports"} className={tab === "reports" ? "active" : ""} onClick={() => setTab("reports")}>
          My reports ({reports.length})
        </button>
        <button type="button" role="tab" aria-selected={tab === "claims"} className={tab === "claims" ? "active" : ""} onClick={() => setTab("claims")}>
          My claims ({claims.length})
        </button>
      </div>

      {loading ? (
        <div className="empty-state"><h3>Loading…</h3></div>
      ) : tab === "reports" ? (
        reports.length === 0 ? (
          <div className="empty-state">
            <h3>No reports yet</h3>
            <p>Lost or found something? Add your first report.</p>
            <a className="button button-primary" href="#report">Report an item</a>
          </div>
        ) : (
          <ul className="row-list">
            {reports.map((item) => (
              <li className="row-card" key={item.id}>
                <div className="row-thumb">
                  {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <span aria-hidden="true">◇</span>}
                </div>
                <div className="row-main">
                  <strong>{item.itemName}</strong>
                  <small>
                    {item.category || "Other"} · {formatDate(item.dateReported)} · {item.location || "No location"}
                  </small>
                  <div className="row-tags">
                    <span className={isType(item, "FOUND") ? "item-badge found inline" : "item-badge lost inline"}>{item.itemType}</span>
                    <span className={`status-pill ${isResolved(item) ? "approved" : "pending"}`}>
                      {isResolved(item) ? "Returned" : "Open"}
                    </span>
                  </div>
                </div>
                <div className="row-actions">
                  <button className="button button-secondary" type="button" onClick={() => toggleReturned(item)}>
                    {isResolved(item) ? "Reopen" : "Mark returned"}
                  </button>
                  <button className="text-button danger" type="button" onClick={() => remove(item)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : claims.length === 0 ? (
        <div className="empty-state">
          <h3>No claims yet</h3>
          <p>When you claim an item from the browse page, you can track it here.</p>
          <a className="button button-primary" href="#browse">Browse items</a>
        </div>
      ) : (
        <ul className="row-list">
          {claims.map((claim) => (
            <li className="row-card claim-row" key={claim.id}>
              <div className="row-main">
                <strong>{claim.itemName || `Item #${claim.itemId}`}</strong>
                <small>Sent {formatDate(claim.claimDate)}</small>
                <p className="row-message">“{claim.message}”</p>
              </div>
              <Stepper status={claim.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
