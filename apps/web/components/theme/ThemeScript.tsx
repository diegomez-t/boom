"use client"

const script = `(function () {
  var KEY = "boom:theme";
  var media = window.matchMedia("(prefers-color-scheme: dark)");
  var pref = "system";
  try {
    var stored = localStorage.getItem(KEY);
    if (stored === "light" || stored === "dark") pref = stored;
  } catch (e) {}
  // Reads documentElement each time: a locale change renders a new <html>.
  function apply() {
    document.documentElement.setAttribute("data-theme", pref === "system" ? (media.matches ? "dark" : "light") : pref);
  }
  window.__boomApplyTheme = apply;
  window.__boomSetTheme = function (next) {
    pref = next;
    try { localStorage.setItem(KEY, next); } catch (e) {}
    apply();
  };
  media.addEventListener("change", function () { if (pref === "system") apply(); });
  apply();
})();`

/**
 * Applies the theme before the first paint. Only the server-rendered copy
 * runs: React never executes a <script> it renders on the client (e.g. when
 * a locale change re-renders the layout), and warns about it unless the
 * script is a data block. So the client renders it as text/plain; the
 * attribute differs from the server's on purpose, hence the suppression.
 */
export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? undefined : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: script }}
    />
  )
}
