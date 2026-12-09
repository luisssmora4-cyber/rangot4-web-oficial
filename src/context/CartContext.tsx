import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export interface CartItem {
  code: string;
  name: string;
  image: string;
  size: string;
  qty: number;
  price: number;
}

interface CartContextValue {
  items: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addItem: (item: CartItem, openDrawer?: boolean) => void;
  updateQty: (code: string, size: string, delta: number) => void;
  removeItem: (code: string, size: string) => void;
  clearCart: () => void;
  totalQty: number;
  totalAmount: number;
  selectedTexture: string | null;
  setSelectedTexture: (tex: string | null) => void;
  recommendedSize: string | null;
  setRecommendedSize: (size: string | null) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedTexture, setSelectedTexture] = useState<string | null>(null);
  const [recommendedSize, setRecommendedSize] = useState<string | null>(null);

  const addItem = useCallback((incoming: CartItem, openDrawer = true) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.code === incoming.code && i.size === incoming.size);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(999, next[idx].qty + incoming.qty) };
        return next;
      }
      return [...prev, incoming];
    });
    if (openDrawer) setCartOpen(true);
  }, []);

  const updateQty = useCallback((code: string, size: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((it) => (it.code === code && it.size === size ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0),
    );
  }, []);

  const removeItem = useCallback((code: string, size: string) => {
    setItems((prev) => prev.filter((it) => !(it.code === code && it.size === size)));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalQty = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);
  const totalAmount = useMemo(() => items.reduce((s, i) => s + i.qty * i.price, 0), [items]);

  const value = useMemo(
    () => ({
      items,
      cartOpen,
      setCartOpen,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      totalQty,
      totalAmount,
      selectedTexture,
      setSelectedTexture,
      recommendedSize,
      setRecommendedSize,
    }),
    [items, cartOpen, addItem, updateQty, removeItem, clearCart, totalQty, totalAmount, selectedTexture, recommendedSize],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
