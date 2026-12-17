import React, { createContext, useContext, useState, useEffect } from 'react';
import { getDemoSession } from '../lib/demo-auth';
import { BOOKINGS_CHANGED_EVENT, type PaymentStatus } from '../lib/booking-payments';
import type {
  BookingQuote,
  CancellationRequest,
  MealPreference,
} from '../lib/customer-bookings';
import type { EstimatedBreakdown, EstimateTransport } from '../lib/trip-estimate';
import type { PackageRates } from '../data/package-rates';
import type { StayTier } from '../data/stays';
import { readStoredPhone } from "../lib/phone";
import { cleanBookingArray } from "../lib/deleted-bookings";
import { supabase } from "../lib/supabase";
import { loadCustomerProfile, phoneSelectorCountryCode, saveCustomerProfile } from "../lib/customer-profile";

export interface Booking {
  id: string;
  destination: string;
  packageTitle: string;
  date: string;
  guests: number;
  price: string;
  totalCost?: string;
  customerName?: string;
  email?: string;
  phone?: string;
  phoneCountryCode?: string;
  phoneVerified?: boolean;
  phoneVerifiedAt?: string;
  otpMode?: "demo" | "sms";
  bookedAt?: string;
  totalAmount?: number;
  advanceAmount?: number;
  balanceAmount?: number;
  advancePercent?: number;
  paymentStatus?: PaymentStatus;
  advanceReference?: string;
  advanceSubmittedAt?: string;
  advanceReceivedAt?: string;
  balanceReceivedAt?: string;
  policyAcceptedAt?: string;
  refundCutoffDays?: number;
  refundPercent?: number;
  statusHistory?: Array<{ status: string; at: string }>;
  cancellationRequest?: CancellationRequest;
  nights?: number;
  tripDays?: number;
  rooms?: number;
  selectedNearby?: string[];
  stayOptionId?: string;
  stayName?: string;
  stayArea?: string;
  stayTier?: StayTier;
  pricePerNightAtBooking?: number;
  priceSource?: "estimate";
  transportMode?: string;
  estimatedBreakdown?: EstimatedBreakdown;
  ratesSnapshot?: PackageRates;
  mealPreference?: MealPreference;
  quote?: BookingQuote;
  quoteHistory?: BookingQuote[];
  estimateInput?: {
    destinationId: string;
    distanceKm: number;
    transport: EstimateTransport;
    nights: number;
    rooms?: number;
    stay: { tier: StayTier; estimatedPricePerRoomPerNight: number };
    comfortStayPrice?: number;
    selectedNearby?: string[];
  };
  status: 'Confirmed' | 'Upcoming' | 'Completed' | 'Cancelled';
}

export interface Review {
  id: string;
  destination: string;
  rating: number;
  comment: string;
  date: string;
}

interface WanderContextType {
  wishlist: string[];
  toggleWishlist: (item: string) => void;
  bookings: Booking[];
  addBooking: (booking: Omit<Booking, 'id' | 'status'>) => void;
  cancelBooking: (id: string) => void;
  reviews: Review[];
  addReview: (review: Omit<Review, 'id' | 'date'>) => void;
  userProfile: {
    name: string;
    email: string;
    phone: string;
    phoneCountryCode: string;
    bio: string;
  };
  updateProfile: (data: {
    name: string;
    email: string;
    phone: string;
    phoneCountryCode: string;
    bio: string;
  }) => Promise<void>;
}

const WanderContext = createContext<WanderContextType | undefined>(undefined);

type UserProfile = WanderContextType['userProfile'];

type StoredProfile = {
  name: string;
  email: string;
  phone: string;
  phoneCountryCode?: string;
  bio: string;
};

const DEFAULT_WISHLIST: string[] = ['Santorini Escape', 'Swiss Alps Luxury'];

const DEFAULT_REVIEWS: Review[] = [
  { id: 'R1', destination: 'Kyoto Zen Heritage', rating: 5, comment: 'Unforgettable luxury experience arranged by Wanderworldz!', date: '2026-10-20' }
];

const DEFAULT_PROFILE: StoredProfile = {
  name: 'Dharsini',
  email: 'dharsini@wanderworldz.com',
  phone: '+91 98765 43210',
  bio: 'Luxury travel enthusiast exploring hidden gems across the globe.'
};

/**
 * `window.localStorage` does not exist while TanStack Start prerenders on the
 * server, so every read and write in this module goes through this guard.
 */
function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage?.getItem === "function";
}

function readStored<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function readStoredArray<T>(key: string, fallback: T[]): T[] {
  const value = readStored<unknown>(key, null);
  return Array.isArray(value) ? (value as T[]) : fallback;
}

function writeStored(key: string, value: unknown): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A full or blocked storage must never break the provider.
  }
}

/** Rebuilds the phone fields the app expects from whatever was stored. */
function withSavedPhone(profile: StoredProfile): UserProfile {
  const savedPhone = readStoredPhone(profile.phone, profile.phoneCountryCode);
  return {
    name: profile.name,
    email: profile.email,
    bio: profile.bio,
    phone: savedPhone.e164,
    phoneCountryCode: savedPhone.countryCode
  };
}

/**
 * A visitor who is not signed in makes Supabase return `AuthSessionMissingError`
 * from `getUser()`. That is the expected state, not a failure to report.
 */
function isAuthSessionMissing(
  error: { name?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.name === "AuthSessionMissingError") return true;
  return /auth session missing/i.test(error.message ?? "");
}

function loadSavedBookings(): Booking[] {
  if (!canUseStorage()) return [];
  try {
    const saved = window.localStorage.getItem("wwz_bookings");
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      writeStored("wwz_bookings", []);
      return [];
    }
    const clean = cleanBookingArray(parsed as Booking[]);
    if (clean.length !== parsed.length) writeStored("wwz_bookings", clean);
    return clean;
  } catch {
    writeStored("wwz_bookings", []);
    return [];
  }
}

