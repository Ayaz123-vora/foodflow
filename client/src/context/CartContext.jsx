import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const CART_STORAGE_KEY = 'foodflow_cart_v1';

function buildCartItemKey(foodId, selectedCustomizations = []) {
  if (!selectedCustomizations || selectedCustomizations.length === 0) {
    return foodId;
  }
  const sorted = [...selectedCustomizations]
    .map((c) => `${c.groupName}:${c.optionName}`)
    .sort()
    .join('|');
  return `${foodId}__${sorted}`;
}

export function CartProvider({ children }) {
  const { showToast } = useToast();

  const [cartState, setCartState] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore corrupted storage
    }
    return { restaurant: null, items: [] };
  });

  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [pendingConflict, setPendingConflict] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartState));
  }, [cartState]);

  const subtotal = useMemo(() => {
    return cartState.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
  }, [cartState.items]);

  const deliveryFee = cartState.items.length > 0 && cartState.restaurant
    ? Number(cartState.restaurant.deliveryFee || 0)
    : 0;

  // Re-validate discount locally if subtotal drops below coupon minimum
  useEffect(() => {
    if (!appliedCoupon || cartState.items.length === 0) {
      setDiscount(0);
      if (cartState.items.length === 0) setAppliedCoupon(null);
      return;
    }
    if (subtotal < (appliedCoupon.minOrderAmount || 0)) {
      setAppliedCoupon(null);
      setDiscount(0);
    }
  }, [subtotal, appliedCoupon, cartState.items.length]);

  const totalAmount = Math.max(0, subtotal + deliveryFee - discount);

  const totalItemsCount = useMemo(() => {
    return cartState.items.reduce((sum, item) => sum + item.quantity, 0);
  }, [cartState.items]);

  const commitAddItem = (foodItem, restaurantInfo, selectedCustomizations = [], quantity = 1, specialInstructions = '') => {
    const extraPrice = selectedCustomizations.reduce(
      (sum, c) => sum + Number(c.extraPrice || 0),
      0
    );
    const unitPrice = Number(foodItem.price) + extraPrice;
    const key = buildCartItemKey(foodItem._id, selectedCustomizations);

    setCartState((prev) => {
      const existingIndex = prev.items.findIndex((i) => i.key === key);
      let updatedItems;

      if (existingIndex > -1) {
        updatedItems = prev.items.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      } else {
        updatedItems = [
          ...prev.items,
          {
            key,
            foodItem: foodItem._id,
            name: foodItem.name,
            image: foodItem.image,
            isVegetarian: foodItem.isVegetarian,
            basePrice: Number(foodItem.price),
            unitPrice,
            quantity,
            selectedCustomizations,
            specialInstructions,
          },
        ];
      }

      return {
        restaurant: {
          _id: restaurantInfo._id,
          name: restaurantInfo.name,
          deliveryFee: restaurantInfo.deliveryFee,
          minimumOrder: restaurantInfo.minimumOrder,
          city: restaurantInfo.city,
        },
        items: updatedItems,
      };
    });

    showToast(`Added ${foodItem.name} to cart`, 'success');
  };

  const addItem = (
    foodItem,
    restaurantInfo,
    selectedCustomizations = [],
    quantity = 1,
    specialInstructions = ''
  ) => {
    if (!foodItem.isAvailable) {
      showToast('This item is currently unavailable.', 'error');
      return;
    }

    // Enforce single-restaurant cart rule
    if (
      cartState.restaurant &&
      cartState.items.length > 0 &&
      cartState.restaurant._id !== restaurantInfo._id
    ) {
      setPendingConflict({
        foodItem,
        restaurantInfo,
        selectedCustomizations,
        quantity,
        specialInstructions,
      });
      return;
    }

    commitAddItem(
      foodItem,
      restaurantInfo,
      selectedCustomizations,
      quantity,
      specialInstructions
    );
  };

  const resolveConflictReplace = () => {
    if (!pendingConflict) return;
    const {
      foodItem,
      restaurantInfo,
      selectedCustomizations,
      quantity,
      specialInstructions,
    } = pendingConflict;

    const extraPrice = selectedCustomizations.reduce(
      (sum, c) => sum + Number(c.extraPrice || 0),
      0
    );
    const unitPrice = Number(foodItem.price) + extraPrice;
    const key = buildCartItemKey(foodItem._id, selectedCustomizations);

    setAppliedCoupon(null);
    setDiscount(0);
    setCartState({
      restaurant: {
        _id: restaurantInfo._id,
        name: restaurantInfo.name,
        deliveryFee: restaurantInfo.deliveryFee,
        minimumOrder: restaurantInfo.minimumOrder,
        city: restaurantInfo.city,
      },
      items: [
        {
          key,
          foodItem: foodItem._id,
          name: foodItem.name,
          image: foodItem.image,
          isVegetarian: foodItem.isVegetarian,
          basePrice: Number(foodItem.price),
          unitPrice,
          quantity,
          selectedCustomizations,
          specialInstructions,
        },
      ],
    });
    setPendingConflict(null);
    showToast(`Cart updated with items from ${restaurantInfo.name}`, 'success');
  };

  const cancelConflict = () => {
    setPendingConflict(null);
  };

  const increaseQuantity = (key) => {
    setCartState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.key === key ? { ...item, quantity: item.quantity + 1 } : item
      ),
    }));
  };

  const decreaseQuantity = (key) => {
    setCartState((prev) => {
      const nextItems = prev.items
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0);
      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems,
      };
    });
  };

  const removeItem = (key) => {
    setCartState((prev) => {
      const nextItems = prev.items.filter((item) => item.key !== key);
      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems,
      };
    });
  };

  const clearCart = () => {
    setCartState({ restaurant: null, items: [] });
    setAppliedCoupon(null);
    setDiscount(0);
  };

  const loadReorderItems = (restaurantInfo, validatedItems) => {
    setAppliedCoupon(null);
    setDiscount(0);
    const items = validatedItems.map((entry) => {
      const extraPrice = (entry.selectedCustomizations || []).reduce(
        (sum, c) => sum + Number(c.extraPrice || 0),
        0
      );
      return {
        key: buildCartItemKey(entry.foodItem._id, entry.selectedCustomizations),
        foodItem: entry.foodItem._id,
        name: entry.foodItem.name,
        image: entry.foodItem.image,
        isVegetarian: entry.foodItem.isVegetarian,
        basePrice: Number(entry.foodItem.price),
        unitPrice: Number(entry.foodItem.price) + extraPrice,
        quantity: entry.quantity,
        selectedCustomizations: entry.selectedCustomizations || [],
        specialInstructions: entry.specialInstructions || '',
      };
    });

    setCartState({
      restaurant: {
        _id: restaurantInfo._id,
        name: restaurantInfo.name,
        deliveryFee: restaurantInfo.deliveryFee,
        minimumOrder: restaurantInfo.minimumOrder,
        city: restaurantInfo.city,
      },
      items,
    });
  };

  const applyCoupon = async (code) => {
    if (!cartState.restaurant) {
      throw new Error('Add items to cart before applying a promo code.');
    }
    const res = await api.post('/coupons/validate', {
      code,
      subtotal,
      restaurantId: cartState.restaurant._id,
    });
    setAppliedCoupon(res.data.coupon);
    setDiscount(res.data.discount);
    showToast(`Promo ${res.data.coupon.code} applied!`, 'success');
    return res.data;
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setDiscount(0);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems: cartState.items,
        restaurant: cartState.restaurant,
        subtotal,
        deliveryFee,
        discount,
        appliedCoupon,
        totalAmount,
        totalItemsCount,
        pendingConflict,
        isDrawerOpen,
        setIsDrawerOpen,
        addItem,
        removeItem,
        increaseQuantity,
        decreaseQuantity,
        clearCart,
        loadReorderItems,
        resolveConflictReplace,
        cancelConflict,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
