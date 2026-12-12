import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { destinations } from "@/data/travel";
import { seedTrips, type Trip, type TripStatus } from "@/data/trips";
import {
  PUBLIC_EXPLORE_FAVOURITES_STORAGE_KEY,
  PUBLIC_FAVOURITES_STORAGE_KEY,
  readPublicExploreFavourites,
  readPublicFavouriteIds,
  writePublicExploreFavourites,
  writePublicFavouriteIds,
  type ExploreWishlistPlace,
} from "@/lib/wishlist-ranking";

export type Review = {
  id: number;
  name: string;
  place: string;
  rating: number;
  text: string;
  helpful?: number;
};

export type TripFeedback = {
  rating: number;
  text: string;
};

export type ExplorePlaceSave = ExploreWishlistPlace;

const SEED_REVIEWS: Review[] = [
  {
    id: 1,
    name: "Ananya R.",
    place: "Santorini",
    rating: 5,
    text: "The sunset villa was beyond anything I imagined. Every detail was handled.",
    helpful: 14,
  },
  {
    id: 2,
    name: "Marco L.",
    place: "Kyoto",
    rating: 5,
    text: "Our guide opened doors to temples we never would have found alone.",
    helpful: 11,
  },
  {
    id: 3,
    name: "Sophie K.",
    place: "Banff",
    rating: 4,
    text: "Breathtaking lakes and a cosy lodge. Would love one more day!",
    helpful: 7,
  },
  {
    id: 4,
    name: "Arjun P.",
    place: "Bali",
    rating: 5,
    text: "Perfect mix of adventure and relaxation. Booking again next year.",
    helpful: 19,
  },
];

type TravelStateContextValue = {
  favourites: string[];
  toggleFavourite: (id: string) => boolean;
  isFavourite: (id: string) => boolean;
  clearFavourites: () => void;
  favouritesOpen: boolean;
  setFavouritesOpen: (open: boolean) => void;
  passengers: number;
  setPassengers: (count: number) => void;
  travelDate: string;
  setTravelDate: (date: string) => void;
  trips: Trip[];
  addDemoTrip: (trip: Omit<Trip, "id">) => Trip;
  removeDemoTrip: (id: string) => void;
  markTripStatus: (id: string, status: TripStatus) => void;
  tripFeedback: Record<string, TripFeedback>;
  saveTripFeedback: (tripId: string, feedback: TripFeedback) => void;
  reviews: Review[];
  addReview: (review: Omit<Review, "id" | "helpful">) => void;
  helpfulReviewIds: number[];
  toggleHelpfulReview: (id: number) => void;
  savedExplorePlaces: ExplorePlaceSave[];
  toggleExplorePlace: (place: ExplorePlaceSave) => boolean;
};

const TravelStateContext = createContext<TravelStateContextValue | null>(null);

