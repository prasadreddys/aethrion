import { useEffect, useRef } from 'react';

/**
 * W4-03: no handling existed for a wallet disconnect (or account
 * change) while a transaction was in flight. Receipt polling is by
 * hash via the public client, so a disconnect did not stop
 * confirmation tracking — and the old account's tx could render as
 * "confirmed" for the new account while the post-confirmation
 * refetch refreshed reads for the new address.
 *
 * Call this in every component that owns write hooks, passing a
 * reset that clears those hooks (useWriteContract reset + the
 * in-flight refs). When the connected address changes — including a
 * disconnect to undefined — the in-flight tx state is discarded, so
 * one account's transaction is never attributed to another.
 * The reset is a no-op when nothing is in flight, so the initial
 * connect (undefined -> address) is harmless.
 */
export function useResetTxOnAccountChange(
  address: string | undefined,
  reset: () => void,
) {
  const prevAddress = useRef(address);
  const resetRef = useRef(reset);
  // Keep the latest reset without reading a ref during render
  // (react-hooks/refs): update it in an effect instead.
  useEffect(() => {
    resetRef.current = reset;
  });
  useEffect(() => {
    if (prevAddress.current !== address) {
      prevAddress.current = address;
      resetRef.current();
    }
  }, [address]);
}
