const BrandingSettings = require('../models/BrandingSettings');

// Colours are a copy of frontend/src/styles/tokens.css; change both together.
const DEFAULT_BRANDING = {
  appName: 'HooyRent',
  tagline: 'SaaS template and dashboard',
  logoUrl: '',
  fontFamily: 'inter',
  fontSize: 'base',
  controlSize: 'default',
  radius: 0.75,
  colors: {
    light: {
      primary: '#F97316',
      primaryForeground: '#161C2E',
      secondary: '#161C2E',
      secondaryForeground: '#FFFFFF',
      accent: '#EEF1F8',
      accentForeground: '#161C2E',
      background: '#FFFFFF',
      foreground: '#161C2E',
      muted: '#EEF1F8',
      mutedForeground: '#646E83',
      destructive: '#B42318',
      border: '#E3E7EF',
      input: '#818B9F',
      ring: '#EA580C',
      card: '#FFFFFF',
      cardForeground: '#161C2E',
    },
    dark: {
      primary: '#F97316',
      primaryForeground: '#161C2E',
      secondary: '#232C47',
      secondaryForeground: '#F4F6FA',
      accent: '#1B2440',
      accentForeground: '#F4F6FA',
      background: '#0C1020',
      foreground: '#F4F6FA',
      muted: '#1B2440',
      mutedForeground: '#8D97B0',
      destructive: '#FDA29B',
      border: '#2A3558',
      input: '#616E94',
      ring: '#FB923C',
      card: '#141B33',
      cardForeground: '#F4F6FA',
    },
  },
};

function mergeWithDefaults(settings) {
  if (!settings || typeof settings !== 'object') {
    return {
      ...DEFAULT_BRANDING,
      colors: {
        light: { ...DEFAULT_BRANDING.colors.light },
        dark: { ...DEFAULT_BRANDING.colors.dark },
      },
    };
  }

  return {
    ...DEFAULT_BRANDING,
    ...settings,
    colors: {
      light: {
        ...DEFAULT_BRANDING.colors.light,
        ...(settings.colors?.light ?? {}),
      },
      dark: {
        ...DEFAULT_BRANDING.colors.dark,
        ...(settings.colors?.dark ?? {}),
      },
    },
  };
}

function resolveClientId(clientId) {
  const parsed = Number(clientId);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

async function getBrandingForClient(clientId) {
  const id = resolveClientId(clientId);
  const row = await BrandingSettings.findOne({
    where: { record_client_id: id },
  });

  if (!row?.settings_json) {
    return mergeWithDefaults(null);
  }

  try {
    return mergeWithDefaults(JSON.parse(row.settings_json));
  } catch {
    return mergeWithDefaults(null);
  }
}

module.exports = {
  DEFAULT_BRANDING,
  mergeWithDefaults,
  resolveClientId,
  getBrandingForClient,
};
