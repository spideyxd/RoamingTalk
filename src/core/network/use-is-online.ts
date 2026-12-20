import { useNetworkState } from 'expo-network';

/** `true` while online, `false` when known offline, `undefined` before the first reading. */
export function useIsOnline(): boolean | undefined {
  const state = useNetworkState();
  if (state.isConnected === undefined) return undefined;
  return Boolean(state.isConnected && state.isInternetReachable !== false);
}