export function TravelStateProvider({ children }: { children: ReactNode }) {
  const [favourites, setFavourites] = useState<string[]>([]);
  const [favouritesOpen, setFavouritesOpen] = useState(false);
  const [passengers, setPassengers] = useState(2);
  const [travelDate, setTravelDate] = useState("");
  const [trips, setTrips] = useState<Trip[]>(seedTrips);
  const [tripFeedback, setTripFeedback] = useState<Record<string, TripFeedback>>(() =>
    Object.fromEntries(
      seedTrips.flatMap((trip) =>
        trip.rating && trip.feedback
          ? [[trip.id, { rating: trip.rating, text: trip.feedback }]]
          : [],
      ),
    ),
  );
  const [reviews, setReviews] = useState<Review[]>(SEED_REVIEWS);
  const [helpfulReviewIds, setHelpfulReviewIds] = useState<number[]>([]);
  const [savedExplorePlaces, setSavedExplorePlaces] = useState<ExplorePlaceSave[]>([]);

  useEffect(() => {
    setFavourites(readPublicFavouriteIds());
    setSavedExplorePlaces(readPublicExploreFavourites());

    const syncSavedItems = (event: StorageEvent) => {
      if (event.key === null || event.key === PUBLIC_FAVOURITES_STORAGE_KEY) {
        setFavourites(readPublicFavouriteIds());
      }
      if (event.key === null || event.key === PUBLIC_EXPLORE_FAVOURITES_STORAGE_KEY) {
        setSavedExplorePlaces(readPublicExploreFavourites());
      }
    };

    window.addEventListener("storage", syncSavedItems);
    return () => window.removeEventListener("storage", syncSavedItems);
  }, []);

  const toggleFavourite = useCallback(
    (id: string) => {
      const added = !favourites.includes(id);
      const nextFavourites = added ? [...favourites, id] : favourites.filter((item) => item !== id);
      setFavourites(nextFavourites);
      writePublicFavouriteIds(nextFavourites);
      return added;
    },
    [favourites],
  );

  const isFavourite = useCallback((id: string) => favourites.includes(id), [favourites]);
  const clearFavourites = useCallback(() => {
    setFavourites([]);
    writePublicFavouriteIds([]);
  }, []);

  const addDemoTrip = useCallback((trip: Omit<Trip, "id">) => {
    const newTrip: Trip = { ...trip, id: `trip-demo-${Date.now()}` };
    setTrips((prev) => [newTrip, ...prev]);
    return newTrip;
  }, []);

  const removeDemoTrip = useCallback((id: string) => {
    setTrips((prev) => prev.filter((trip) => trip.id !== id));
  }, []);

  const markTripStatus = useCallback((id: string, status: TripStatus) => {
    setTrips((prev) => prev.map((trip) => (trip.id === id ? { ...trip, status } : trip)));
  }, []);

  const saveTripFeedback = useCallback((tripId: string, feedback: TripFeedback) => {
    setTripFeedback((prev) => ({ ...prev, [tripId]: feedback }));
  }, []);

  const addReview = useCallback((review: Omit<Review, "id" | "helpful">) => {
    setReviews((prev) => [{ id: Date.now(), ...review, helpful: 0 }, ...prev]);
  }, []);

  const toggleHelpfulReview = useCallback((id: number) => {
    setHelpfulReviewIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const toggleExplorePlace = useCallback(
    (place: ExplorePlaceSave) => {
      const exists = savedExplorePlaces.some(
        (item) => item.countryName === place.countryName && item.placeName === place.placeName,
      );
      const nextPlaces = exists
        ? savedExplorePlaces.filter(
            (item) =>
              !(item.countryName === place.countryName && item.placeName === place.placeName),
          )
        : [...savedExplorePlaces, place];
      setSavedExplorePlaces(nextPlaces);
      writePublicExploreFavourites(nextPlaces);
      return !exists;
    },
    [savedExplorePlaces],
  );

  const value = useMemo<TravelStateContextValue>(
    () => ({
      favourites,
      toggleFavourite,
      isFavourite,
      clearFavourites,
      favouritesOpen,
      setFavouritesOpen,
      passengers,
      setPassengers,
      travelDate,
      setTravelDate,
      trips,
      addDemoTrip,
      removeDemoTrip,
      markTripStatus,
      tripFeedback,
      saveTripFeedback,
      reviews,
      addReview,
      helpfulReviewIds,
      toggleHelpfulReview,
      savedExplorePlaces,
      toggleExplorePlace,
    }),
    [
      favourites,
      toggleFavourite,
      isFavourite,
      clearFavourites,
      favouritesOpen,
      passengers,
      travelDate,
      trips,
      addDemoTrip,
      removeDemoTrip,
      markTripStatus,
      tripFeedback,
      saveTripFeedback,
      reviews,
      addReview,
      helpfulReviewIds,
      toggleHelpfulReview,
      savedExplorePlaces,
      toggleExplorePlace,
    ],
  );

  return <TravelStateContext.Provider value={value}>{children}</TravelStateContext.Provider>;
}

export function useTravelState() {
  const ctx = useContext(TravelStateContext);
  if (!ctx) throw new Error("useTravelState must be used inside TravelStateProvider");
  return ctx;
}

export function getDestinationName(id: string) {
  return destinations.find((d) => d.id === id)?.name ?? "this journey";
}
