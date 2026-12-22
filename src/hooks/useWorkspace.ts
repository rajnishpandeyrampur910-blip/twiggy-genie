"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/client-api";
import type { Cart, OrderView, PublicUser } from "@/lib/ui-types";

const emptyCart: Cart = { restaurantId: null, items: [], subtotal: 0 };

export function useWorkspace() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const notify = useCallback((message: string) => setNotice(message), []);

  useEffect(() => {
    let active = true;
    api<{ user: PublicUser | null }>("/api/auth/session").then((r) => { if (active) setUser(r.user); })
      .catch((e: unknown) => {
        if (active && !(e instanceof ApiError && e.status === 401)) setSessionError("Could not check your session.");
      })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [sessionAttempt]);

  function retrySession() {
    setSessionError(""); setReady(false); setSessionAttempt((n) => n + 1);
  }

  const refreshCart = useCallback(async () => {
    if (!user) return;
    try { setCart(await api<Cart>("/api/cart")); }
    catch (e) { notify(e instanceof Error ? e.message : "Could not refresh cart."); }
  }, [user, notify]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    api<Cart>("/api/cart").then((next) => { if (active) setCart(next); })
      .catch((e: unknown) => { if (active) notify(e instanceof Error ? e.message : "Could not load cart."); });
    const loadOrders = () => {
      void api<{ orders: OrderView[] }>("/api/orders").then((r) => { if (active) setOrders(r.orders); })
        .catch((e: unknown) => {
          if (active && e instanceof ApiError && e.status === 401) {
            setUser(null); setCart(emptyCart); setOrders([]);
          }
        });
    };
    loadOrders();
    const timer = window.setInterval(loadOrders, 4000);
    return () => { active = false; window.clearInterval(timer); };
  }, [user, notify]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const recordOrder = useCallback((order: OrderView) => {
    setOrders((previous) => {
      const next = [order, ...previous.filter((o) => o.orderId !== order.orderId)].slice(0, 20);
      return next;
    });
    void refreshCart();
  }, [refreshCart]);

  async function action<T>(fn: () => Promise<T>): Promise<T | null> {
    setBusy(true);
    try { return await fn(); }
    catch (e) { notify(e instanceof Error ? e.message : "Something went wrong."); return null; }
    finally { setBusy(false); }
  }

  async function authenticate(email: string, password: string, name?: string, address?: string) {
    return action(async () => {
      const result = await api<{ user: PublicUser }>(name ? "/api/auth/signup" : "/api/auth/login", "POST",
        { email, password, ...(name ? { name, ...(address?.trim() ? { address: address.trim() } : {}) } : {}) });
      setUser(result.user);
      setCart(emptyCart); setOrders([]);
      notify(name ? "Account created." : "Signed in successfully.");
      return result.user;
    });
  }
  function acceptSession(next: PublicUser) {
    if (user?.id !== next.id) { setCart(emptyCart); setOrders([]); }
    setUser(next);
    notify("Account updated.");
  }
  async function logout() {
    return action(async () => {
      await api("/api/auth/logout", "POST");
      setUser(null); setCart(emptyCart); setOrders([]); notify("Signed out.");
      return true;
    });
  }
  async function updateProfile(data: Partial<Pick<PublicUser, "name" | "email" | "city" | "address" | "diet" | "allergens" | "defaultBudget">>) {
    return action(async () => {
      const result = await api<{ user: PublicUser }>("/api/profile", "PATCH", data);
      setUser(result.user); notify("Profile saved."); return result.user;
    });
  }
  async function addDish(dishId: string, quantity = 1) {
    return action(async () => {
      const next = await api<Cart>("/api/cart", "POST", { dishId, quantity });
      setCart(next); notify("Added to your cart."); return next;
    });
  }
  async function addCombo(items: { dishId: string; quantity: number }[], maxTotal?: number) {
    return action(async () => {
      const next = await api<Cart>("/api/cart/combo", "POST", { items, maxTotal });
      setCart(next); notify("Added to your cart."); return next;
    });
  }
  async function setQuantity(dishId: string, quantity: number) {
    await action(async () => setCart(await api<Cart>("/api/cart", "PATCH", { dishId, quantity })));
  }
  async function clearCart() {
    await action(async () => { setCart(await api<Cart>("/api/cart", "DELETE")); notify("Cart cleared."); });
  }
  async function place(confirmationId: string, confirmHighValue: boolean) {
    return action(async () => {
      const order = await api<OrderView>("/api/orders", "POST", { confirmationId, confirmHighValue });
      recordOrder(order); notify("Order placed."); return order;
    });
  }
  async function cancel(orderId: string, confirmedRefundPaise?: number) {
    return action(async () => {
      const order = await api<OrderView>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, "POST",
        confirmedRefundPaise === undefined ? undefined : { confirmedRefundPaise });
      setOrders((previous) => previous.map((o) => o.orderId === orderId ? order : o));
      notify("Order cancelled.");
      return order;
    });
  }
  return { user, cart, orders, notice, ready, sessionError, retrySession, busy, notify, authenticate, acceptSession, logout, updateProfile,
    addDish, addCombo, setQuantity, clearCart, place, cancel, refreshCart, recordOrder };
}

export type Workspace = ReturnType<typeof useWorkspace>;
