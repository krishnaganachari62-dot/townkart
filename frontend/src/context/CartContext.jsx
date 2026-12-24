import React, { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('sl_cart');
      return saved ? JSON.parse(saved) : { shop: null, items: [] };
    } catch {
      return { shop: null, items: [] };
    }
  });

  useEffect(() => {
    localStorage.setItem('sl_cart', JSON.stringify(cart));
  }, [cart]);

  const addItem = (shop, product) => {
    setCart((prev) => {
      // If adding from a different shop, replace cart after confirmation or cleanly switch
      if (prev.shop && prev.shop.id !== shop.id && prev.items.length > 0) {
        const confirmSwitch = window.confirm(
          `Your cart has items from "${prev.shop.name}". Clear cart and add from "${shop.name}"?`
        );
        if (!confirmSwitch) return prev;
        return {
          shop: {
            id: shop.id,
            name: shop.name,
            delivery_available: shop.delivery_available,
            pickup_available: shop.pickup_available,
            delivery_fee: shop.delivery_fee,
            min_order_amount: shop.min_order_amount,
          },
          items: [{ product, quantity: 1 }],
        };
      }

      const existingIdx = prev.items.findIndex((i) => i.product.id === product.id);
      let nextItems;
      if (existingIdx >= 0) {
        nextItems = prev.items.map((item, idx) =>
          idx === existingIdx
            ? { ...item, quantity: Math.min(item.quantity + 1, product.stock_qty || 50) }
            : item
        );
      } else {
        nextItems = [...prev.items, { product, quantity: 1 }];
      }

      return {
        shop: {
          id: shop.id,
          name: shop.name,
          delivery_available: shop.delivery_available,
          pickup_available: shop.pickup_available,
          delivery_fee: shop.delivery_fee,
          min_order_amount: shop.min_order_amount,
        },
        items: nextItems,
      };
    });
  };

  const updateQty = (productId, delta) => {
    setCart((prev) => {
      const nextItems = prev.items
        .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
      return {
        shop: nextItems.length > 0 ? prev.shop : null,
        items: nextItems,
      };
    });
  };

  const clearCart = () => setCart({ shop: null, items: [] });

  const itemCount = cart.items.reduce((acc, i) => acc + i.quantity, 0);
  const subtotal = cart.items.reduce((acc, i) => acc + Number(i.product.price_inr) * i.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addItem, updateQty, clearCart, itemCount, subtotal }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
