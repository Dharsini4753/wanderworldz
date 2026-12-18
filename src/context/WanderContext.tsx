import React, { createContext, useContext, useState, useEffect } from 'react';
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

const EMPTY_PROFILE: StoredProfile = {
  name: '',
  email: '',
  phone: '',
  bio: ''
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
  // First render always uses empty defaults matching server rendering. Anything
  // saved in this browser or Supabase Auth is read afterwards in the mount effects.
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile>(() => withSavedPhone(EMPTY_PROFILE));
  const [hydrated, setHydrated] = useState(false);

  const skipInitialBookingsSaveRef = React.useRef(true);
  const authUserIdRef = React.useRef<string | null>(null);
  const wishlistRef = React.useRef<string[]>([]);

  // Loading here rather than in a useState initialiser keeps server rendering
  // and the first client render identical, and avoids touching storage at all
  // when `window` is missing.
  useEffect(() => {
    const initialWishlist = readStoredArray<string>('wwz_wishlist', []);
    wishlistRef.current = initialWishlist;
    setWishlist(initialWishlist);
    setBookings(loadSavedBookings());
    setReviews(readStoredArray('wwz_reviews', []));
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
    if (!supabase) return () => { active = false; };
    const client = supabase;

    const syncProfileForUser = async (
      user: { id: string; email?: string | undefined; user_metadata?: Record<string, unknown> | undefined } | null,
    ) => {
      if (!active) return;
      if (!user) {
        authUserIdRef.current = null;
        setUserProfile(withSavedPhone(EMPTY_PROFILE));
        return;
      }
      authUserIdRef.current = user.id;
      try {
        const [row, wishlistResult] = await Promise.all([
          loadCustomerProfile(user.id),
          client
            .from("profiles")
            .select("wishlist")
            .eq("id", user.id)
            .maybeSingle(),
        ]);
        if (!active) return;
        if (wishlistResult.error) {
          console.error("Supabase wishlist load failed", wishlistResult.error);
        } else if (Array.isArray((wishlistResult.data as { wishlist?: unknown } | null)?.wishlist)) {
          const remoteWishlist = ((wishlistResult.data as { wishlist: unknown[] }).wishlist).filter(
            (item): item is string => typeof item === "string",
          );
          wishlistRef.current = remoteWishlist;
          setWishlist(remoteWishlist);
        }
        if (row) {
          const countryCode = phoneSelectorCountryCode(row.phone_country_code, row.phone ?? "");
          const storedPhone = readStoredPhone(row.phone ?? "", countryCode);
          setUserProfile({
            name: row.full_name,
            email: user.email ?? "",
            phone: storedPhone.e164,
            phoneCountryCode: countryCode,
            bio: row.bio,
          });
          return;
        }
        const meta = user.user_metadata ?? {};
        const metaName = typeof meta["full_name"] === "string"
          ? meta["full_name"]
          : typeof meta["name"] === "string"
            ? meta["name"]
            : "";
        const metaPhone = typeof meta["phone"] === "string" ? meta["phone"] : "";
        const metaCountryCode = typeof meta["phone_country_code"] === "string" ? meta["phone_country_code"] : undefined;
        const metaBio = typeof meta["bio"] === "string" ? meta["bio"] : "";
        setUserProfile(withSavedPhone({
          name: metaName,
          email: user.email ?? "",
          phone: metaPhone,
          ...(metaCountryCode ? { phoneCountryCode: phoneSelectorCountryCode(metaCountryCode, metaPhone) } : {}),
          bio: metaBio,
        }));
      } catch (error) {
        console.error("Supabase profile load failed", error);
      }
    };

    const loadProfile = async () => {
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError) {
        if (!isAuthSessionMissing(authError)) {
          console.error("Supabase profile session lookup failed", authError);
        }
        if (active) {
          authUserIdRef.current = null;
          setUserProfile(withSavedPhone(EMPTY_PROFILE));
        }
        return;
      }
      await syncProfileForUser(authData.user);
    };

    void loadProfile();
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      void syncProfileForUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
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
    const current = wishlistRef.current;
    const next = current.includes(item)
      ? current.filter((i) => i !== item)
      : [...current, item];
    wishlistRef.current = next;
    setWishlist(next);

    const userId = authUserIdRef.current;
    if (supabase && userId) {
      void supabase
        .from("profiles")
        .update({ wishlist: next })
        .eq("id", userId)
        .then(({ error }) => {
          if (error) {
            console.error("Supabase wishlist save failed", error);
          }
        });
    }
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
