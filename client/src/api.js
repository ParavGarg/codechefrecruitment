export const API = "http://localhost:4000";

const REQUEST_TIMEOUT_MS = 4000;

export class ApiError extends Error {
  constructor(message, { status = null, isNetworkError = false, isTimeout = false } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isNetworkError = isNetworkError;
    this.isTimeout = isTimeout;
  }
}

export async function request(path, { method = "GET", body, signal } = {}) {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  try {
    const headers = {};
    const options = { method, headers, signal: controller.signal };

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }

    const res = await fetch(`${API}${path}`, options);
    let data = null;

    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (!res.ok) {
      const message =
        data && typeof data.error === "string"
          ? data.error
          : `Request failed (${res.status})`;
      throw new ApiError(message, { status: res.status });
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (timedOut) {
      throw new ApiError("Request timed out", { isNetworkError: true, isTimeout: true });
    }
    if (err && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError("Network error", { isNetworkError: true });
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export function fetchCity(signal) {
  return request("/api/city", { signal });
}

export function postDistrictAction(districtId, action) {
  return request(`/api/districts/${encodeURIComponent(districtId)}/action`, {
    method: "POST",
    body: { action },
  });
}

export function fetchEvents(since, signal) {
  const query =
    since !== null && since !== undefined
      ? `?since=${encodeURIComponent(since)}`
      : "";
  return request(`/api/events${query}`, { signal });
}

export function fetchCityHistory(limit = 100, signal) {
  return request(`/api/city/history?limit=${encodeURIComponent(limit)}`, {
    signal,
  });
}
