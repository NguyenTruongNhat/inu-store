import { useEffect, useRef, useState } from "react";

// Every panel owns its request so leaving the page also stops the transfer.
export function useFileTransfer() {
  const controller = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => controller.current?.abort(), []);

  async function run(action) {
    if (controller.current) return;
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setError("");
    try {
      await action(request.signal);
    } catch (failure) {
      if (!request.signal.aborted)
        setError(failure.message || "The request failed.");
    } finally {
      if (controller.current === request) controller.current = null;
      if (!request.signal.aborted) setBusy(false);
    }
  }
  function cancel() {
    controller.current?.abort();
    controller.current = null;
    setBusy(false);
    setError("");
  }
  return { busy, error, setError, run, cancel };
}
