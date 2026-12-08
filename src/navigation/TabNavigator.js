import React from 'react';
import { Text, StyleSheet, View, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HomeScreen from '../screens/Home/HomeScreen';
import CategoriesScreen from '../screens/Categories/CategoriesScreen';
import CartScreen from '../screens/Cart/CartScreen';
import FavoritesScreen from '../screens/Favorites/FavoritesScreen';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import colors from '../constants/colors';
import typography from '../constants/typography';
import AppIcon from '../components/common/AppIcon';
import useAppContext from '../hooks/useAppContext';

const Tab = createBottomTabNavigator();

const TabIcon = ({ name, focused, badgeCount }) => {
  const icons = {
    Home: focused ? 'home' : 'home-outline',
    Categories: focused ? 'grid' : 'grid-outline',
    Cart: focused ? 'cart' : 'cart-outline',
    Favorites: focused ? 'heart' : 'heart-outline',
    Profile: focused ? 'person' : 'person-outline',
  };

  return (
    <View style={styles.iconContainer}>
      <AppIcon
        name={icons[name] || 'ellipse-outline'}
        size={22}
        color={focused ? colors.primary : colors.textSecondary}
      />
      {badgeCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {badgeCount > 99 ? '99+' : badgeCount}
          </Text>
        </View>
      )}
      {focused && <View style={styles.activeDot} />}
    </View>
  );
};

const getTabBarIcon = (routeName, cartCount, favoritesCount) => {
  return function RouteTabBarIcon({ focused }) {
    let badge = 0;
    if (routeName === 'Cart') {
      badge = cartCount;
    } else if (routeName === 'Favorites') {
      badge = favoritesCount;
    }
    return (
      <TabIcon
        name={routeName}
        focused={focused}
        badgeCount={badge}
      />
    );
  };
};

export const TabNavigator = () => {
  const { cartCount, favorites } = useAppContext();
  const insets = useSafeAreaInsets();

  // Dynamic bottom inset handling for physical devices:
  // On Android with 3-button navigation, insets.bottom is typically 48-56dp.
  // On Android with gesture navigation, insets.bottom is typically 16-24dp.
  // We ensure a robust minimum safe area padding so labels and icons are never covered.
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 8);
  const barHeight = 56 + bottomInset;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: getTabBarIcon(route.name, cartCount, favorites?.length || 0),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.borderLight,
          borderTopWidth: 1,
          height: barHeight,
          paddingBottom: bottomInset + 2,
          paddingTop: 6,
          elevation: 12,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -3 },
          shadowOpacity: 0.08,
          shadowRadius: 6,
        },
        tabBarLabelStyle: styles.tabBarLabel,
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Categories" component={CategoriesScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Favorites" component={FavoritesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarLabel: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    marginTop: 2,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: 32,
    height: 26,
  },
  iconText: {
    fontSize: 21,
  },
  focusedIconText: {
    transform: [{ scale: 1.15 }],
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
    marginTop: 2,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: colors.error,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  badgeText: {
    color: colors.textInverse,
    fontSize: 9,
    fontWeight: typography.weights.bold,
  },
});

export default TabNavigator;
