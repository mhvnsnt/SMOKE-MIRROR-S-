export const defaultSettings = {
  lookSensitivity: 1.0,
  controllerDeadzone: 0.25, // Lyra default deadzone
  lookSmoothing: true,
  invertY: false,
  vibration: true,
  touchLookSensitivity: 1.0
};

export function loadSettings() {
  try {
    const saved = localStorage.getItem('sm_settings');
    if (saved) return { ...defaultSettings, ...JSON.parse(saved) };
  } catch (e) {}
  return defaultSettings;
}

export function saveSettings(settings) {
  localStorage.setItem('sm_settings', JSON.stringify(settings));
}
