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

function loadSavedBookings(): Booking[] {
  const saved = localStorage.getItem("wwz_bookings");
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    const clean = cleanBookingArray(parsed as Booking[]);
    if (clean.length !== parsed.length) localStorage.setItem("wwz_bookings", JSON.stringify(clean));
    return clean;
  } catch {
    localStorage.setItem("wwz_bookings", "[]");
    return [];
  }
}

export const WanderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('wwz_wishlist');
    return saved ? JSON.parse(saved) : ['Santorini Escape', 'Swiss Alps Luxury'];
  });

  const [bookings, setBookings] = useState<Booking[]>(loadSavedBookings);

  const [reviews, setReviews] = useState<Review[]>(() => {
    const saved = localStorage.getItem('wwz_reviews');
    return saved ? JSON.parse(saved) : [
      { id: 'R1', destination: 'Kyoto Zen Heritage', rating: 5, comment: 'Unforgettable luxury experience arranged by Wanderworldz!', date: '2026-10-20' }
    ];
  });

  const [userProfile, setUserProfile] = useState(() => {
    const adminSession = getDemoSession();
    const saved = localStorage.getItem('wwz_profile');
    const profile = saved ? JSON.parse(saved) : {
      name: 'Dharsini',
      email: 'dharsini@wanderworldz.com',
      phone: '+91 98765 43210',
      bio: 'Luxury travel enthusiast exploring hidden gems across the globe.'
    };
    const savedPhone = readStoredPhone(profile.phone, profile.phoneCountryCode);
    return {
      ...profile,
      phone: savedPhone.e164,
      phoneCountryCode: savedPhone.countryCode,
      ...(adminSession ? { name: adminSession.fullName, email: adminSession.email } : {}),
    };
  });

  const skipInitialBookingsSaveRef = React.useRef(true);

  useEffect(() => { localStorage.setItem('wwz_wishlist', JSON.stringify(wishlist)); }, [wishlist]);
  useEffect(() => {
    if (skipInitialBookingsSaveRef.current) {
      skipInitialBookingsSaveRef.current = false;
      return;
    }
    localStorage.setItem('wwz_bookings', JSON.stringify(bookings));
  }, [bookings]);
  useEffect(() => { localStorage.setItem('wwz_reviews', JSON.stringify(reviews)); }, [reviews]);
  useEffect(() => { localStorage.setItem('wwz_profile', JSON.stringify(userProfile)); }, [userProfile]);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      if (!supabase) return;
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) {
        console.error("Supabase profile session lookup failed", authError);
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
