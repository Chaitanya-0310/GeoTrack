import { useQuery } from "@tanstack/react-query";
import {
  fetchVesselPositions,
  fetchPortActivity,
  fetchVoyageArcs,
  fetchFleetSummary,
  fetchPorts,
  fetchRoutePerformance,
} from "./supabase";
import type { FilterState } from "./types";

export function useVessels(filters?: Partial<FilterState>) {
  return useQuery({
    queryKey: ["vessels", filters],
    queryFn: () => fetchVesselPositions(2000),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

export function usePorts(country?: string) {
  return useQuery({
    queryKey: ["ports", country],
    queryFn: () => fetchPorts(country),
    staleTime: 5 * 60_000,
  });
}

export function usePortActivity(country?: string) {
  return useQuery({
    queryKey: ["port-activity", country],
    queryFn: () => fetchPortActivity(country),
    staleTime: 5 * 60_000,
  });
}

export function useVoyageArcs(limit = 500) {
  return useQuery({
    queryKey: ["voyage-arcs", limit],
    queryFn: () => fetchVoyageArcs(limit),
    staleTime: 5 * 60_000,
  });
}

export function useFleetSummary() {
  return useQuery({
    queryKey: ["fleet-summary"],
    queryFn: fetchFleetSummary,
    staleTime: 5 * 60_000,
  });
}

export function useRoutePerformance() {
  return useQuery({
    queryKey: ["route-performance"],
    queryFn: fetchRoutePerformance,
    staleTime: 5 * 60_000,
  });
}
