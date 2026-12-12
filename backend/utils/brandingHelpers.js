const BrandingSettings = require('../models/BrandingSettings');

const DEFAULT_BRANDING = {
  appName: 'HOOYrent',
  tagline: 'Verified home rentals',
  logoUrl: '',
  fontFamily: 'inter',
  fontSize: 'sm',
  controlSize: 'default',
  radius: 0.625,
  colors: {
    light: {
      primary: '#1E3A5F',
      primaryForeground: '#FFFFFF',
      secondary: '#F1F3F6',
      secondaryForeground: '#1E3A5F',
      accent: '#EEF2F7',
      accentForeground: '#1E3A5F',
      background: '#F8F9FB',
      foreground: '#0F172A',
      muted: '#F1F3F6',
      mutedForeground: '#475569',
      destructive: '#DC2626',
      border: '#E2E8F0',
      input: '#CBD5E1',
      ring: '#1E3A5F',
      card: '#FFFFFF',
      cardForeground: '#0F172A',
      brand: '#F07C22',
      brandForeground: '#001C3B',
      sidebar: '#1E3A5F',
      sidebarForeground: '#FFFFFF',
    },
    dark: {
      primary: '#92ACD8',
      primaryForeground: '#001C3B',
      secondary: '#1E293B',
      secondaryForeground: '#E2E8F0',
      accent: '#1E293B',
      accentForeground: '#F8FAFC',
      background: '#0B1320',
      foreground: '#F8FAFC',
      muted: '#1E293B',
      mutedForeground: '#94A3B8',
      destructive: '#EF4444',
      border: '#23334D',
      input: '#2D405E',
      ring: '#F07C22',
      card: '#111C2E',
      cardForeground: '#F8FAFC',
      brand: '#F07C22',
      brandForeground: '#001C3B',
      sidebar: '#0F1A2B',
      sidebarForeground: '#F8FAFC',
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
