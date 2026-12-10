import { create } from "zustand";
import {
  demoFileId,
  initialParameters,
  initialPermissions,
  initialRoles,
  initialUsers,
} from "./demoData.js";

const initialState = {
  users: initialUsers,
  roles: initialRoles,
  permissions: initialPermissions,
  parameters: initialParameters,
  files: { [demoFileId]: { name: "guide.txt", size: 104 } },
  preview: null,
  userPosition: null,
};

export const useDemoStore = create((set) => ({
  ...initialState,
  reset: () => set(initialState),
  setUsers: (update) => set((state) => ({ users: update(state.users) })),
  setRoles: (update) => set((state) => ({ roles: update(state.roles) })),
  setPermissions: (update) =>
    set((state) => ({ permissions: update(state.permissions) })),
  setParameters: (update) =>
    set((state) => ({ parameters: update(state.parameters) })),
  setFiles: (update) => set((state) => ({ files: update(state.files) })),
  setPreview: (preview) => set({ preview }),
  setUserPosition: (userPosition) => set({ userPosition }),
}));
