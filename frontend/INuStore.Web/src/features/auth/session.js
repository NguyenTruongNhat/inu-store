import { create } from "zustand";
import { useDemoStore } from "@/layout/demoStore.js";
import { ApiError, apiRequest } from "@/lib/api.js";
import { authStorageKey, readSession, useAuthStore } from "./sessionStore.js";

export const loginRoute = "/api/v1/Auth/Login";
const refreshRoute = "/api/v1/Auth/RefreshToken";
const revokeRoute = "/api/v1/Auth/RevokeToken";
const authTimeout = 10000;

export const useSessionStatus = create(() => ({ status: "checking" }));
let refreshInProgress;

function currentSession() {
  return useAuthStore.getState().session;
}

function setSession(session) {
  useAuthStore.getState().setSession(session);
}

function clearSession() {
  setSession(null);
  useAuthStore.persist?.clearStorage();
}

function sameTokens(first, second) {
  return (
    first?.accessToken === second?.accessToken &&
    first?.refreshToken === second?.refreshToken
  );
}

function withSessionLock(action) {
  if (navigator.locks) return navigator.locks.request(authStorageKey, action);
  return action();
}

function postAuth(path, body) {
  return apiRequest(path, {
    method: "POST",
    body,
    includeResponse: true,
    timeout: authTimeout,
  });
}

function readAuthResponse(data, status) {
  const session = data?.isSuccess === true && readSession(data.value);
  if (
    !session ||
    session.accessExpiresAt <= Date.now() ||
    Date.parse(session.refreshTokenExpiryTime) <= Date.now()
  ) {
    throw new ApiError("The API returned an invalid session.", { status });
  }
  return session;
}

export function login(body) {
  return withSessionLock(async () => {
    const { data, status } = await postAuth(loginRoute, body);
    setSession(readAuthResponse(data, status));
    return status;
  });
}

function refreshSession(expectedSession) {
  if (refreshInProgress) return refreshInProgress;

  refreshInProgress = Promise.resolve()
    .then(() =>
      withSessionLock(async () => {
        await useAuthStore.persist?.rehydrate();
        const session = currentSession();
        if (!session || session.account.id !== expectedSession.account.id)
          return;

        // Another tab may have refreshed while this tab waited for the lock.
        if (!sameTokens(session, expectedSession)) return;
        if (Date.parse(session.refreshTokenExpiryTime) <= Date.now()) {
          clearSession();
          return;
        }

        try {
          const { data, status } = await postAuth(refreshRoute, {
            accessToken: session.accessToken,
            refreshToken: session.refreshToken,
          });
          const updated = readAuthResponse(data, status);
          if (sameTokens(currentSession(), session)) setSession(updated);
        } catch (error) {
          if (!sameTokens(currentSession(), session)) return;
          if ([400, 401, 403].includes(error.status)) {
            clearSession();
            return;
          }
          throw error;
        }
      }),
    )
    .finally(() => {
      refreshInProgress = undefined;
    });

  return refreshInProgress;
}

export function logout() {
  const accountId = currentSession()?.account.id;
  return withSessionLock(async () => {
    await useAuthStore.persist?.rehydrate();
    const session = currentSession();
    if (!session || session.account.id !== accountId) return;

    try {
      await postAuth(revokeRoute, { accessToken: session.accessToken });
    } catch (error) {
      // A missing or expired server session is already signed out.
      if (error.status !== 401) throw error;
    } finally {
      if (currentSession()?.account.id === accountId) clearSession();
    }
  });
}

function requireSession(accountId) {
  const session = currentSession();
  if (!session || session.account.id !== accountId) {
    throw new ApiError("Sign in to continue.", { status: 401 });
  }
  return session;
}

// Protected JSON callers use this entry point. Login, registration and refresh use apiRequest directly.
export async function authenticatedRequest(path, options) {
  const original = requireSession(currentSession()?.account.id);
  if (original.accessExpiresAt <= Date.now()) await refreshSession(original);

  const session = requireSession(original.account.id);
  try {
    return await apiRequest(path, {
      ...options,
      accessToken: session.accessToken,
    });
  } catch (error) {
    if (error.status !== 401 || options?.signal?.aborted) throw error;
    if (sameTokens(requireSession(session.account.id), session)) {
      await refreshSession(session);
    }
    const renewed = requireSession(session.account.id);
    return apiRequest(path, { ...options, accessToken: renewed.accessToken });
  }
}

let refreshTimer;

export async function checkSession() {
  clearTimeout(refreshTimer);
  const session = currentSession();
  if (!session) {
    useSessionStatus.setState({ status: "ready" });
    return;
  }

  const timeLeft = session.accessExpiresAt - Date.now();
  const refreshTimeLeft =
    Date.parse(session.refreshTokenExpiryTime) - Date.now();
  if (timeLeft <= 0) useSessionStatus.setState({ status: "checking" });

  try {
    if (refreshTimeLeft <= 0 || (!document.hidden && timeLeft <= 0)) {
      await refreshSession(session);
    }
  } catch {
    if (sameTokens(currentSession(), session)) {
      useSessionStatus.setState({ status: "error" });
    }
    return;
  }

  if (!sameTokens(currentSession(), session)) return;
  if (document.hidden && timeLeft <= 0) return;
  useSessionStatus.setState({ status: "ready" });
  if (!document.hidden) {
    const expiry = Math.min(
      session.accessExpiresAt,
      Date.parse(session.refreshTokenExpiryTime),
    );
    const delay = expiry - Date.now();
    refreshTimer = setTimeout(
      checkSession,
      Math.max(1000, Math.min(delay, 2147483647)),
    );
  }
}

export function monitorSession() {
  useAuthStore.subscribe(({ session }, { session: previous }) => {
    if (session?.account.id !== previous?.account.id)
      useDemoStore.getState().reset();
    if (!sameTokens(session, previous)) void checkSession();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === authStorageKey || event.key === null) {
      void useAuthStore.persist?.rehydrate();
    }
  });
  window.addEventListener("online", checkSession);
  document.addEventListener("visibilitychange", checkSession);
  void checkSession();
}
