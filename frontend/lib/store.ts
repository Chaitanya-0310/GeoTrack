import { create } from "zustand";
import type { LayerState, FilterState, VesselPosition, RealtimePosition } from "./types";

interface MapState {
  viewState: {
    longitude: number;
    latitude: number;
    zoom: number;
    pitch: number;
    bearing: number;
  };
  is3D: boolean;
  setViewState: (viewState: Partial<MapState["viewState"]>) => void;
  toggle3D: () => void;
}

interface LayerStore {
  layers: LayerState;
  toggleLayer: (layer: keyof LayerState) => void;
}

interface FilterStore {
  filters: FilterState;
  setVesselTypes: (types: string[]) => void;
  setCountries: (countries: string[]) => void;
  setDateRange: (range: [string, string]) => void;
  setSpeedRange: (range: [number, number]) => void;
  resetFilters: () => void;
}

interface VesselStore {
  vessels: VesselPosition[];
  realtimePositions: Map<string, RealtimePosition>;
  setVessels: (vessels: VesselPosition[]) => void;
  updateRealtimePosition: (position: RealtimePosition) => void;
}

interface PlaybackStore {
  isPlaying: boolean;
  currentTime: number;
  playbackSpeed: number;
  togglePlayback: () => void;
  setCurrentTime: (time: number) => void;
  setPlaybackSpeed: (speed: number) => void;
}

type GeoTrackStore = MapState & LayerStore & FilterStore & VesselStore & PlaybackStore;

const DEFAULT_VIEW = {
  longitude: 5.0,
  latitude: 56.0,
  zoom: 4.5,
  pitch: 0,
  bearing: 0,
};

const DEFAULT_FILTERS: FilterState = {
  vesselTypes: [],
  countries: [],
  dateRange: ["2023-01-01", "2023-03-31"],
  speedRange: [0, 50],
};

export const useGeoTrackStore = create<GeoTrackStore>((set) => ({
  // Map state
  viewState: DEFAULT_VIEW,
  is3D: false,
  setViewState: (partial) =>
    set((state) => ({ viewState: { ...state.viewState, ...partial } })),
  toggle3D: () =>
    set((state) => ({
      is3D: !state.is3D,
      viewState: {
        ...state.viewState,
        pitch: state.is3D ? 0 : 45,
      },
    })),

  // Layer state
  layers: {
    hexDensity: true,
    vesselTrips: true,
    voyageArcs: true,
    portMarkers: true,
  },
  toggleLayer: (layer) =>
    set((state) => ({
      layers: { ...state.layers, [layer]: !state.layers[layer] },
    })),

  // Filter state
  filters: DEFAULT_FILTERS,
  setVesselTypes: (types) =>
    set((state) => ({ filters: { ...state.filters, vesselTypes: types } })),
  setCountries: (countries) =>
    set((state) => ({ filters: { ...state.filters, countries: countries } })),
  setDateRange: (range) =>
    set((state) => ({ filters: { ...state.filters, dateRange: range } })),
  setSpeedRange: (range) =>
    set((state) => ({ filters: { ...state.filters, speedRange: range } })),
  resetFilters: () => set({ filters: DEFAULT_FILTERS }),

  // Vessel state
  vessels: [],
  realtimePositions: new Map(),
  setVessels: (vessels) => set({ vessels }),
  updateRealtimePosition: (position) =>
    set((state) => {
      const updated = new Map(state.realtimePositions);
      updated.set(position.mmsi, position);
      return { realtimePositions: updated };
    }),

  // Playback state
  isPlaying: false,
  currentTime: 0,
  playbackSpeed: 1,
  togglePlayback: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setCurrentTime: (time) => set({ currentTime: time }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
}));
