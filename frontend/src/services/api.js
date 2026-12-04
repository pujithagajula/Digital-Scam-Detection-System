const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    const error = new Error("Cannot connect to the service. Check that the backend is running and try again.");
    error.status = 0;
    throw error;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : {};
  if (!response.ok) {
    const error = new Error(data.message || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return data;
}

export function login(credentials) {
  return request("/auth/login", { method: "POST", body: JSON.stringify(credentials) });
}

export function register(details) {
  return request("/auth/register", { method: "POST", body: JSON.stringify(details) });
}

export function getCurrentUser() {
  return request("/users/me");
}

export function logout() {
  return request("/auth/logout", { method: "POST", body: JSON.stringify({}) });
}

export function detectMessage(message) {
  return request("/detection/message", {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export function getMessageScanHistory(limit = 5) {
  const query = new URLSearchParams({ limit: String(limit) });
  return request(`/detection/message/history?${query}`);
}

export function detectUrl(url) {
  return request("/detection/url", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

export function detectCall(description, phoneNumber = "") {
  return request("/detection/call", {
    method: "POST",
    body: JSON.stringify({ description, phoneNumber }),
  });
}

export function getScanHistory({ page = 1, limit = 10, scanType = "", riskLevel = "", search = "" } = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (scanType) query.set("scanType", scanType);
  if (riskLevel) query.set("riskLevel", riskLevel);
  if (search.trim()) query.set("search", search.trim());
  return request(`/detection/history?${query}`);
}

export function deleteScanHistory(scanId) {
  return request(`/detection/history/${encodeURIComponent(scanId)}`, { method: "DELETE" });
}

export function submitScamReport(report) {
  return request("/reports", {
    method: "POST",
    body: JSON.stringify(report),
  });
}

export function getMyScamReports() {
  return request("/reports/my-reports");
}
