import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import colors from '../../constants/colors';
import typography from '../../constants/typography';
import { spacing, borderRadius } from '../../constants/theme';
import useAppContext from '../../hooks/useAppContext';
import { ProductCard } from '../../components/home';
import { productAPI, normalizeProduct, formatApiError } from '../../services';

export const FavoritesScreen = ({ navigation }) => {
  const { favorites } = useAppContext();

  const [catalogProducts, setCatalogProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState(null);

  const fetchLiveProducts = useCallback(async (isPullRefresh = false) => {
    if (isPullRefresh) {
      setRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setApiError(null);

    try {
      const res = await productAPI.getAll({ page_size: 100 });
      const raw = Array.isArray(res.data)
        ? res.data
        : res.data?.results || [];
      setCatalogProducts(raw.map(normalizeProduct).filter(Boolean));
    } catch (err) {
      setApiError(formatApiError(err));
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveProducts();
    const unsubscribe = navigation?.addListener?.('focus', () => {
      fetchLiveProducts(true);
    });
    return unsubscribe;
  }, [fetchLiveProducts, navigation]);

  const favoriteProducts = useMemo(() => {
    const favoriteIds = new Set((favorites || []).map(id => String(id)));
    return catalogProducts.filter(
      p => p && p.isActive !== false && favoriteIds.has(String(p.id)),
    );
  }, [catalogProducts, favorites]);

  const unavailableCount = useMemo(() => {
    if (!favorites || favorites.length === 0 || isLoading || apiError) {
      return 0;
    }
    return Math.max(0, favorites.length - favoriteProducts.length);
  }, [favorites, favoriteProducts.length, isLoading, apiError]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>My Favorites ❤️</Text>
          <Text style={styles.subtitle}>
            {favoriteProducts.length} vegetable
            {favoriteProducts.length === 1 ? '' : 's'} saved
          </Text>
        </View>

        {isLoading && catalogProducts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading saved vegetables...</Text>
          </View>
        ) : apiError && catalogProducts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📡</Text>
            <Text style={styles.emptyTitle}>Unable to Load Favorites</Text>
            <Text style={styles.emptySubtitle}>
              {typeof apiError === 'string'
                ? apiError
                : 'Please check your internet connection and try again.'}
            </Text>
            <TouchableOpacity
              style={styles.exploreButton}
              activeOpacity={0.8}
              onPress={() => fetchLiveProducts()}>
              <Text style={styles.exploreText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : favoriteProducts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🤍</Text>
            <Text style={styles.emptyTitle}>No Favorites Yet</Text>
            <Text style={styles.emptySubtitle}>
              {unavailableCount > 0
                ? 'Your previously saved items are no longer available in the catalog.'
                : 'Tap the heart icon on any vegetable or fruit card to save it here for quick ordering.'}
            </Text>
            <TouchableOpacity
              style={styles.exploreButton}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('Home')}>
              <Text style={styles.exploreText}>Explore Vegetables</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchLiveProducts(true)}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }>
            {unavailableCount > 0 && (
              <View style={styles.noticeBanner}>
                <Text style={styles.noticeText}>
                  {unavailableCount} saved item
                  {unavailableCount === 1 ? ' is' : 's are'} no longer available in the catalog.
                </Text>
              </View>
            )}
            <View style={styles.grid}>
              {favoriteProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="grid"
                  onPress={p =>
                    navigation.navigate('ProductDetails', {
                      product: p,
                      productId: p.id,
                    })
                  }
                />
              ))}
            </View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyIcon: {
    fontSize: 54,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  exploreButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  exploreText: {
    color: colors.textInverse,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  loadingText: {
    marginTop: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  noticeBanner: {
    backgroundColor: '#FFF3E0',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#FFE0B2',
  },
  noticeText: {
    fontSize: typography.sizes.xs,
    color: '#E65100',
  },
});

export default FavoritesScreen;
