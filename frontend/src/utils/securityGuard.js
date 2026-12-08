/**
 * Production runtime hardening to deter casual inspection,
 * prevent clickjacking, and suppress debug console output.
 */
export function initSecurityGuard() {
  if (typeof window === "undefined") return;

  // Prevent clickjacking by breaking out of unauthorized iframes
  try {
    if (window.top !== window.self) {
      window.top.location = window.self.location;
    }
  } catch {
    // Cross-origin frame access blocked by browser
  }

  if (process.env.NODE_ENV !== "production") {
    return;
  }

  // Silence non-error console methods in production so tokens/payloads are not logged
  const noop = () => {};
  console.log = noop;
  console.debug = noop;
  console.info = noop;
  console.warn = noop;
  console.table = noop;

  // Deter casual right-click and DevTools shortcuts in production
  document.addEventListener("contextmenu", (event) => {
    event.preventDefault();
  });

  document.addEventListener("keydown", (event) => {
    const key = event.key?.toUpperCase();
    const ctrlOrMeta = event.ctrlKey || event.metaKey;

    if (
      key === "F12" ||
      (ctrlOrMeta && event.shiftKey && (key === "I" || key === "J" || key === "C")) ||
      (ctrlOrMeta && key === "U")
    ) {
      event.preventDefault();
    }
  });
}
