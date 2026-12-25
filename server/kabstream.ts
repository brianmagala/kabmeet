// Kabstream: live streams to study with.
// Registered from server.ts. Data lives in store.state.streams, which is missing in older data files.
import type { RouteDeps } from './deps';
import { store } from './store';

export interface StreamsData {}

export function streamsData(): StreamsData {
  return (store.state.streams ??= {});
}

export function registerKabstreamRoutes(_deps: RouteDeps): void {}
