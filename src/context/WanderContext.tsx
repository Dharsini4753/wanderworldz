import React, { createContext, useContext, useState, useEffect } from 'react';
import { getDemoSession } from '../lib/demo-auth';
import { BOOKINGS_CHANGED_EVENT, type PaymentStatus } from '../lib/booking-payments';
import type { CancellationRequest } from '../lib/customer-bookings';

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
  userProfile: { name: string; email: string; phone: string; bio: string };
  updateProfile: (data: { name: string; email: string; phone: string; bio: string }) => void;
}

const WanderContext = createContext<WanderContextType | undefined>(undefined);

export const WanderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('wwz_wishlist');
    return saved ? JSON.parse(saved) : ['Santorini Escape', 'Swiss Alps Luxury'];
  });

  const [bookings, setBookings] = useState<Booking[]>(() => {
    const saved = localStorage.getItem('wwz_bookings');
    return saved ? JSON.parse(saved) : [
      { id: 'WWZ-101', destination: 'Maldives Atoll', packageTitle: '5 Days Royal Lagoon', date: '2026-12-24', guests: 2, price: '₹1,45,000', status: 'Upcoming' },
      { id: 'WWZ-102', destination: 'Kyoto Zen Heritage', packageTitle: '7 Days Cultural Zen', date: '2026-10-12', guests: 2, price: '₹1,80,000', status: 'Completed' }
    ];
  });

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
    return adminSession
      ? { ...profile, name: adminSession.fullName, email: adminSession.email }
      : profile;
  });

  useEffect(() => { localStorage.setItem('wwz_wishlist', JSON.stringify(wishlist)); }, [wishlist]);
  useEffect(() => { localStorage.setItem('wwz_bookings', JSON.stringify(bookings)); }, [bookings]);
  useEffect(() => { localStorage.setItem('wwz_reviews', JSON.stringify(reviews)); }, [reviews]);
  useEffect(() => { localStorage.setItem('wwz_profile', JSON.stringify(userProfile)); }, [userProfile]);

  useEffect(() => {
    const refreshBookings = () => {
      const saved = localStorage.getItem('wwz_bookings');
      setBookings(saved ? JSON.parse(saved) as Booking[] : []);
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
      id: `WWZ-${Math.floor(100 + Math.random() * 900)}`,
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

  const updateProfile = (data: { name: string; email: string; phone: string; bio: string }) => {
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