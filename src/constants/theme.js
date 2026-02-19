export const Colors = {
  background: '#F5EFE0',
  surface: '#FBF6EC',
  surfaceRaised: '#F0E8D5',
  primary: '#2D7A6F',
  secondary: '#4A9488',
  accent: '#D4A84B',
  accentSoft: '#EDD89A',
  textPrimary: '#2C2416',
  textSecondary: '#6B5B47',
  textMuted: '#A89070',
  divider: '#E2D5BC',
  shadow: 'rgba(44, 36, 22, 0.08)',
  white: '#FFFFFF',
  error: '#C0392B',
  success: '#27AE60',
  warning: '#F39C12',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const Typography = {
  h1: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  body: {
    fontSize: 15,
    fontWeight: '400',
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  bodyMedium: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400',
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  small: {
    fontSize: 11,
    fontWeight: '400',
    color: Colors.textMuted,
    lineHeight: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  number: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  numberLarge: {
    fontSize: 48,
    fontWeight: '700',
    color: Colors.primary,
  },
};

export const Shadows = {
  card: {
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardRaised: {
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 5,
  },
  subtle: {
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
};
