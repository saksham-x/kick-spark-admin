// Applies the saved admin theme before first paint (kept external so CSP can stay script-src 'self').
try {
  if (localStorage.getItem('ks-admin-theme') === 'dark') document.documentElement.classList.add('dark');
} catch {
  // Storage unavailable: default light theme.
}
