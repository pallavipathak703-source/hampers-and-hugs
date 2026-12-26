import React, { createContext, useContext, useState, useEffect } from 'react';
import { useConfig } from './ConfigContext';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { settings } = useConfig();

  // Load initial cart from localStorage
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('hnh_cart');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [toastMessage, setToastMessage] = useState(null);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('hnh_cart', JSON.stringify(cart));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cart]);

  const showToast = (message, type = 'success') => {
    setToastMessage({ message, type, id: Date.now() });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  /**
   * Add ready-made or custom hamper to cart
   */
  const addToCart = (item) => {
    setCart((prevCart) => {
      // If it's a ready-made hamper with identical ID and variants, increment quantity
      if (item.itemType === 'ready_made' && item.productId) {
        const existingIndex = prevCart.findIndex(
          (cartItem) =>
            cartItem.itemType === 'ready_made' &&
            cartItem.productId === item.productId &&
            JSON.stringify(cartItem.selectedVariants || {}) === JSON.stringify(item.selectedVariants || {})
        );

        if (existingIndex > -1) {
          const updated = [...prevCart];
          updated[existingIndex].quantity += item.quantity || 1;
          showToast(`Updated quantity for "${item.name}"`);
          return updated;
        }
      }

      // Otherwise, add as new unique cart entry
      const newCartItem = {
        ...item,
        cartId: 'item_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        quantity: item.quantity || 1,
      };

      showToast(`Added "${item.name}" to your hamper cart! 🌸`);
      return [...prevCart, newCartItem];
    });
  };

  const updateQuantity = (cartId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(cartId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => (item.cartId === cartId ? { ...item, quantity } : item))
    );
  };

  const removeFromCart = (cartId) => {
    setCart((prevCart) => {
      const itemToRemove = prevCart.find((i) => i.cartId === cartId);
      if (itemToRemove) {
        showToast(`Removed "${itemToRemove.name}" from cart`, 'info');
      }
      return prevCart.filter((item) => item.cartId !== cartId);
    });
  };

  const clearCart = () => {
    setCart([]);
  };

  // Calculations
  const itemCount = cart.reduce((total, item) => total + (item.quantity || 1), 0);

  const subtotal = cart.reduce((sum, item) => {
    return sum + (item.price || 0) * (item.quantity || 1);
  }, 0);

  const freeShippingThreshold = settings?.freeShippingThreshold ?? 1499;
  const defaultShippingFee = Number(settings?.defaultShippingFee ?? 100);

  // Shipping rule:
  // - Ready-made hampers already include shipping (₹0).
  // - Customised hampers apply the configured shipping charge once per order.
  const hasCustomHamper = cart.some((item) => item.itemType === 'custom_hamper');
  const shippingFee = cart.length === 0 ? 0 : hasCustomHamper ? defaultShippingFee : 0;
  const isFreeShipping = shippingFee === 0;
  const grandTotal = subtotal + shippingFee;
  const amountNeededForFreeShipping = 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        subtotal,
        shippingFee,
        defaultShippingFee,
        hasCustomHamper,
        grandTotal,
        isFreeShipping,
        freeShippingThreshold,
        amountNeededForFreeShipping,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
