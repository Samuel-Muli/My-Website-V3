// Run before styles load, including when the browser restricts storage.
try {
  if (localStorage.getItem('theme') === 'dark') document.documentElement.dataset.theme = 'dark';
} catch { /* Keep the default theme. */ }
