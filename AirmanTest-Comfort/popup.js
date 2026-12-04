const controls = document.querySelector('#controls');
const status = document.querySelector('#status');
const fields = Object.fromEntries(Object.keys(defaults).map((key) => [key, document.getElementById(key)]));

function showValues() {
  for (const key of ['textSize', 'figureBrightness']) {
    document.getElementById(key + 'Value').value = fields[key].value + '%';
  }
}

function render(settings) {
  for (const [key, field] of Object.entries(fields)) {
    if (field.type === 'checkbox') field.checked = settings[key];
    else field.value = settings[key];
  }
  showValues();
}

let writes = Promise.resolve();

function save() {
  const value = Object.fromEntries(Object.entries(fields).map(([key, field]) => [
    key, field.type === 'checkbox' ? field.checked : field.type === 'range' ? field.valueAsNumber : field.value
  ]));
  value.appearanceVersion = 2;
  writes = writes.then(() => chrome.storage.local.set({ [settingsKey]: normalizeSettings(value) }))
    .then(() => { status.textContent = ''; })
    .catch(() => { status.textContent = 'Could not save your settings. Try again.'; });
}

controls.addEventListener('input', showValues);
controls.addEventListener('change', save);
document.querySelector('#reset').addEventListener('click', () => {
  render(defaults);
  save();
});

chrome.storage.local.get(settingsKey).then((result) => {
  render(normalizeSettings(result[settingsKey]));
  controls.disabled = false;
}).catch(() => {
  status.textContent = 'Could not load your settings. Reopen this panel to try again.';
});
