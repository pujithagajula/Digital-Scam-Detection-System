import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "../components/Icons.jsx";
import { deleteScanHistory, getScanHistory } from "../services/api.js";

const PAGE_SIZE = 10;

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function riskLabel(riskLevel) {
  if (riskLevel === "HIGH_RISK") return "High Risk";
  if (riskLevel === "SUSPICIOUS") return "Suspicious";
  return "Safe";
}

function riskTone(riskLevel) {
  if (riskLevel === "HIGH_RISK") return "high";
  if (riskLevel === "SUSPICIOUS") return "warning";
  return "safe";
}

function scanTypeLabel(scanType) {
  if (scanType === "MESSAGE") return "Message";
  if (scanType === "URL") return "Link";
  return "Call";
}

export default function HistoryPage() {
  const [filters, setFilters] = useState({ scanType: "", riskLevel: "", search: "" });
  const [searchText, setSearchText] = useState("");
  const [page, setPage] = useState(1);
  const [scans, setScans] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const requestSequence = useRef(0);

  const refreshHistory = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    setError("");
    try {
      const response = await getScanHistory({ ...filters, page, limit: PAGE_SIZE });
      if (sequence !== requestSequence.current) return;
      setScans(response.scans);
      setPagination(response.pagination);
    } catch (requestError) {
      if (sequence !== requestSequence.current) return;
      setError(requestError.message);
    } finally {
      if (sequence === requestSequence.current) setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }

  function searchHistory(event) {
    event.preventDefault();
    updateFilter("search", searchText.trim());
  }

  async function confirmDelete(scanId) {
    setDeletingId(scanId);
    setDeleteError("");
    try {
      await deleteScanHistory(scanId);
      setDeleteConfirmation("");
      if (scans.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await refreshHistory();
      }
    } catch (requestError) {
      setDeleteError(requestError.message);
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section className="panel history-panel">
      <div className="panel-heading history-heading">
        <div><h3>Your scan history</h3><p>Private to your account. Original messages and URLs are not stored.</p></div>
        <span className="history-total">{pagination.total} {pagination.total === 1 ? "check" : "checks"}</span>
      </div>
      <div className="history-controls">
        <form className="history-search" onSubmit={searchHistory}>
          <label htmlFor="history-search">Search findings</label>
          <div><input id="history-search" maxLength={80} onChange={(event) => setSearchText(event.target.value)} placeholder="Search scan reasons or findings" value={searchText} /><button className="button button-outline" type="submit">Search</button></div>
        </form>
        <label>Scan type
          <select onChange={(event) => updateFilter("scanType", event.target.value)} value={filters.scanType}>
            <option value="">All checks</option>
            <option value="MESSAGE">Messages</option>
            <option value="URL">Links</option>
            <option value="CALL">Calls</option>
          </select>
        </label>
        <label>Risk level
          <select onChange={(event) => updateFilter("riskLevel", event.target.value)} value={filters.riskLevel}>
            <option value="">All levels</option>
            <option value="SAFE">Safe</option>
            <option value="SUSPICIOUS">Suspicious</option>
            <option value="HIGH_RISK">High Risk</option>
          </select>
        </label>
      </div>

      {error && <div className="history-error" role="alert"><p>{error}</p><button className="history-retry" onClick={refreshHistory} type="button">Try again</button></div>}
      {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
      {loading ? <p className="history-state" role="status">Loading your scan history...</p>
        : error ? null
          : scans.length === 0
            ? <div className="history-empty"><div className="empty-illustration"><Icon name="clock" size={30} /></div><h3>{pagination.total ? "No checks match these filters" : "Your history is clear"}</h3><p>{pagination.total ? "Try changing the scan type, risk level or search term." : "Message, link and call checks you run will appear here."}</p></div>
            : <div className="history-table-wrap"><table className="history-table"><thead><tr><th>CHECK</th><th>DETAILS</th><th>RESULT</th><th>DATE</th><th>ACTION</th></tr></thead><tbody>
              {scans.map((scan) => {
                const label = riskLabel(scan.riskLevel);
                const tone = riskTone(scan.riskLevel);
                const confirming = deleteConfirmation === scan.id;
                return <tr key={scan.id}>
                  <td><span className="history-type"><Icon name={scan.scanType === "MESSAGE" ? "message" : scan.scanType === "URL" ? "link" : "phone"} size={16} />{scanTypeLabel(scan.scanType)}</span></td>
                  <td className="history-detail-cell"><span className="history-summary">{scan.inputSummary}</span>{scan.detectedKeywords?.length > 0 && <span className="history-keywords">{scan.detectedKeywords.join(" · ")}</span>}<details><summary>View findings</summary><ul>{scan.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></details></td>
                  <td><span className={`risk-pill risk-${tone}`}>{label} · {scan.riskScore}/100</span></td>
                  <td className="history-date">{formatDate(scan.createdAt)}</td>
                  <td className="history-delete-cell">{confirming
                    ? <div className="history-confirm"><span>Delete this check?</span><button disabled={deletingId === scan.id} onClick={() => confirmDelete(scan.id)} type="button">{deletingId === scan.id ? "Deleting..." : "Confirm"}</button><button onClick={() => setDeleteConfirmation("")} type="button">Cancel</button></div>
                    : <button aria-label={`Delete ${scanTypeLabel(scan.scanType).toLowerCase()} scan`} className="history-delete" onClick={() => { setDeleteError(""); setDeleteConfirmation(scan.id); }} type="button">Delete</button>}</td>
                </tr>;
              })}
            </tbody></table></div>}
      {!loading && !error && pagination.totalPages > 1 && <nav className="history-pagination" aria-label="Scan history pages">
        <button className="button button-outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} type="button">Previous</button>
        <span>Page {page} of {pagination.totalPages}</span>
        <button className="button button-outline" disabled={page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)} type="button">Next</button>
      </nav>}
      <p className="history-privacy"><Icon name="lock" size={15} /> Only scan summaries and findings are stored. Delete a record here whenever you choose.</p>
    </section>
  );
}
