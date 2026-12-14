import { create } from "zustand";
import { persist } from "zustand/middleware";

export const authStorageKey = "inustore-auth";
const claimPrefix = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/";
const roleClaim =
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

// Keep the current tab usable if storage is blocked or full.
let storageAvailable = true;
let memoryEntry = null;
const authStorage = {
  getItem(key) {
    if (!storageAvailable) return memoryEntry;
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (error) {
      if (!(error instanceof SyntaxError)) storageAvailable = false;
      return null;
    }
  },
  setItem(key, entry) {
    memoryEntry = entry;
    if (!storageAvailable) return;
    try {
      localStorage.setItem(key, JSON.stringify(entry));
    } catch {
      storageAvailable = false;
    }
  },
  removeItem(key) {
    memoryEntry = null;
    try {
      localStorage.removeItem(key);
    } catch {
      storageAvailable = false;
    }
  },
};

export function readSession(tokens) {
  const { accessToken, refreshToken, refreshTokenExpiryTime } = tokens ?? {};
  if (
    typeof accessToken !== "string" ||
    typeof refreshToken !== "string" ||
    !refreshToken.trim() ||
    typeof refreshTokenExpiryTime !== "string" ||
    !Number.isFinite(Date.parse(refreshTokenExpiryTime))
  ) {
    return null;
  }

  try {
    const parts = accessToken.split(".");
    if (parts.length !== 3 || parts.some((part) => !part)) return null;

    const payload = parts[1].replaceAll("-", "+").replaceAll("_", "/");
    const bytes = Uint8Array.from(atob(payload), (character) =>
      character.charCodeAt(0),
    );
    // Claims from the JWT are used for display. The API enforces authorization.
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    const name = claims[claimPrefix + "name"];
    const id = claims[claimPrefix + "nameidentifier"];
    const email = claims[claimPrefix + "emailaddress"];
    if (
      !name ||
      typeof name !== "string" ||
      !id ||
      !Number.isFinite(claims.exp)
    ) {
      return null;
    }

    const roles = [claims[roleClaim]]
      .flat()
      .filter((role) => typeof role === "string");
    const role =
      ["Admin", "Manager"].find((value) => roles.includes(value)) ?? roles[0];
    return {
      accessToken,
      refreshToken,
      refreshTokenExpiryTime,
      accessExpiresAt: claims.exp * 1000,
      account: {
        id,
        name,
        email: typeof email === "string" ? email : null,
        role,
        roles,
      },
    };
  } catch {
    return null;
  }
}

export const selectIsAdmin = (state) => state.session?.account.role === "Admin";

export const useAuthStore = create(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
    }),
    {
      name: authStorageKey,
      storage: authStorage,
      partialize: ({ session }) => ({
        session: session && {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          refreshTokenExpiryTime: session.refreshTokenExpiryTime,
        },
      }),
      merge: (stored, current) => ({
        ...current,
        session: readSession(stored?.session),
      }),
    },
  ),
);
