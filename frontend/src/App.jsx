import { useEffect, useMemo, useState } from "react";
import { deleteTrip, generateTrip, getTripById, getTrips } from "./api";

const INTEREST_OPTIONS = [
  { id: "cibo", label: "Cibo" },
  { id: "storia", label: "Storia" },
  { id: "arte", label: "Arte" },
  { id: "natura", label: "Natura" },
  { id: "shopping", label: "Shopping" },
  { id: "vita notturna", label: "Vita notturna" },
];

const PACE_OPTIONS = [
  { id: "rilassato", label: "Rilassato" },
  { id: "bilanciato", label: "Bilanciato" },
  { id: "intenso", label: "Intenso" },
];

const QUICK_DESTINATIONS = [
  "Lisbona",
  "Kyoto",
  "Verona",
  "Parigi",
  "Siviglia",
  "Islanda",
];

const GENERATING_HINTS = [
  "Esploro i quartieri migliori…",
  "Organizzo tappe e orari…",
  "Bilancio il ritmo del viaggio…",
  "Aggiungo alternative se piove…",
];

const COVER_PALETTES = [
  "linear-gradient(135deg, #f3e6dc 0%, #e8d5c8 100%)",
  "linear-gradient(135deg, #dfeceb 0%, #cfe1df 100%)",
  "linear-gradient(135deg, #ece8df 0%, #ddd7c9 100%)",
  "linear-gradient(135deg, #e5e8f0 0%, #d4d9e6 100%)",
  "linear-gradient(135deg, #f2e8df 0%, #e8dfd2 100%)",
  "linear-gradient(135deg, #e4ebe2 0%, #d2dfd0 100%)",
];

function getCoverGradient(seed = "") {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % COVER_PALETTES.length;
  }
  return COVER_PALETTES[Math.abs(hash) % COVER_PALETTES.length];
}

