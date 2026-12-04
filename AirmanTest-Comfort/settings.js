const settingsKey = 'comfortSettings';

const defaults = Object.freeze({
  enabled: true,
  theme: 'dusk',
  textSize: 110,
  figureBrightness: 75,
  reduceMotion: true
});

function boundedNumber(value, min, max, fallback) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function normalizeSettings(value) {
  const settings = { ...defaults, ...value };
  if (value && value.appearanceVersion !== 2) {
    settings.theme = defaults.theme;
    settings.figureBrightness = defaults.figureBrightness;
  }
  return {
    appearanceVersion: 2,
    enabled: settings.enabled !== false,
    theme: ['sand', 'slate', 'dusk'].includes(settings.theme) ? settings.theme : defaults.theme,
    textSize: boundedNumber(settings.textSize, 100, 140, defaults.textSize),
    figureBrightness: boundedNumber(settings.figureBrightness, 60, 100, defaults.figureBrightness),
    reduceMotion: settings.reduceMotion !== false
  };
}
