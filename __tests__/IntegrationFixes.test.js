/* eslint-env jest */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { RefreshControl, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppProvider,
  STORAGE_KEY_AUTH_TOKEN,
  normalizeServerCartItems,
} from '../src/context/AppContext';
import useAppContext from '../src/hooks/useAppContext';
import ProductDetailsScreen from '../src/screens/ProductDetails/ProductDetailsScreen';
import HomeScreen from '../src/screens/Home/HomeScreen';
import UnitSelector from '../src/components/products/UnitSelector';
import { getProductUnitOptions } from '../src/constants/mockData';
import {
  authAPI,
  addressAPI,
  cartAPI,
  categoryAPI,
  deliverySlotAPI,
  orderAPI,
  productAPI,
} from '../src/services';

jest.mock('react-native-svg', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: View,
    Svg: View,
    Path: View,
    Circle: View,
    Rect: View,
    G: View,
    Defs: View,
    LinearGradient: View,
    Stop: View,
  };
});

const mockNavigation = {
  navigate: jest.fn(),
  replace: jest.fn(),
  goBack: jest.fn(),
};

const extractText = node =>
  node
    .findAllByType(Text)
    .map(textNode =>
      Array.isArray(textNode.props.children)
        ? textNode.props.children.join('')
        : String(textNode.props.children ?? ''),
    )
    .join(' ');

