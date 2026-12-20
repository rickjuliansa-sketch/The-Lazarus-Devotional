import { Platform } from 'react-native';

export const colors = {
  paper: '#F7F1E6',
  card: '#FFFCF6',
  ink: '#2B2320',
  muted: '#7A6D63',
  line: '#E6DCCB',
  wine: '#7B1E24',
  gold: '#B08A3E',
  goldSoft: '#F1E6CC',
};

export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });
