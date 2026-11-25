(function () {
  try {
    var stored = window.localStorage.getItem('seriesvault-theme');
    if (stored !== 'light' && stored !== 'dark') {
      stored = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    document.documentElement.dataset.theme = stored;
    document.documentElement.style.colorScheme = stored;
  } catch (error) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
