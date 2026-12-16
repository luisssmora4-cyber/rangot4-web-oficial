import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { MAX_ORDER_QTY, type ColorSwatch } from "@/data/catalog";

export interface CartItem {
  code: string;
  name: string;
  image: string;
  size: string;
  qty: number;
  price: number;
  isTexture?: boolean;
}

export interface GroupedCartModel {
  code: string;
  name: string;
  image: string;
  price: number;
  isTexture?: boolean;
  totalQty: number;
  subtotal: number;
  entries: { size: string; qty: number }[];
}

export interface ModelColorOverride {
  toneId: string;
  label: string;
  swatches: ColorSwatch[];
}

export function groupCartItems(items: CartItem[]): GroupedCartModel[] {
  const map = new Map<string, GroupedCartModel>();
  for (const item of items) {
    let g = map.get(item.code);
    if (!g) {
      g = {
        code: item.code,
        name: item.name,
        image: item.image,
        price: item.price,
        isTexture: item.isTexture,
        totalQty: 0,
        subtotal: 0,
        entries: [],
      };
      map.set(item.code, g);
    }
    g.entries.push({ size: item.size, qty: item.qty });
    g.totalQty += item.qty;
    g.subtotal += item.qty * item.price;
  }
  return Array.from(map.values());
}

interface CartContextValue {
  items: CartItem[];
  groupedItems: GroupedCartModel[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addItem: (item: CartItem, openDrawer?: boolean) => void;
  updateQty: (code: string, size: string, delta: number) => void;
  setQty: (code: string, size: string, qty: number) => void;
  removeItem: (code: string, size: string) => void;
  removeModel: (code: string) => void;
  clearCart: () => void;
  totalQty: number;
  totalAmount: number;
  selectedTexture: string | null;
  recommendedSize: string | null;
  setRecommendedSize: (size: string | null) => void;
  /** Tonos aprobados elegidos únicamente para la facturación/ficha del pedido actual (no altera la base interna) */
  colorOverrides: Record<string, ModelColorOverride>;
  setModelColorOverride: (code: string, override: ModelColorOverride | null) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [recommendedSize, setRecommendedSize] = useState<string | null>(null);
  const [colorOverrides, setColorOverrides] = useState<Record<string, ModelColorOverride>>({});

  const addItem = useCallback((incoming: CartItem, openDrawer = true) => {
    const safeIncomingQty = Math.min(MAX_ORDER_QTY, Math.max(1, Math.round(incoming.qty)));
    setItems((prev) => {
      if(incoming.isTexture && prev.some(i=>i.isTexture && i.code===incoming.code)) return prev;
      const idx = prev.findIndex((i) => i.code === incoming.code && i.size === incoming.size);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(MAX_ORDER_QTY, next[idx].qty + safeIncomingQty) };
        return next;
      }
      return [...prev, { ...incoming, qty: safeIncomingQty }];
    });
    if (openDrawer) setCartOpen(true);
  }, []);

  const updateQty = useCallback((code: string, size: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((it) =>
          it.code === code && it.size === size
            ? { ...it, qty: it.isTexture ? 1 : Math.min(MAX_ORDER_QTY, it.qty + delta) }
            : it,
        )
        .filter((it) => it.qty > 0),
    );
  }, []);

  const setQty = useCallback((code: string, size: string, qty: number) => {
    const clean = Math.min(MAX_ORDER_QTY, Math.max(0, Math.round(qty)));
    setItems((prev) =>
      clean <= 0
        ? prev.filter((it) => !(it.code === code && it.size === size))
        : prev.map((it) => (it.code === code && it.size === size ? { ...it, qty: it.isTexture ? 1 : clean } : it)),
    );
  }, []);

  const removeItem = useCallback((code: string, size: string) => {
    setItems((prev) => prev.filter((it) => !(it.code === code && it.size === size)));
  }, []);

  const removeModel = useCallback((code: string) => {
    setItems((prev) => prev.filter((it) => it.code !== code));
    setColorOverrides((prev) => {
      if (!(code in prev)) return prev;
      const copy = { ...prev };
      delete copy[code];
      return copy;
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setColorOverrides({});
  }, []);

  const setModelColorOverride = useCallback((code: string, override: ModelColorOverride | null) => {
    setColorOverrides((prev) => {
      if (!override) {
        const copy = { ...prev };
        delete copy[code];
        return copy;
      }
      return { ...prev, [code]: override };
    });
  }, []);

  const selectedTexture = useMemo(() => items.filter(i=>i.isTexture).map(i=>`${i.name} (${i.code})`).join(", ") || null,[items]);
  const groupedItems = useMemo(() => groupCartItems(items), [items]);
  const totalQty = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);
  const totalAmount = useMemo(() => items.reduce((s, i) => s + i.qty * i.price, 0), [items]);

  const value = useMemo(
    () => ({
      items,
      groupedItems,
      cartOpen,
      setCartOpen,
      addItem,
      updateQty,
      setQty,
      removeItem,
      removeModel,
      clearCart,
      totalQty,
      totalAmount,
      selectedTexture,
      recommendedSize,
      setRecommendedSize,
      colorOverrides,
      setModelColorOverride,
    }),
    [
      items,
      groupedItems,
      cartOpen,
      addItem,
      updateQty,
      setQty,
      removeItem,
      removeModel,
      clearCart,
      totalQty,
      totalAmount,
      selectedTexture,
      recommendedSize,
      colorOverrides,
      setModelColorOverride,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