export const WanderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // First render always uses the same defaults the server rendered. Anything
  // saved in this browser is read afterwards, in the mount effect below.
  const [wishlist, setWishlist] = useState<string[]>(DEFAULT_WISHLIST);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>(DEFAULT_REVIEWS);
  const [userProfile, setUserProfile] = useState<UserProfile>(() => withSavedPhone(DEFAULT_PROFILE));
  const [hydrated, setHydrated] = useState(false);

  const skipInitialBookingsSaveRef = React.useRef(true);

  // Loading here rather than in a useState initialiser keeps server rendering
  // and the first client render identical, and avoids touching storage at all
  // when `window` is missing.
  useEffect(() => {
    setWishlist(readStoredArray('wwz_wishlist', DEFAULT_WISHLIST));
    setBookings(loadSavedBookings());
    setReviews(readStoredArray('wwz_reviews', DEFAULT_REVIEWS));

    const stored = readStored<Partial<StoredProfile> | null>('wwz_profile', null);
    const savedProfile = withSavedPhone({
      name: stored?.name ?? DEFAULT_PROFILE.name,
      email: stored?.email ?? DEFAULT_PROFILE.email,
      phone: stored?.phone ?? DEFAULT_PROFILE.phone,
      bio: stored?.bio ?? DEFAULT_PROFILE.bio,
      ...(stored?.phoneCountryCode ? { phoneCountryCode: stored.phoneCountryCode } : {})
    });
    const adminSession = getDemoSession();
    setUserProfile(
      adminSession
        ? { ...savedProfile, name: adminSession.fullName, email: adminSession.email }
        : savedProfile
    );

    setHydrated(true);
  }, []);

  // Persisting is held back until the load above has run, so the defaults from
  // the first render never overwrite what is already saved.
  useEffect(() => {
    if (!hydrated) return;
    writeStored('wwz_wishlist', wishlist);
  }, [hydrated, wishlist]);
  useEffect(() => {
    if (!hydrated || skipInitialBookingsSaveRef.current) {
      if (hydrated) skipInitialBookingsSaveRef.current = false;
      return;
    }
    writeStored('wwz_bookings', bookings);
  }, [hydrated, bookings]);
  useEffect(() => {
    if (!hydrated) return;
    writeStored('wwz_reviews', reviews);
  }, [hydrated, reviews]);
  useEffect(() => {
    if (!hydrated) return;
    writeStored('wwz_profile', userProfile);
  }, [hydrated, userProfile]);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      if (!supabase) return;
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) {
        if (!isAuthSessionMissing(authError)) {
          console.error("Supabase profile session lookup failed", authError);
        }
        return;
      }
      if (!authData.user) return;
      try {
        const row = await loadCustomerProfile(authData.user.id);
        if (!active || !row) return;
        const countryCode = phoneSelectorCountryCode(row.phone_country_code, row.phone ?? "");
        const storedPhone = readStoredPhone(row.phone ?? "", countryCode);
        setUserProfile((current: { name: string; email: string; phone: string; phoneCountryCode: string; bio: string }) => ({
          ...current,
          name: row.full_name,
          email: authData.user.email ?? current.email,
          phone: storedPhone.e164,
          phoneCountryCode: countryCode,
          bio: row.bio,
        }));
      } catch (error) {
        console.error("Supabase profile load failed", error);
      }
    };
    void loadProfile();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const refreshBookings = () => {
      setBookings(loadSavedBookings());
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === 'wwz_bookings') refreshBookings();
    };
    window.addEventListener(BOOKINGS_CHANGED_EVENT, refreshBookings);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(BOOKINGS_CHANGED_EVENT, refreshBookings);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggleWishlist = (item: string) => {
    setWishlist(prev => prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]);
  };

  const addBooking = (newBooking: Omit<Booking, 'id' | 'status'>) => {
    const created: Booking = {
      ...newBooking,
      id: `WWZ-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      bookedAt: newBooking.bookedAt ?? new Date().toISOString(),
      status: 'Confirmed'
    };
    setBookings(prev => [created, ...prev]);
  };

  const cancelBooking = (id: string) => {
    setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'Cancelled' } : b));
  };

  const addReview = (newReview: Omit<Review, 'id' | 'date'>) => {
    const created: Review = {
      ...newReview,
      id: `R-${Date.now()}`,
      date: new Date().toISOString().split('T')[0] ?? ''
    };
    setReviews(prev => [created, ...prev]);
  };

  const updateProfile = async (data: {
    name: string;
    email: string;
    phone: string;
    phoneCountryCode: string;
    bio: string;
  }) => {
    if (!supabase) throw new Error("Supabase is not configured. Your profile was not saved.");
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) {
      console.error("Supabase profile session lookup failed", authError);
      throw new Error(`Could not verify your account: ${authError.message}`);
    }
    if (!authData.user) throw new Error("Sign in to your Supabase account before saving profile details.");
    await saveCustomerProfile(authData.user.id, {
      fullName: data.name,
      phone: data.phone,
      phoneCountryCode: data.phoneCountryCode,
      bio: data.bio,
    });
    setUserProfile(data);
  };

  return (
    <WanderContext.Provider value={{ wishlist, toggleWishlist, bookings, addBooking, cancelBooking, reviews, addReview, userProfile, updateProfile }}>
      {children}
    </WanderContext.Provider>
  );
};

export const useWander = () => {
  const ctx = useContext(WanderContext);
  if (!ctx) throw new Error('useWander must be used inside WanderProvider');
  return ctx;
};
