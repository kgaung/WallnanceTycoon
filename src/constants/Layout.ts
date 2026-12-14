import { Dimensions } from 'react-native';

const width = Dimensions.get('window').width;
const height = Dimensions.get('window').height;

export default {
  window: {
    width,
    height,
  },
  isSmallDevice: width < 375,
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    sm: 10,
    md: 18,
    lg: 24,
    xl: 32,
    pill: 100,
  },
  shadows: {
    small: {
      shadowColor: '#51412F',
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 2,
    },
    medium: {
      shadowColor: '#51412F',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.14,
      shadowRadius: 5,
      elevation: 4,
    },
    large: {
      shadowColor: '#51412F',
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.18,
      shadowRadius: 8,
      elevation: 8,
    },
  },
};