function parseInterests(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/* ---------- Minimal Inline Icons ---------- */
function IconPin({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function IconCompassLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="#fafaf8" strokeWidth="1.6" opacity="0.32" />
      <path d="M16.2 7.8L13.7 13.7L7.8 16.2L10.3 10.3L16.2 7.8Z" fill="#c45a3b" stroke="#fafaf8" strokeWidth="1.1" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="1.2" fill="#fafaf8" />
    </svg>
  );
}

function IconArrowRight({ size = 16, className = "" }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function IconArrowLeft({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  );
}

function IconSearch({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function IconRefresh({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

function IconUmbrella({ size = 15, className = "" }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 12a10.06 10.06 1 0 0-20 0Z" />
      <path d="M12 12v8a2 2 0 0 0 4 0" />
      <path d="M12 2v1" />
    </svg>
  );
}

function IconAlert({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}

function IconClose({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function IconCheck({ size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}

function IconTrash({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

function SlotIcon({ slot }) {
  if (slot === "mattina") {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="M20 12h2" />
        <path d="m19.07 4.93-1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M17 12a5 5 0 0 0-10 0" />
        <path d="M2 18h20" />
      </svg>
    );
  }
  if (slot === "pomeriggio") {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    );
  }
  if (slot === "sera") {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    );
  }
  return null;
}

function InterestIcon({ id }) {
  const props = {
    width: 14,
    height: 14,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  switch (id) {
    case "cibo":
      return (
        <svg {...props}>
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
          <path d="M7 2v20" />
          <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
        </svg>
      );
    case "storia":
      return (
        <svg {...props}>
          <path d="M3 21h18" />
          <path d="M5 21V7l7-4 7 4v14" />
          <path d="M9 21v-4h6v4" />
        </svg>
      );
    case "arte":
      return (
        <svg {...props}>
          <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2Z" />
        </svg>
      );
    case "natura":
      return (
        <svg {...props}>
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
      );
    case "shopping":
      return (
        <svg {...props}>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      );
    case "vita notturna":
      return (
        <svg {...props}>
          <path d="M8 22h8" />
          <path d="M12 11v11" />
          <path d="m19 3-7 8-7-8Z" />
        </svg>
      );
    default:
      return null;
  }
}

export default function App() {
  const [view, setView] = useState("create"); // "create" | "trips" | "detail"
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [activeDay, setActiveDay] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Form creazione
  const [destination, setDestination] = useState("");
  const [daysCount, setDaysCount] = useState(2);
  const [pace, setPace] = useState("bilanciato");
  const [interests, setInterests] = useState(["cibo", "storia"]);

  // Stati UI
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [tripToDelete, setTripToDelete] = useState(null);
  const [deletingTrip, setDeletingTrip] = useState(false);
  const [error, setError] = useState("");

  async function refreshTrips() {
    setLoadingTrips(true);
    setError("");
    try {
      const data = await getTrips();
      setTrips(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingTrips(false);
    }
  }

  useEffect(() => {
    let active = true;
    getTrips()
      .then((data) => {
        if (active) setTrips(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!generating) return undefined;
    const timer = setInterval(() => {
      setHintIndex((prev) => (prev + 1) % GENERATING_HINTS.length);
    }, 2400);
    return () => clearInterval(timer);
  }, [generating]);

  useEffect(() => {
    if (!tripToDelete) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape" && !deletingTrip) {
        setTripToDelete(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tripToDelete, deletingTrip]);

  async function confirmDeleteTrip() {
    if (!tripToDelete || deletingTrip) return;
    setDeletingTrip(true);
    setError("");
    try {
      await deleteTrip(tripToDelete.id);
      setTrips((prev) => prev.filter((t) => t.id !== tripToDelete.id));
      if (selectedTrip?.id === tripToDelete.id) {
        setSelectedTrip(null);
        setView("trips");
      }
      setTripToDelete(null);
    } catch (err) {
      setError(err.message);
      setTripToDelete(null);
    } finally {
      setDeletingTrip(false);
    }
  }

  function toggleInterest(tag) {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  }

  function changeDays(delta) {
    setDaysCount((prev) => Math.min(14, Math.max(1, Number(prev) + delta)));
  }

  async function openTripDetail(id) {
    setView("detail");
    setActiveDay("all");
    setLoadingDetail(true);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const detail = await getTripById(id);
      setSelectedTrip(detail);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleGenerate(e) {
    e.preventDefault();
    if (!destination.trim()) {
      setError("Inserisci una destinazione per iniziare.");
      return;
    }

    setHintIndex(0);
    setGenerating(true);
    setError("");
    try {
      const created = await generateTrip({
        destination: destination.trim(),
        days_count: Math.min(14, Math.max(1, Number(daysCount) || 1)),
        pace,
        interests,
      });
      await refreshTrips();
      await openTripDetail(created.id);
      setDestination("");
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return trips;
    return trips.filter(
      (t) =>
        t.title?.toLowerCase().includes(q) ||
        t.destination?.toLowerCase().includes(q) ||
        t.pace?.toLowerCase().includes(q)
    );
  }, [trips, searchQuery]);

  const groupedDays = useMemo(() => {
    if (!selectedTrip?.items) return [];
    const map = new Map();

    for (const item of selectedTrip.items) {
      const dayNum = item.day_number;
      if (!map.has(dayNum)) map.set(dayNum, []);
      map.get(dayNum).push(item);
    }

    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([day_number, items]) => ({ day_number, items }));
  }, [selectedTrip]);

  const visibleDays = useMemo(() => {
    if (activeDay === "all") return groupedDays;
    return groupedDays.filter((d) => d.day_number === activeDay);
  }, [groupedDays, activeDay]);

  const selectedInterests = useMemo(
    () => parseInterests(selectedTrip?.interests),
    [selectedTrip]
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => {
              setError("");
              setView("create");
            }}
          >
            <span className="brand-mark">
              <IconCompassLogo />
            </span>
            <span className="brand-text">
              AI Trip Planner<span className="brand-dot">.</span>
            </span>
          </button>

          <nav className="nav-pills" aria-label="Navigazione principale">
            <button
              type="button"
              className={`nav-pill ${view === "create" ? "is-active" : ""}`}
              onClick={() => {
                setError("");
                setView("create");
              }}
            >
              Nuovo viaggio
            </button>
            <button
              type="button"
              className={`nav-pill ${
                view === "trips" || view === "detail" ? "is-active" : ""
              }`}
              onClick={() => {
                setError("");
                setView("trips");
                refreshTrips();
              }}
            >
              I miei viaggi
              <span className="nav-count">{trips.length}</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="page">
        {error && (
          <div
            className={`error-banner animate-in ${
              view === "create" ? "" : "is-wide"
            }`}
            role="alert"
          >
            <span className="error-banner-left">
              <IconAlert />
              <span>{error}</span>
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setError("")}
              aria-label="Chiudi avviso"
            >
              <IconClose />
            </button>
          </div>
        )}

        {/* ---------- CREATE VIEW ---------- */}
        {view === "create" && (
          <div className="hero-wrap animate-in">
            <div className="hero-header">
              <span className="eyebrow">
                <span className="eyebrow-dot" />
                Pianificazione intelligente
              </span>
              <h1 className="hero-title">
                Dove ti porta il prossimo <em>viaggio</em>?
              </h1>
              <p className="hero-subtitle">
                Crea un itinerario essenziale giorno per giorno, calibrato sul
                tuo ritmo e sulle cose che ami fare.
              </p>
            </div>

            <form className="composer-card" onSubmit={handleGenerate}>
              <div className="field-group">
                <label className="field-label" htmlFor="destination">
                  Destinazione
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <IconPin size={18} />
                  </span>
                  <input
                    id="destination"
                    type="text"
                    className="destination-input"
                    placeholder="Es. Lisbona, Kyoto, Verona…"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    disabled={generating}
                    autoComplete="off"
                    required
                  />
                </div>
                <div className="quick-chips">
                  <span className="quick-chip-label">Idee:</span>
                  {QUICK_DESTINATIONS.map((city) => (
                    <button
                      key={city}
                      type="button"
                      className="quick-chip"
                      onClick={() => setDestination(city)}
                      disabled={generating}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>

              <div className="controls-row">
                <div>
                  <span className="field-label">Durata</span>
                  <div className="stepper" role="group" aria-label="Numero di giorni">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => changeDays(-1)}
                      disabled={generating || daysCount <= 1}
                      aria-label="Riduci giorni"
                    >
                      &minus;
                    </button>
                    <span className="stepper-val">
                      <span>{daysCount}</span>
                      <span className="stepper-unit">
                        {Number(daysCount) === 1 ? "giorno" : "giorni"}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => changeDays(1)}
                      disabled={generating || daysCount >= 14}
                      aria-label="Aumenta giorni"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <span className="field-label">Ritmo</span>
                  <div className="segmented" role="group" aria-label="Ritmo del viaggio">
                    {PACE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`seg-btn ${pace === opt.id ? "is-active" : ""}`}
                        onClick={() => setPace(opt.id)}
                        disabled={generating}
                        aria-pressed={pace === opt.id}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="field-group">
                <span className="field-label">Interessi</span>
                <div className="interests-grid">
                  {INTEREST_OPTIONS.map(({ id, label }) => {
                    const active = interests.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`interest-pill ${active ? "is-active" : ""}`}
                        onClick={() => toggleInterest(id)}
                        disabled={generating}
                        aria-pressed={active}
                      >
                        <InterestIcon id={id} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button type="submit" className="cta-btn" disabled={generating}>
                {generating ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    <span>{GENERATING_HINTS[hintIndex]}</span>
                  </>
                ) : (
                  <>
                    <span>Crea itinerario</span>
                    <IconArrowRight size={17} className="btn-arrow" />
                  </>
                )}
              </button>
            </form>

            <div className="hero-footnotes">
              <span className="hero-footnote">
                <IconCheck /> Itinerari giorno per giorno
              </span>
              <span className="hero-footnote">
                <IconCheck /> Alternative se piove
              </span>
              <span className="hero-footnote">
                <IconCheck /> Salvati automaticamente
              </span>
            </div>
          </div>
        )}

        {/* ---------- TRIPS LIST VIEW ---------- */}
        {view === "trips" && (
          <div className="animate-in">
            <div className="section-header">
              <div>
                <h1 className="section-title">I miei viaggi</h1>
                <p className="section-subtitle">
                  {trips.length === 0
                    ? "I tuoi itinerari salvati appariranno qui."
                    : `${trips.length} ${
                        trips.length === 1
                          ? "itinerario salvato"
                          : "itinerari salvati"
                      }`}
                </p>
              </div>

              <div className="toolbar">
                {trips.length > 0 && (
                  <div className="search-wrap">
                    <span className="search-icon">
                      <IconSearch />
                    </span>
                    <input
                      type="search"
                      className="search-input"
                      placeholder="Cerca destinazione…"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label="Cerca tra i viaggi salvati"
                    />
                  </div>
                )}
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={refreshTrips}
                  disabled={loadingTrips}
                  aria-label="Aggiorna elenco viaggi"
                >
                  <IconRefresh />
                  <span>Aggiorna</span>
                </button>
              </div>
            </div>

            {loadingTrips ? (
              <div className="trips-grid">
                <div className="skeleton skeleton-card" />
                <div className="skeleton skeleton-card" />
                <div className="skeleton skeleton-card" />
              </div>
            ) : trips.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <IconPin size={22} />
                </div>
                <h2 className="empty-title">Nessun viaggio ancora</h2>
                <p className="empty-text">
                  Scegli una destinazione e lascia che l&apos;AI prepari il tuo
                  primo itinerario essenziale.
                </p>
                <button
                  type="button"
                  className="secondary-cta"
                  onClick={() => setView("create")}
                >
                  <span>Crea il primo viaggio</span>
                  <IconArrowRight size={15} />
                </button>
              </div>
            ) : filteredTrips.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <IconSearch size={20} />
                </div>
                <h2 className="empty-title">Nessun risultato</h2>
                <p className="empty-text">
                  Non ho trovato viaggi che corrispondono a &ldquo;{searchQuery}
                  &rdquo;.
                </p>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => setSearchQuery("")}
                >
                  Mostra tutti
                </button>
              </div>
            ) : (
              <div className="trips-grid">
                {filteredTrips.map((trip) => {
                  const tags = parseInterests(trip.interests);
                  const stopsCount = trip.items_count ?? 0;
                  return (
                    <article key={trip.id} className="trip-card">
                      <button
                        type="button"
                        className="trip-card-trigger"
                        onClick={() => openTripDetail(trip.id)}
                      >
                        <div
                          className="trip-card-cover"
                          style={{
                            background: getCoverGradient(trip.destination || trip.title),
                          }}
                        >
                          <span className="trip-cover-label">
                            {trip.destination}
                          </span>
                          <span className="days-badge">
                            {trip.days_count}{" "}
                            {Number(trip.days_count) === 1 ? "giorno" : "giorni"}
                          </span>
                        </div>

                        <div className="trip-card-body">
                          <h2 className="trip-card-title">{trip.title}</h2>
                          <p className="trip-card-meta">
                            Ritmo {trip.pace}
                          </p>

                          {tags.length > 0 && (
                            <div className="tag-row">
                              {tags.slice(0, 4).map((t) => (
                                <span key={t} className="tag">
                                  {t}
                                </span>
                              ))}
                              {tags.length > 4 && (
                                <span className="tag">+{tags.length - 4}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </button>

                      <div className="trip-card-footer">
                        <span>
                          {stopsCount}{" "}
                          {stopsCount === 1 ? "tappa" : "tappe"}
                        </span>
                        <div className="trip-card-actions">
                          <button
                            type="button"
                            className="trip-delete-btn"
                            onClick={() =>
                              setTripToDelete({ id: trip.id, title: trip.title })
                            }
                            aria-label={`Elimina ${trip.title}`}
                            title="Elimina viaggio"
                          >
                            <IconTrash size={14} />
                          </button>
                          <button
                            type="button"
                            className="trip-open-link"
                            onClick={() => openTripDetail(trip.id)}
                          >
                            Apri <IconArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ---------- DETAIL VIEW ---------- */}
        {view === "detail" && (
          <div className="animate-in">
            <button
              type="button"
              className="back-btn"
              onClick={() => setView("trips")}
            >
              <IconArrowLeft />
              <span>Torna ai viaggi</span>
            </button>

            {loadingDetail ? (
              <div>
                <div className="skeleton skeleton-hero" />
                <div className="skeleton skeleton-stop" />
                <div className="skeleton skeleton-stop" />
                <div className="skeleton skeleton-stop" />
              </div>
            ) : !selectedTrip ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <IconAlert size={22} />
                </div>
                <h2 className="empty-title">Itinerario non trovato</h2>
                <p className="empty-text">
                  Potrebbe essere stato rimosso o non essere più disponibile.
                </p>
                <button
                  type="button"
                  className="secondary-cta"
                  onClick={() => setView("trips")}
                >
                  Torna ai viaggi
                </button>
              </div>
            ) : (
              <>
                <div className="detail-hero">
                  <div className="detail-hero-top">
                    <div className="detail-hero-eyebrow">
                      <IconPin size={13} />
                      <span>{selectedTrip.destination}</span>
                    </div>
                    <button
                      type="button"
                      className="detail-delete-btn"
                      onClick={() =>
                        setTripToDelete({
                          id: selectedTrip.id,
                          title: selectedTrip.title,
                        })
                      }
                      aria-label={`Elimina ${selectedTrip.title}`}
                    >
                      <IconTrash size={14} />
                      <span>Elimina</span>
                    </button>
                  </div>
                  <h1 className="detail-title">{selectedTrip.title}</h1>
                  <div className="detail-meta-row">
                    <span className="meta-pill">
                      {selectedTrip.days_count}{" "}
                      {Number(selectedTrip.days_count) === 1
                        ? "giorno"
                        : "giorni"}
                    </span>
                    <span className="meta-pill">
                      Ritmo {selectedTrip.pace}
                    </span>
                    <span className="meta-pill">
                      {selectedTrip.items?.length ?? 0}{" "}
                      {(selectedTrip.items?.length ?? 0) === 1
                        ? "tappa"
                        : "tappe"}
                    </span>
                    {selectedInterests.map((tag) => (
                      <span key={tag} className="meta-pill meta-pill-accent">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {groupedDays.length > 1 && (
                  <div className="day-tabs" role="tablist" aria-label="Filtra per giorno">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeDay === "all"}
                      className={`day-tab ${activeDay === "all" ? "is-active" : ""}`}
                      onClick={() => setActiveDay("all")}
                    >
                      Tutti i giorni
                    </button>
                    {groupedDays.map((day) => (
                      <button
                        key={day.day_number}
                        type="button"
                        role="tab"
                        aria-selected={activeDay === day.day_number}
                        className={`day-tab ${
                          activeDay === day.day_number ? "is-active" : ""
                        }`}
                        onClick={() => setActiveDay(day.day_number)}
                      >
                        Giorno {day.day_number}
                      </button>
                    ))}
                  </div>
                )}

                {visibleDays.map((day) => (
                  <section key={day.day_number} className="day-section">
                    <div className="day-heading">
                      <h2 className="day-heading-title">
                        Giorno {day.day_number}
                      </h2>
                      <span className="day-heading-count">
                        {day.items.length}{" "}
                        {day.items.length === 1 ? "tappa" : "tappe"}
                      </span>
                    </div>

                    <div className="timeline">
                      {day.items.map((item) => {
                        const slotClass =
                          item.time_slot === "mattina" ||
                          item.time_slot === "pomeriggio" ||
                          item.time_slot === "sera"
                            ? `slot-${item.time_slot}`
                            : "slot-default";
                        return (
                          <div key={item.id} className="timeline-item">
                            <div className="timeline-rail">
                              <span className={`slot-pill ${slotClass}`}>
                                <SlotIcon slot={item.time_slot} />
                                <span>{item.time_slot}</span>
                              </span>
                            </div>

                            <article className="stop-card">
                              <div className="stop-header">
                                <h3 className="stop-title">{item.title}</h3>
                                {item.category && (
                                  <span className="stop-category">
                                    {item.category}
                                  </span>
                                )}
                              </div>
                              <p className="stop-desc">{item.description}</p>
                              {item.rain_alternative && (
                                <div className="rain-box">
                                  <IconUmbrella size={15} className="rain-icon" />
                                  <span>
                                    <span className="rain-label">Se piove: </span>
                                    {item.rain_alternative}
                                  </span>
                                </div>
                              )}
                            </article>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </>
            )}
          </div>
        )}
      </main>

      <footer className="footer">AI Trip Planner</footer>

      {tripToDelete && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => {
            if (!deletingTrip) setTripToDelete(null);
          }}
        >
          <div
            className="modal-card animate-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-icon">
              <IconTrash size={20} />
            </div>
            <h2 id="delete-dialog-title" className="modal-title">
              Eliminare questo viaggio?
            </h2>
            <p className="modal-text">
              &ldquo;{tripToDelete.title}&rdquo; e tutte le sue tappe verranno
              rimossi definitivamente.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setTripToDelete(null)}
                disabled={deletingTrip}
              >
                Annulla
              </button>
              <button
                type="button"
                className="danger-cta"
                onClick={confirmDeleteTrip}
                disabled={deletingTrip}
              >
                {deletingTrip ? "Eliminazione…" : "Elimina viaggio"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
