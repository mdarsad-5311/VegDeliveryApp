import React from 'react';
import Ionicons from 'react-native-vector-icons/Ionicons';
import colors from '../../constants/colors';

export const ICON_SIZES = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
};

export const AppIcon = ({
  name,
  size = 'md',
  color = colors.textPrimary,
  style,
}) => {
  const resolvedSize = typeof size === 'number' ? size : ICON_SIZES[size] || ICON_SIZES.md;
  return <Ionicons name={name} size={resolvedSize} color={color} style={style} />;
};

export default AppIcon;
