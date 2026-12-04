(() => {
  function apply(value) {
    const root = document.documentElement;
    const settings = normalizeSettings(value);
    if (!settings.enabled) {
      root.removeAttribute('data-airman-comfort');
      root.removeAttribute('data-airman-motion');
      root.style.removeProperty('--airman-text-scale');
      root.style.removeProperty('--airman-figure-light');
      return;
    }

    root.dataset.airmanComfort = settings.theme;
    root.toggleAttribute('data-airman-motion', settings.reduceMotion);
    root.style.setProperty('--airman-text-scale', settings.textSize / 100);
    root.style.setProperty('--airman-figure-light', settings.figureBrightness / 100);
  }

  let receivedChange = false;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[settingsKey]) {
      receivedChange = true;
      apply(changes[settingsKey].newValue);
    }
  });

  chrome.storage.local.get(settingsKey).then((result) => {
    if (!receivedChange) apply(result[settingsKey]);
  });
})();
