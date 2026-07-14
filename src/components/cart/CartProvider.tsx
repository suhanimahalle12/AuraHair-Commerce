"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";
import type { CartView } from "@/lib/cartService";
import type { ApiErrorBody } from "@/lib/api";

interface CartContextValue {
  cart: CartView | null;
  pending: boolean;
  /** Increments on every successful add — drives the header icon pulse. */
  bump: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (slug: string, sku: string, quantity?: number) => Promise<boolean>;
  updateItem: (sku: string, quantity: number) => Promise<void>;
  removeItem: (sku: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as ApiErrorBody;
    return body.error.message;
  } catch {
    return "Something went wrong. Please try again.";
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [cart, setCart] = useState<CartView | null>(null);
  const [pending, setPending] = useState(false);
  const [bump, setBump] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) setCart((await res.json()) as CartView);
    } catch {
      // Network hiccup: keep the last known cart rather than blanking the UI.
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addItem = useCallback(
    async (slug: string, sku: string, quantity = 1): Promise<boolean> => {
      setPending(true);
      try {
        const res = await fetch("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, sku, quantity }),
        });
        if (!res.ok) {
          toast(await readError(res), "error");
          return false;
        }
        setCart((await res.json()) as CartView);
        setBump((b) => b + 1);
        toast("Added to your ritual.");
        return true;
      } catch {
        toast("We couldn't reach the cart just now. Please try again.", "error");
        return false;
      } finally {
        setPending(false);
      }
    },
    [toast],
  );

  const updateItem = useCallback(
    async (sku: string, quantity: number) => {
      setPending(true);
      try {
        const res = await fetch("/api/cart/items", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sku, quantity }),
        });
        if (res.ok) setCart((await res.json()) as CartView);
        else toast(await readError(res), "error");
      } catch {
        toast("We couldn't update the cart just now.", "error");
      } finally {
        setPending(false);
      }
    },
    [toast],
  );

  const removeItem = useCallback(
    async (sku: string) => {
      setPending(true);
      try {
        const res = await fetch(`/api/cart/items?sku=${encodeURIComponent(sku)}`, {
          method: "DELETE",
        });
        if (res.ok) setCart((await res.json()) as CartView);
        else toast(await readError(res), "error");
      } catch {
        toast("We couldn't update the cart just now.", "error");
      } finally {
        setPending(false);
      }
    },
    [toast],
  );

  return (
    <CartContext.Provider
      value={{ cart, pending, bump, drawerOpen, setDrawerOpen, addItem, updateItem, removeItem, refresh }}
    >
      {children}
    </CartContext.Provider>
  );
}
