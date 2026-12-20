import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/core/storage/persist-storage';

const PROMO_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface CheckoutPreferences {
  /** Last email used at checkout, pre-filled next time (same as the website). */
  lastEmail: string;
  savedPromo: { code: string; savedAt: number } | null;
  /** Display currency for the "≈ local price" hint. Charges are always in USD. */
  currency: string;
  rememberEmail: (email: string) => void;
  savePromo: (code: string) => void;
  clearPromo: () => void;
  setCurrency: (currency: string) => void;
}

export const useCheckoutPreferences = create<CheckoutPreferences>()(
  persist(
    (set) => ({
      lastEmail: '',
      savedPromo: null,
      currency: 'USD',
      rememberEmail: (email) => set({ lastEmail: email.trim() }),
      savePromo: (code) => set({ savedPromo: { code: code.trim().toUpperCase(), savedAt: Date.now() } }),
      clearPromo: () => set({ savedPromo: null }),
      setCurrency: (currency) => set({ currency }),
    }),
    { name: 'checkout-preferences', storage: persistStorage },
  ),
);

/** A saved promo code is applied automatically for 30 days. */
export function activePromo(saved: CheckoutPreferences['savedPromo'], now = Date.now()): string | null {
  return saved && now - saved.savedAt < PROMO_TTL_MS ? saved.code : null;
}

export const DISPLAY_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'TRY', 'AED', 'JPY'] as const;
