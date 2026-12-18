import { create } from "zustand";
export const modes = [
  "Orbit",
  "Isometric",
  "Tour",
  "Drone",
  "Street",
  "Drive",
  "Harbour",
];
export const useView = create(() => ({
  theme: 0,
  quality: 1,
  mode: 0,
  reset: 0,
  selected: 0,
  cut: 3000,
  monitor: false,
  skip: false,
  event: "",
  room: "",
}));
export const set = useView.setState;
export const view = useView.getState;
export function reset() {
  set({ reset: view().reset + 1, selected: 0, mode: 0, room: "" });
}
export const keys = new Set<string>();