const flushMicrotasks = async () => {
  await ReactTestRenderer.act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

describe('Phase 9: Production Integration Bug Fixes', () => {
  const originals = {
    getProductById: productAPI.getById,
    getAllCategories: categoryAPI.getAll,
    getAllProducts: productAPI.getAll,
    getFeaturedProducts: productAPI.getFeatured,
    getProfile: authAPI.getProfile,
    getCart: cartAPI.getCart,
    getAddresses: addressAPI.getAll,
    getOrders: orderAPI.getAll,
    getSlots: deliverySlotAPI.getSlots,
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  afterEach(() => {
    productAPI.getById = originals.getProductById;
    categoryAPI.getAll = originals.getAllCategories;
    productAPI.getAll = originals.getAllProducts;
    productAPI.getFeatured = originals.getFeaturedProducts;
    authAPI.getProfile = originals.getProfile;
    cartAPI.getCart = originals.getCart;
    addressAPI.getAll = originals.getAddresses;
    orderAPI.getAll = originals.getOrders;
    deliverySlotAPI.getSlots = originals.getSlots;
  });

  describe('1. ProductDetailsScreen repeated API fetching fix', () => {
    it('fetches product details once on mount, again on pull-to-refresh, and when productId changes', async () => {
      productAPI.getById = jest.fn(async id => ({
        data: {
          id,
          name: id === 5 ? 'Red Ripe Tomatoes' : 'Sweet Green Peas',
          price: '40.00',
          discount_price: '32.00',
          effective_price: '32.00',
          final_price: '32.00',
          unit: '1 kg',
          stock_quantity: 120,
          is_available: true,
          category_details: { id: 4, name: 'Daily Essentials' },
        },
      }));

      let renderer;
      await ReactTestRenderer.act(async () => {
        renderer = ReactTestRenderer.create(
          <AppProvider>
            <ProductDetailsScreen
              navigation={mockNavigation}
              route={{
                params: {
                  productId: 5,
                  product: { id: 5, name: 'Red Ripe Tomatoes', price: 40 },
                },
              }}
            />
          </AppProvider>,
        );
      });
      await flushMicrotasks();

      // Must only call once on initial mount (no infinite loop after setProduct)
      expect(productAPI.getById).toHaveBeenCalledTimes(1);
      expect(productAPI.getById).toHaveBeenCalledWith(5);

      // Deliberate pull-to-refresh fetches once more
      const refreshControl = renderer.root.findByType(RefreshControl);
      await ReactTestRenderer.act(async () => {
        await refreshControl.props.onRefresh();
      });
      await flushMicrotasks();

      expect(productAPI.getById).toHaveBeenCalledTimes(2);
      expect(productAPI.getById).toHaveBeenLastCalledWith(5);

      // Navigating to a different productId fetches the new product once
      await ReactTestRenderer.act(async () => {
        renderer.update(
          <AppProvider>
            <ProductDetailsScreen
              navigation={mockNavigation}
              route={{
                params: {
                  productId: 7,
                  product: { id: 7, name: 'Sweet Green Peas', price: 60 },
                },
              }}
            />
          </AppProvider>,
        );
      });
      await flushMicrotasks();

      expect(productAPI.getById).toHaveBeenCalledTimes(3);
      expect(productAPI.getById).toHaveBeenLastCalledWith(7);

      await ReactTestRenderer.act(async () => {
        renderer.unmount();
      });
    });
  });

  describe('2. HomeScreen Promise.allSettled error handling fix', () => {
    it('shows error banner with fallback disclaimer when all catalog requests fail, and clears it on retry success', async () => {
      const offlineErr = new Error('Network Error');
      categoryAPI.getAll = jest.fn().mockRejectedValue(offlineErr);
      productAPI.getAll = jest.fn().mockRejectedValue(offlineErr);
      productAPI.getFeatured = jest.fn().mockRejectedValue(offlineErr);

      let renderer;
      await ReactTestRenderer.act(async () => {
        renderer = ReactTestRenderer.create(
          <AppProvider>
            <HomeScreen navigation={mockNavigation} />
          </AppProvider>,
        );
      });
      await flushMicrotasks();

      const errorBanner = renderer.root.findByProps({
        testID: 'home-error-banner',
      });
      const bannerText = extractText(errorBanner);
      expect(bannerText).toContain('Showing offline sample catalog');
      expect(
        renderer.root.findAllByProps({ testID: 'home-loading-banner' }),
      ).toHaveLength(0);

      // Now mock live API recovery and press Retry
      categoryAPI.getAll = jest.fn().mockResolvedValue({
        data: [{ id: 4, name: 'Daily Essentials', slug: 'daily-essentials', image: null }],
      });
      productAPI.getAll = jest.fn().mockResolvedValue({
        data: {
          results: [
            {
              id: 5,
              name: 'Red Ripe Tomatoes',
              price: '40.00',
              discount_price: '32.00',
              stock_quantity: 120,
              is_available: true,
              image: null,
              category_details: { id: 4, name: 'Daily Essentials' },
            },
          ],
        },
      });
      productAPI.getFeatured = jest.fn().mockResolvedValue({
        data: { results: [] },
      });

      const retryButton = renderer.root.findByProps({
        testID: 'home-retry-button',
      });
      await ReactTestRenderer.act(async () => {
        retryButton.props.onPress();
      });
      await flushMicrotasks();

      expect(
        renderer.root.findAllByProps({ testID: 'home-error-banner' }),
      ).toHaveLength(0);

      await ReactTestRenderer.act(async () => {
        renderer.unmount();
      });
    });

    it('surfaces an error banner on partial section failure instead of failing silently', async () => {
      categoryAPI.getAll = jest.fn().mockRejectedValue({
        response: { status: 503, data: { detail: 'Categories temporarily unavailable' } },
      });
      productAPI.getAll = jest.fn().mockResolvedValue({
        data: {
          results: [
            {
              id: 4,
              name: 'Farm Fresh Potatoes',
              price: '35.00',
              stock_quantity: 150,
              is_available: true,
              image: null,
            },
          ],
        },
      });
      productAPI.getFeatured = jest.fn().mockResolvedValue({
        data: { results: [] },
      });

      let renderer;
      await ReactTestRenderer.act(async () => {
        renderer = ReactTestRenderer.create(
          <AppProvider>
            <HomeScreen navigation={mockNavigation} />
          </AppProvider>,
        );
      });
      await flushMicrotasks();

      const errorBanner = renderer.root.findByProps({
        testID: 'home-error-banner',
      });
      expect(extractText(errorBanner)).toContain(
        'Categories temporarily unavailable',
      );

      await ReactTestRenderer.act(async () => {
        renderer.unmount();
      });
    });
  });

  describe('3. AppContext cart image URL normalization', () => {
    it('normalizes relative, HTTP PythonAnywhere, HTTPS, and null cart image paths via resolveImageUrl', () => {
      const normalized = normalizeServerCartItems([
        {
          id: 11,
          product_id: 5,
          product_name: 'Red Ripe Tomatoes',
          product_price: '32.00',
          unit: '1 kg',
          quantity: 2,
          subtotal: '64.00',
          product_image: '/media/products/tomato.jpg',
        },
        {
          id: 12,
          product_id: 6,
          product_name: 'Green Cauliflower',
          product_price: '45.00',
          unit: '1 pc',
          quantity: 1,
          subtotal: '45.00',
          product_image: 'http://mdarsad5311.pythonanywhere.com/media/products/cauliflower.jpg',
        },
        {
          id: 13,
          product_id: 7,
          product_name: 'Sweet Green Peas',
          product_price: '60.00',
          unit: '500 g',
          quantity: 1,
          subtotal: '60.00',
          product_image: null,
        },
      ]);

      expect(normalized[5].product.image).toBe(
        'https://mdarsad5311.pythonanywhere.com/media/products/tomato.jpg',
      );
      expect(normalized[5].product.imageUrl).toBe(
        'https://mdarsad5311.pythonanywhere.com/media/products/tomato.jpg',
      );
      expect(normalized[6].product.image).toBe(
        'https://mdarsad5311.pythonanywhere.com/media/products/cauliflower.jpg',
      );
      expect(normalized[7].product.image).toBeNull();
      expect(normalized[7].product.imageUrl).toBeNull();
    });

    it('normalizes cart item images when verifySession hydrates backend cart', async () => {
      await AsyncStorage.setItem(STORAGE_KEY_AUTH_TOKEN, 'valid_token_abc');
      authAPI.getProfile = jest.fn().mockResolvedValue({
        data: {
          id: 1,
          username: 'tester',
          full_name: 'Test Customer',
          phone_number: '9876543210',
        },
      });
      cartAPI.getCart = jest.fn().mockResolvedValue({
        data: {
          items: [
            {
              id: 21,
              product_id: 7,
              product_name: 'Sweet Green Peas',
              product_price: '60.00',
              unit: '500 g',
              quantity: 2,
              subtotal: '120.00',
              product_image: '/media/products/peas.jpg',
            },
          ],
          final_total: '120.00',
        },
      });
      addressAPI.getAll = jest.fn().mockResolvedValue({ data: [] });
      orderAPI.getAll = jest.fn().mockResolvedValue({ data: [] });
      deliverySlotAPI.getSlots = jest.fn().mockResolvedValue({ data: [] });

      let contextRef;
      const Consumer = () => {
        contextRef = useAppContext();
        return null;
      };

      let renderer;
      await ReactTestRenderer.act(async () => {
        renderer = ReactTestRenderer.create(
          <AppProvider>
            <Consumer />
          </AppProvider>,
        );
      });
      await flushMicrotasks();

      await ReactTestRenderer.act(async () => {
        await contextRef.verifySession();
      });

      expect(contextRef.cart[7]).toBeDefined();
      expect(contextRef.cart[7].product.image).toBe(
        'https://mdarsad5311.pythonanywhere.com/media/products/peas.jpg',
      );
      expect(contextRef.cart[7].product.imageUrl).toBe(
        'https://mdarsad5311.pythonanywhere.com/media/products/peas.jpg',
      );

      await ReactTestRenderer.act(async () => {
        renderer.unmount();
      });
    });

    it('maps CartItemSerializer effective_price and item_subtotal cleanly and prevents NaN on invalid payloads', () => {
      const normalized = normalizeServerCartItems([
        {
          id: 31,
          product_id: 5,
          product_name: 'Red Ripe Tomatoes',
          product_slug: 'red-ripe-tomatoes',
          unit: '1 kg',
          price: '40.00',
          discount_price: '32.00',
          effective_price: '32.00',
          stock_quantity: 120,
          is_available: true,
          quantity: 3,
          item_subtotal: '96.00',
          product_image: null,
        },
        {
          id: 32,
          product_id: 99,
          product_name: 'Corrupted Row',
          unit: '',
          price: 'invalid',
          effective_price: undefined,
          quantity: 'bad',
          item_subtotal: null,
          product_image: null,
        },
      ]);

      expect(normalized[5].product.price).toBe(32);
      expect(normalized[5].product.originalPrice).toBe(40);
      expect(normalized[5].product.availableStock).toBe(120);
      expect(normalized[5].product.inStock).toBe(true);
      expect(normalized[5].quantity).toBe(3);
      expect(normalized[5].itemSubtotal).toBe(96);

      expect(Number.isNaN(normalized[99].product.price)).toBe(false);
      expect(Number.isNaN(normalized[99].itemSubtotal)).toBe(false);
      expect(normalized[99].product.price).toBe(0);
      expect(normalized[99].quantity).toBe(1);
      expect(normalized[99].itemSubtotal).toBe(0);
    });
  });

  describe('4. Phase 14 Option A: UnitSelector props & canonical server units', () => {
    it('restricts unit options to the single canonical server unit when backend provides no variants', () => {
      const options = getProductUnitOptions({
        id: 6,
        name: 'Green Cauliflower',
        price: 42,
        unit: '1 pc (600g)',
      });
      expect(options).toEqual([
        {
          id: 'canonical',
          label: '1 pc (600g)',
          value: '1 pc (600g)',
          price: 42,
          multiplier: 1,
        },
      ]);

      const explicitVariants = [
        { id: 'v1', label: '500g', value: '500g', price: 30, multiplier: 1 },
        { id: 'v2', label: '1kg', value: '1kg', price: 58, multiplier: 1 },
      ];
      expect(
        getProductUnitOptions({
          id: 7,
          name: 'Sweet Green Peas',
          price: 55,
          unit: '500g',
          variants: explicitVariants,
        }),
      ).toEqual(explicitVariants);
    });

    it('UnitSelector uses selectedOption / onSelectOption consistently inside ProductDetailsScreen', async () => {
      const onSelectOption = jest.fn();
      const opts = [
        { id: 'v1', label: '500g', value: '500g', price: 30, multiplier: 1 },
        { id: 'v2', label: '1kg', value: '1kg', price: 58, multiplier: 1 },
      ];

      let unitRenderer;
      await ReactTestRenderer.act(async () => {
        unitRenderer = ReactTestRenderer.create(
          <UnitSelector
            options={opts}
            selectedOption={opts[0]}
            onSelectOption={onSelectOption}
          />,
        );
      });

      const pill2 = unitRenderer.root.findByProps({ testID: 'unit-option-v2' });
      await ReactTestRenderer.act(async () => {
        pill2.props.onPress();
      });
      expect(onSelectOption).toHaveBeenCalledTimes(1);
      expect(onSelectOption).toHaveBeenCalledWith(opts[1]);

      await ReactTestRenderer.act(async () => {
        unitRenderer.unmount();
      });

      productAPI.getById = jest.fn().mockResolvedValue({
        data: {
          id: 6,
          name: 'Green Cauliflower',
          price: '50.00',
          discount_price: '42.00',
          effective_price: '42.00',
          final_price: '42.00',
          unit: '1 pc (600g)',
          stock_quantity: 35,
          is_available: true,
        },
      });

      let detailsRenderer;
      await ReactTestRenderer.act(async () => {
        detailsRenderer = ReactTestRenderer.create(
          <AppProvider>
            <ProductDetailsScreen
              navigation={mockNavigation}
              route={{ params: { productId: 6 } }}
            />
          </AppProvider>,
        );
      });
      await flushMicrotasks();

      const selector = detailsRenderer.root.findByType(UnitSelector);
      expect(selector.props.selectedOption).toEqual(
        expect.objectContaining({ label: '1 pc (600g)', price: 42 }),
      );
      expect(typeof selector.props.onSelectOption).toBe('function');
      expect(selector.props.options).toHaveLength(1);

      await ReactTestRenderer.act(async () => {
        detailsRenderer.unmount();
      });
    });
  });
});
