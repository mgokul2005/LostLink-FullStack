import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { formatDate, isResolved, isType } from "../utils/match";

export default function AdminPanel({ onChanged, notify }) {
  const [tab, setTab] = useState("claims");
  const [claims, setClaims] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState("PENDING");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [claimData, itemData] = await Promise.all([api.get("/claims"), api.get("/items")]);
      setClaims(Array.isArray(claimData) ? claimData : []);
      setItems(Array.isArray(itemData) ? itemData : []);
    } catch (err) {
      notify("error", err.message);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(claim, status) {
    setBusyId(claim.id);
    try {
      await api.put(`/claims/${claim.id}/status?status=${status}`);
      notify(
        "success",
        status === "APPROVED"
          ? "Claim approved. The item is marked as returned."
          : "Claim updated.",
      );
      await load();
      onChanged();
    } catch (err) {
      notify("error", err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function removeClaim(claim) {
    if (!window.confirm("Delete this claim?")) return;
    try {
      await api.del(`/claims/${claim.id}`);
      notify("success", "Claim deleted.");
      await load();
    } catch (err) {
      notify("error", err.message);
    }
  }

  async function removeItem(item) {
    if (!window.confirm(`Delete "${item.itemName}" and its claims?`)) return;
    try {
      await api.del(`/items/${item.id}`);
      notify("success", "Item deleted.");
      await load();
      onChanged();
    } catch (err) {
      notify("error", err.message);
    }
  }

  const count = (status) => claims.filter((claim) => claim.status === status).length;
  const shownClaims = filter === "ALL" ? claims : claims.filter((claim) => claim.status === filter);

  return (
    <section className="dash section">
      <div className="dash-head">
        <div>
          <p className="eyebrow">Admin dashboard</p>
          <h2>Moderate claims &amp; reports</h2>
          <p className="field-hint">Approving a claim marks the item returned and emails the claimant (when email is configured).</p>
        </div>
        <button className="button button-secondary" type="button" onClick={load} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="dash-tiles">
        <div className="dash-tile"><strong>{items.length}</strong><span>Total reports</span></div>
        <div className="dash-tile"><strong>{items.filter((item) => isResolved(item)).length}</strong><span>Returned</span></div>
        <div className="dash-tile"><strong>{count("PENDING")}</strong><span>Pending claims</span></div>
        <div className="dash-tile"><strong>{count("APPROVED")}</strong><span>Approved</span></div>
      </div>

      <div className="dash-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "claims"} className={tab === "claims" ? "active" : ""} onClick={() => setTab("claims")}>
          Claims ({claims.length})
        </button>
        <button type="button" role="tab" aria-selected={tab === "items"} className={tab === "items" ? "active" : ""} onClick={() => setTab("items")}>
          All reports ({items.length})
        </button>
      </div>

      {loading ? (
        <div className="empty-state"><h3>Loading…</h3></div>
      ) : tab === "claims" ? (
        <>
          <div className="filter-buttons admin-filters" aria-label="Filter claims">
            {["PENDING", "APPROVED", "REJECTED", "ALL"].map((value) => (
              <button key={value} type="button" className={filter === value ? "filter active" : "filter"} onClick={() => setFilter(value)}>
                {value === "ALL" ? "All" : value.charAt(0) + value.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {shownClaims.length === 0 ? (
            <div className="empty-state"><h3>Nothing here</h3><p>No claims match this filter.</p></div>
          ) : (
            <ul className="row-list">
              {shownClaims.map((claim) => (
                <li className="row-card claim-row" key={claim.id}>
                  <div className="row-main">
                    <strong>{claim.itemName || `Item #${claim.itemId}`}</strong>
                    <small>
                      {claim.claimantName} · <a href={`mailto:${claim.claimantEmail}`}>{claim.claimantEmail}</a> · {formatDate(claim.claimDate)}
                    </small>
                    <p className="row-message">“{claim.message}”</p>
                  </div>
                  <div className="row-actions">
                    <span className={`status-pill ${String(claim.status).toLowerCase()}`}>{claim.status}</span>
                    {claim.status === "PENDING" && (
                      <>
                        <button className="button button-primary" type="button" disabled={busyId === claim.id} onClick={() => decide(claim, "APPROVED")}>
                          Approve
                        </button>
                        <button className="button button-secondary" type="button" disabled={busyId === claim.id} onClick={() => decide(claim, "REJECTED")}>
                          Reject
                        </button>
                      </>
                    )}
                    <button className="text-button danger" type="button" onClick={() => removeClaim(claim)}>
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <ul className="row-list">
          {items.map((item) => (
            <li className="row-card" key={item.id}>
              <div className="row-thumb">
                {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <span aria-hidden="true">◇</span>}
              </div>
              <div className="row-main">
                <strong>{item.itemName}</strong>
                <small>
                  {item.category || "Other"} · {formatDate(item.dateReported)}
                </small>
                <div className="row-tags">
                  <span className={isType(item, "FOUND") ? "item-badge found inline" : "item-badge lost inline"}>{item.itemType}</span>
                  <span className={`status-pill ${isResolved(item) ? "approved" : "pending"}`}>{isResolved(item) ? "Returned" : "Open"}</span>
                </div>
              </div>
              <div className="row-actions">
                <button className="text-button danger" type="button" onClick={() => removeItem(item)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
