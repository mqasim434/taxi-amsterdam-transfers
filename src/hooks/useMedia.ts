import { useEffect, useState } from "react";

export function useMedia(query: string, fallback = false) {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : fallback,
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

export function useBookingDesktop() {
  return !useMedia("(width < 640px), (width < 1024px) and (height <= 500px)", true);
}

export function useLg() {
  return useMedia("(min-width: 1024px)", true);
}
