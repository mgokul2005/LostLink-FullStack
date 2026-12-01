import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";
import "./extras.css";

import { api, clearToken, getToken } from "./api";
import { formatDate, isResolved, isType } from "./utils/match";
import LocationPicker from "./components/LocationPicker";
import ImageUpload from "./components/ImageUpload";
import AuthModal from "./components/AuthModal";
import ItemModal from "./components/ItemModal";
import Dashboard from "./components/Dashboard";
import AdminPanel from "./components/AdminPanel";

const PAGE_SIZE = 9;
const CATEGORIES = ["Electronics", "Bags", "Clothing", "Documents", "Keys", "Jewellery", "Other"];

const today = () => new Date().toISOString().slice(0, 10);

const readView = () => {
  const hash = window.location.hash.replace("#", "");
  return hash === "dashboard" || hash === "admin" ? hash : "home";
};

const EMPTY_FORM = {
  itemName: "",
  description: "",
  category: "",
  location: "",
  dateReported: today(),
  itemType: "LOST",
  imageUrl: "",
};

function App() {
  const [items, setItems] = useState([]);
  const [itemForm, setItemForm] = useState(EMPTY_FORM);
  const [coordinates, setCoordinates] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [activeType, setActiveType] = useState("ALL");
  const [lostMatchId, setLostMatchId] = useState("");
  const [foundMatchId, setFoundMatchId] = useState("");
  const [matchResult, setMatchResult] = useState("");
  const [matchError, setMatchError] = useState("");
  const [matching, setMatching] = useState(false);

  const [claimItem, setClaimItem] = useState(null);
  const [claimForm, setClaimForm] = useState({
    claimantName: "",
    claimantEmail: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(!getToken());
  const [authMode, setAuthMode] = useState(null);
  const [view, setView] = useState(readView);
  const [menuOpen, setMenuOpen] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [stats, setStats] = useState(null);
  const [toast, setToast] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("NEWEST");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [locating, setLocating] = useState(false);

  const notify = useCallback((type, message) => {
    setToast({ type, message, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const updateItemForm = (event) => {
    const { name, value } = event.target;
    setItemForm((current) => ({ ...current, [name]: value }));
  };

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [data, statData] = await Promise.all([
        api.get("/items"),
        api.get("/items/stats").catch(() => null),
      ]);
      setItems(Array.isArray(data) ? data : []);
      setStats(statData);
    } catch (err) {
      setError(err.message || "Unable to load items.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadItems, 0);
    return () => window.clearTimeout(timer);
  }, [loadItems]);

  // restore the session from the saved token
  useEffect(() => {
    if (!getToken()) return;
    api
      .get("/auth/me")
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setAuthChecked(true));
  }, []);

  // token expired or rejected somewhere in the app
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      notify("error", "Your session expired. Please log in again.");
    };
    window.addEventListener("lostlink:unauthorized", onExpired);
    return () => window.removeEventListener("lostlink:unauthorized", onExpired);
  }, [notify]);

  // simple hash routing: #dashboard and #admin are pages, the rest scroll the home page
  useEffect(() => {
    const onHash = () => {
      setView(readView());
      setMenuOpen(false);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (view !== "home") {
      window.scrollTo({ top: 0 });
      return;
    }
    const id = window.location.hash.replace("#", "");
    if (id) window.requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
  }, [view]);

  // Escape closes any open dialog
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setAuthMode(null);
      setDetailItem(null);
      setClaimItem(null);
      setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const logout = () => {
    clearToken();
    setUser(null);
    setMenuOpen(false);
    if (window.location.hash === "#dashboard" || window.location.hash === "#admin") {
      window.location.hash = "home";
    }
    notify("success", "You have been logged out.");
  };

  const handleAuthed = (loggedIn) => {
    setUser(loggedIn);
    setAuthMode(null);
    notify("success", `Welcome, ${loggedIn.fullName.split(" ")[0]}!`);
  };

  const visibleItems = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    const filtered = items.filter((item) => {
      const matchesType =
        activeType === "ALL"
          ? true
          : activeType === "RETURNED"
            ? isResolved(item)
            : isType(item, activeType) && !isResolved(item);

      const matchesCategory =
        categoryFilter === "ALL" || (item.category || "Other") === categoryFilter;

      const searchableText = [
        item.itemName,
        item.description,
        item.category,
        item.location,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        matchesType && matchesCategory && (!keyword || searchableText.includes(keyword))
      );
    });

    const sorted = [...filtered];
    if (sortBy === "OLDEST") sorted.sort((a, b) => a.id - b.id);
    else if (sortBy === "NAME") sorted.sort((a, b) => String(a.itemName).localeCompare(String(b.itemName)));
    else sorted.sort((a, b) => b.id - a.id);
    return sorted;
  }, [items, searchTerm, activeType, categoryFilter, sortBy]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, activeType, categoryFilter, sortBy]);

  const lostItems = useMemo(
    () => items.filter((item) => isType(item, "LOST") && !isResolved(item)),
    [items],
  );
  const foundItems = useMemo(
    () => items.filter((item) => isType(item, "FOUND") && !isResolved(item)),
    [items],
  );
  const selectedLostItem =
    lostItems.find((item) => String(item.id) === lostMatchId) || lostItems[0];
  const selectedFoundItem =
    foundItems.find((item) => String(item.id) === foundMatchId) || foundItems[0];

  const handleMatchSubmit = async (event) => {
    event.preventDefault();
    setMatchError("");
    setMatchResult("");

    if (!user) {
      setAuthMode("login");
      return;
    }

    if (!selectedLostItem || !selectedFoundItem) {
      setMatchError("Add at least one lost report and one found report to compare.");
      return;
    }

    const describeItem = (item) =>
      [
        `Name: ${item.itemName || "Not provided"}`,
        `Category: ${item.category || "Not provided"}`,
        `Description: ${item.description || "Not provided"}`,
        `Location: ${item.location || "Not provided"}`,
        `Date: ${item.dateReported || "Not provided"}`,
      ].join("\n");

    setMatching(true);

    try {
      const data = await api.post("/matches/suggest", {
        lostDescription: describeItem(selectedLostItem),
        foundDescription: describeItem(selectedFoundItem),
      });

      if (!data.result) {
        throw new Error("The AI service did not return a match result.");
      }

      setMatchResult(data.result);
    } catch (err) {
      setMatchError(err.message || "Unable to compare these reports.");
    } finally {
      setMatching(false);
    }
  };

  const handleReportSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!itemForm.itemName.trim() || !itemForm.description.trim()) {
      setError("Please enter the item name and description.");
      return;
    }

    if (!user) {
      setAuthMode("login");
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/items", {
        ...itemForm,
        latitude: coordinates?.latitude ?? null,
        longitude: coordinates?.longitude ?? null,
      });

      setItemForm({ ...EMPTY_FORM, dateReported: today() });
      setCoordinates(null);
      notify("success", "Your report was submitted. Thank you for helping!");
      await loadItems();
    } catch (err) {
      setError(err.message || "Unable to submit the report.");
    } finally {
      setSubmitting(false);
    }
  };

  const openClaimForm = (item) => {
    if (!user) {
      setAuthMode("login");
      return;
    }

    setDetailItem(null);
    setClaimItem(item);
    setClaimForm({
      claimantName: user.fullName,
      claimantEmail: user.email,
      message: "",
    });
    setError("");
  };

  const closeClaimForm = () => {
    setClaimItem(null);
  };

  const updateClaimForm = (event) => {
    const { name, value } = event.target;
    setClaimForm((current) => ({ ...current, [name]: value }));
  };

  const handleClaimSubmit = async (event) => {
    event.preventDefault();

    if (!claimItem) return;

    setClaimSubmitting(true);
    setError("");

    try {
      await api.post("/claims", {
        itemId: claimItem.id,
        claimantName: claimForm.claimantName,
        message: claimForm.message,
      });

      closeClaimForm();
      notify("success", "Claim sent. Track it from your dashboard.");
    } catch (err) {
      notify("error", err.message || "Unable to submit the claim.");
    } finally {
      setClaimSubmitting(false);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      notify("error", "Your browser does not support location.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const selected = { latitude: coords.latitude, longitude: coords.longitude };
        setCoordinates(selected);
        setItemForm((current) => ({
          ...current,
          location:
            current.location || `Near ${selected.latitude.toFixed(4)}, ${selected.longitude.toFixed(4)}`,
        }));
        setLocating(false);
      },
      () => {
        setLocating(false);
        notify("error", "Could not get your location. Allow location access or pick on the map.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const isAdmin = user?.role === "ADMIN";

  return (
    <div className="app">
      <header className="site-header">
        <a className="brand" href="#home" aria-label="LostLink home">
          <span className="brand-mark">L</span>
          <span>LostLink</span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          <a href="#browse">Browse items</a>
          <a href="#report">Report an item</a>
          {user && <a href="#dashboard">Dashboard</a>}
          {isAdmin && <a href="#admin">Admin</a>}
        </nav>

        <div className="header-actions">
          {user ? (
            <>
              <a className="user-chip" href="#dashboard" title={user.email}>
                <span className="avatar">{user.fullName.charAt(0).toUpperCase()}</span>
                <span className="user-name">{user.fullName.split(" ")[0]}</span>
              </a>
              <button className="header-button" type="button" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <button className="header-button" type="button" onClick={() => setAuthMode("login")}>
                Log in
              </button>
              <button className="header-button solid" type="button" onClick={() => setAuthMode("register")}>
                Sign up
              </button>
            </>
          )}

          <button
            className="nav-toggle"
            type="button"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>

        {menuOpen && (
          <div className="mobile-menu" onClick={() => setMenuOpen(false)}>
            <a href="#browse">Browse items</a>
            <a href="#report">Report an item</a>
            {user && <a href="#dashboard">My dashboard</a>}
            {isAdmin && <a href="#admin">Admin dashboard</a>}
            {user ? (
              <button type="button" onClick={logout}>Log out</button>
            ) : (
              <>
                <button type="button" onClick={() => setAuthMode("login")}>Log in</button>
                <button type="button" onClick={() => setAuthMode("register")}>Sign up</button>
              </>
            )}
          </div>
        )}
      </header>

      <main>
        {view === "dashboard" ? (
          !authChecked ? (
            <div className="empty-state view-wrap"><h3>Loading…</h3></div>
          ) : user ? (
            <Dashboard user={user} onChanged={loadItems} notify={notify} />
          ) : (
            <div className="empty-state view-wrap">
              <h3>Log in to see your dashboard</h3>
              <p>Track your reports and claims in one place.</p>
              <button className="button button-primary" type="button" onClick={() => setAuthMode("login")}>Log in</button>
            </div>
          )
        ) : view === "admin" ? (
          !authChecked ? (
            <div className="empty-state view-wrap"><h3>Loading…</h3></div>
          ) : isAdmin ? (
            <AdminPanel onChanged={loadItems} notify={notify} />
          ) : (
            <div className="empty-state view-wrap">
              <h3>Admins only</h3>
              <p>{user ? "Your account does not have admin access." : "Log in with an admin account to continue."}</p>
              {!user && (
                <button className="button button-primary" type="button" onClick={() => setAuthMode("login")}>Log in</button>
              )}
            </div>
          )
        ) : (
          <>
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="eyebrow">A community that helps</p>
            <h1>
              Lost something?
              <br />
              <span>Let’s bring it home.</span>
            </h1>
            <p className="hero-description">
              Report lost belongings, share found items, and help your
              community reconnect people with the things they value.
            </p>

            <div className="hero-actions">
              <a className="button button-primary" href="#browse">
                Browse items
              </a>
              <a className="button button-secondary" href="#report">
                Report an item
              </a>
            </div>

            <div className="hero-stats">
              <div>
                <strong>{stats ? stats.total : items.length}</strong>
                <span>Community reports</span>
              </div>
              <div>
                <strong>{stats ? stats.resolved : items.filter((item) => isResolved(item)).length}</strong>
                <span>Items returned</span>
              </div>
              <div>
                <strong>{stats ? stats.total - stats.resolved : items.filter((item) => !isResolved(item)).length}</strong>
                <span>Still searching</span>
              </div>
            </div>
          </div>

          <div className="hero-card" aria-label="LostLink community message">
            <div className="hero-card-icon">⌕</div>
            <p className="hero-card-label">Small things matter</p>
            <h2>Someone may be looking for what you found.</h2>
            <p>
              A simple report can help return a meaningful belonging to its
              owner.
            </p>
            <a href="#report">Share a found item <span aria-hidden="true">→</span></a>
          </div>
        </section>

        <section className="browse-section section" id="browse">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Community listings</p>
              <h2>Browse lost and found items</h2>
              <p>Search reports shared by people in your community.</p>
            </div>
            <button
              className="button button-secondary refresh-button"
              type="button"
              onClick={loadItems}
              disabled={loading}
            >
              {loading ? "Refreshing…" : "Refresh"}
            </button>
          </div>

          <div className="browse-controls">
            <label className="search-box">
              <span className="sr-only">Search items</span>
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Search by item, category, or location"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>

            <div className="filter-buttons" aria-label="Filter item type">
              {["ALL", "LOST", "FOUND", "RETURNED"].map((type) => (
                <button
                  key={type}
                  type="button"
                  className={activeType === type ? "filter active" : "filter"}
                  onClick={() => setActiveType(type)}
                >
                  {type === "ALL" ? "All items" : type === "RETURNED" ? "Returned" : type.charAt(0) + type.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="browse-extras">
            <label className="form-field">
              <span>Category</span>
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option value="ALL">All categories</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Sort by</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="NEWEST">Newest first</option>
                <option value="OLDEST">Oldest first</option>
                <option value="NAME">Name A–Z</option>
              </select>
            </label>
            <p className="result-count" aria-live="polite">
              {visibleItems.length} {visibleItems.length === 1 ? "report" : "reports"}
            </p>
          </div>

          <form className="ai-match-panel" onSubmit={handleMatchSubmit}>
            <div>
              <p className="eyebrow">AI-assisted search</p>
              <h3>Check whether a lost and found report could match</h3>
              <p>Select two reports and AI will explain how closely they may match.</p>
            </div>
            <div className="ai-match-fields">
              <label className="form-field">
                <span>Lost report</span>
                <select
                  value={selectedLostItem ? String(selectedLostItem.id) : ""}
                  onChange={(event) => setLostMatchId(event.target.value)}
                  disabled={lostItems.length === 0}
                  required
                >
                  {lostItems.length === 0 ? (
                    <option value="">No lost reports available</option>
                  ) : (
                    lostItems.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {item.itemName || "Unnamed item"}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label className="form-field">
                <span>Found report</span>
                <select
                  value={selectedFoundItem ? String(selectedFoundItem.id) : ""}
                  onChange={(event) => setFoundMatchId(event.target.value)}
                  disabled={foundItems.length === 0}
                  required
                >
                  {foundItems.length === 0 ? (
                    <option value="">No found reports available</option>
                  ) : (
                    foundItems.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {item.itemName || "Unnamed item"}
                      </option>
                    ))
                  )}
                </select>
              </label>
            </div>
            <button
              className="button button-primary"
              type="submit"
              disabled={matching || !selectedLostItem || !selectedFoundItem}
            >
              {matching ? "Checking reports…" : "Compare with AI"}
            </button>
            {matchError && <p className="error-message">{matchError}</p>}
            {matchResult && (
              <div className="ai-match-result" role="status">
                <strong>AI match assessment</strong>
                <p>{matchResult}</p>
              </div>
            )}
          </form>

          {error && <p className="error-message">{error}</p>}

          {loading ? (
            <div className="item-grid" aria-busy="true" aria-label="Loading reports">
              {[1, 2, 3].map((n) => (
                <div className="item-card skeleton" key={n} />
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">⌕</div>
              <h3>No matching items yet</h3>
              <p>Try another search or be the first to report an item.</p>
              <a className="button button-primary" href="#report">
                Report an item
              </a>
            </div>
          ) : (
            <div className="item-grid">
              {visibleItems.slice(0, visibleCount).map((item) => (
                <article className={isResolved(item) ? "item-card is-returned" : "item-card"} key={item.id}>
                  <div className="item-image" onClick={() => setDetailItem(item)} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter") setDetailItem(item); }} aria-label={`View details for ${item.itemName}`}>
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.itemName || "Reported item"} />
                    ) : (
                      <div className="image-placeholder">
                        <span aria-hidden="true">◇</span>
                        <span>No image provided</span>
                      </div>
                    )}

                    <span
                      className={
                        String(item.itemType || "").toUpperCase() === "FOUND"
                          ? "item-badge found"
                          : "item-badge lost"
                      }
                    >
                      {item.itemType || "ITEM"}
                    </span>
                  </div>

                  <div className="item-card-content">
                    <div className="item-card-topline">
                      <span>{item.category || "Other"}</span>
                      <span>{formatDate(item.dateReported)}</span>
                    </div>

                    <h3>{item.itemName || "Unnamed item"}</h3>
                    <p className="item-description">
                      {item.description || "No description provided."}
                    </p>

                    <div className="item-location">
                      <span aria-hidden="true">⌖</span>
                      <span>{item.location || "Location not provided"}</span>
                    </div>

                    <div className="item-card-actions">
                      <button
                        className="button button-primary claim-button"
                        type="button"
                        disabled={isResolved(item)}
                        onClick={() => openClaimForm(item)}
                      >
                        {isResolved(item)
                          ? "Returned ✓"
                          : isType(item, "LOST")
                            ? "I found this item"
                            : "Claim this item"}
                      </button>
                      <button
                        className="button button-secondary"
                        type="button"
                        onClick={() => setDetailItem(item)}
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {visibleItems.length > visibleCount && (
            <div className="load-more">
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                Show more ({visibleItems.length - visibleCount} left)
              </button>
            </div>
          )}
        </section>

        <section className="report-section section" id="report">
          <div className="report-intro">
            <p className="eyebrow">Help someone reconnect</p>
            <h2>Report a lost or found item</h2>
            <p>
              Add a clear description and location so the community can help
              identify the item.
            </p>

            <div className="report-tip">
              <span aria-hidden="true">✦</span>
              <p>
                <strong>Helpful tip</strong>
                Include identifying details, but keep private information out
                of the public description.
              </p>
            </div>
          </div>

          <form className="report-form" onSubmit={handleReportSubmit}>
            <div className="form-heading">
              <h3>Item report</h3>
              <p>Fields marked with * are required.</p>
            </div>

            {!user && (
              <p className="login-hint">
                You need an account to submit a report.{" "}
                <button type="button" className="text-button" onClick={() => setAuthMode("login")}>
                  Log in
                </button>{" "}
                or{" "}
                <button type="button" className="text-button" onClick={() => setAuthMode("register")}>
                  sign up free
                </button>
                .
              </p>
            )}

            <div className="form-row">
              <label className="form-field">
                <span>Report type *</span>
                <select
                  name="itemType"
                  value={itemForm.itemType}
                  onChange={updateItemForm}
                  required
                >
                  <option value="LOST">I lost an item</option>
                  <option value="FOUND">I found an item</option>
                </select>
              </label>

              <label className="form-field">
                <span>Category *</span>
                <select
                  name="category"
                  value={itemForm.category}
                  onChange={updateItemForm}
                  required
                >
                  <option value="">Choose category</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="form-field">
              <span>Item name *</span>
              <input
                name="itemName"
                value={itemForm.itemName}
                onChange={updateItemForm}
                placeholder="Example: Black backpack"
                maxLength={120}
                required
              />
            </label>

            <label className="form-field">
              <span>Description *</span>
              <textarea
                name="description"
                value={itemForm.description}
                onChange={updateItemForm}
                placeholder="Describe the item and any identifying details"
                rows={4}
                required
              />
            </label>

            <div className="form-row">
              <label className="form-field">
                <span>Date reported *</span>
                <input
                  type="date"
                  name="dateReported"
                  max={today()}
                  value={itemForm.dateReported}
                  onChange={updateItemForm}
                  required
                />
              </label>

              <label className="form-field">
                <span>Location *</span>
                <input
                  name="location"
                  value={itemForm.location}
                  onChange={updateItemForm}
                  placeholder="Area, landmark, or coordinates"
                  required
                />
              </label>
            </div>

            <div className="form-field">
              <span>Choose location on map</span>
              <button
                type="button"
                className="button button-secondary locate-btn"
                onClick={useMyLocation}
                disabled={locating}
              >
                {locating ? "Finding you…" : coordinates ? "✓ Location pinned · update" : "📍 Use my current location"}
              </button>
              <LocationPicker
                value={coordinates}
                onChange={(selected) => {
                  setCoordinates(selected);
                  setItemForm((current) => ({
                    ...current,
                    location:
                      current.location ||
                      `Near ${selected.latitude.toFixed(4)}, ${selected.longitude.toFixed(4)}`,
                  }));
                }}
              />
            </div>

            <div className="form-field">
              <span>Item photo</span>
              <ImageUpload
                value={itemForm.imageUrl}
                onChange={(imageUrl) =>
                  setItemForm((current) => ({ ...current, imageUrl }))
                }
              />
            </div>

            <button
              className="button button-primary submit-button"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Submitting report…" : user ? "Submit item report" : "Log in to submit"}
            </button>
          </form>
        </section>
          </>
        )}
      </main>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#home">
          <span className="brand-mark">L</span>
          <span>LostLink</span>
        </a>
        <p>A community-powered way to help lost belongings find their way home.</p>
      </footer>

      {authMode && (
        <AuthModal initialMode={authMode} onClose={() => setAuthMode(null)} onAuthed={handleAuthed} />
      )}

      {detailItem && (
        <ItemModal
          item={detailItem}
          items={items}
          user={user}
          onClose={() => setDetailItem(null)}
          onClaim={openClaimForm}
          onNeedLogin={() => setAuthMode("login")}
        />
      )}

      {toast && (
        <div className={`toast ${toast.type}`} role="status" aria-live="polite" key={toast.id}>
          <span>{toast.message}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {claimItem && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeClaimForm();
          }}
        >
          <section
            className="claim-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="claim-title"
          >
            <button
              className="modal-close"
              type="button"
              aria-label="Close claim form"
              onClick={closeClaimForm}
            >
              ×
            </button>

            <p className="eyebrow">Item claim</p>
            <h2 id="claim-title">Contact about {claimItem.itemName}</h2>
            <p className="modal-description">
              Share your contact details and explain why you believe this item
              belongs to you or how you found it.
            </p>

            <form onSubmit={handleClaimSubmit}>
              <label className="form-field">
                <span>Your name *</span>
                <input
                  name="claimantName"
                  value={claimForm.claimantName}
                  onChange={updateClaimForm}
                  required
                />
              </label>

              <label className="form-field">
                <span>Email address *</span>
                <input
                  type="email"
                  name="claimantEmail"
                  value={claimForm.claimantEmail}
                  readOnly
                  aria-readonly="true"
                />
              </label>

              <label className="form-field">
                <span>Message *</span>
                <textarea
                  name="message"
                  value={claimForm.message}
                  onChange={updateClaimForm}
                  rows={4}
                  placeholder="Add details that can help verify the item"
                  required
                />
              </label>

              <button
                className="button button-primary submit-button"
                type="submit"
                disabled={claimSubmitting}
              >
                {claimSubmitting ? "Submitting…" : "Submit claim"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;