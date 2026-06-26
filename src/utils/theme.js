export const COLORS = {
  primary: '#1677FF',
  primaryDark: '#0958D9',
  primaryLight: '#E6F0FF',
  accent: '#00B96B',
  danger: '#FF4D4F',
  warning: '#FAAD14',
  bg: '#F5F7FA',
  card: '#FFFFFF',
  text: '#1A1A2E',
  textSecondary: '#8C8C8C',
  border: '#E8ECF0',
  white: '#FFFFFF',
};

export const FONTS = {
  regular: { fontFamily: 'System', fontWeight: '400' },
  medium: { fontFamily: 'System', fontWeight: '500' },
  semibold: { fontFamily: 'System', fontWeight: '600' },
  bold: { fontFamily: 'System', fontWeight: '700' },
};

export const SHADOW = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#1677FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
  },
};

export const formatYen = (amount) => `¥${Number(amount || 0).toLocaleString('ja-JP')}`;
