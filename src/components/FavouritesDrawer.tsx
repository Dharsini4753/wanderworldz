import { Link } from "@tanstack/react-router";
import { ArrowRight, Compass, Heart, MapPin, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { destinations } from "@/data/travel";
import { handleDestinationImageError } from "@/lib/destination-image";
import { useTravelState } from "@/lib/travel-state";
import {
  recordDestinationWishlistAction,
  recordExploreWishlistAction,
} from "@/lib/wishlist-ranking";

export function FavouritesDrawer() {
  const {
    favourites,
    toggleFavourite,
    clearFavourites,
    favouritesOpen,
    setFavouritesOpen,
    savedExplorePlaces,
    toggleExplorePlace,
  } = useTravelState();

  if (!favouritesOpen) return null;

  const savedDestinations = destinations.filter((d) => favourites.includes(d.id));
  const totalCount = savedDestinations.length + savedExplorePlaces.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved destinations and places"
      className="fixed inset-0 z-[75] flex justify-end bg-hero/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => setFavouritesOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-card text-card-foreground shadow-elegant animate-in slide-in-from-right duration-300"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 text-accent" fill="currentColor" />
            <div>
              <h2 className="font-display text-2xl leading-none">Saved Wishlist</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {totalCount} {totalCount === 1 ? "item" : "items"} saved for this session
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close wishlist"
            onClick={() => setFavouritesOpen(false)}
            className="rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {totalCount === 0 ? (
            <div className="rounded-3xl border border-dashed border-border p-10 text-center">
              <Heart className="mx-auto h-10 w-10 text-accent/50" />
              <h3 className="mt-4 font-display text-2xl">Your wishlist is empty</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Tap the heart on any destination or bookmark highlights in Explore to compare them
                here.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  to="/destinations"
                  onClick={() => setFavouritesOpen(false)}
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-105"
                >
                  Browse destinations <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : (
            <>
              {savedDestinations.length > 0 && (
                <div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                    Featured Journeys ({savedDestinations.length})
                  </p>
                  <div className="space-y-3">
                    {savedDestinations.map((dest) => (
                      <div
                        key={dest.id}
                        className="group flex gap-3.5 rounded-2xl border border-border bg-background p-3 transition hover:border-accent/60 hover:shadow-card"
                      >
                        <Link
                          to="/destinations/$id"
                          params={{ id: dest.id }}
                          onClick={() => setFavouritesOpen(false)}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-xl"
                        >
                          <img
                            src={dest.image}
                            alt={dest.name}
                            onError={handleDestinationImageError}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                          />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                to="/destinations/$id"
                                params={{ id: dest.id }}
                                onClick={() => setFavouritesOpen(false)}
                                className="block truncate font-display text-lg hover:text-accent"
                              >
                                {dest.name}
                              </Link>
                              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="h-3 w-3 text-accent" />
                                {dest.country} · {dest.days} days ·{" "}
                                <Star className="inline h-3 w-3 text-accent" fill="currentColor" />{" "}
                                {dest.rating}
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${dest.name} from wishlist`}
                              onClick={() => {
                                const added = toggleFavourite(dest.id);
                                recordDestinationWishlistAction(dest.id, added);
                                toast.info(`Removed ${dest.name} from wishlist`);
                              }}
                              className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-2 flex items-center gap-3 text-xs font-semibold">
                            <Link
                              to="/destinations/$id"
                              params={{ id: dest.id }}
                              onClick={() => setFavouritesOpen(false)}
                              className="text-foreground hover:text-accent"
                            >
                              View details
                            </Link>
                            <span className="text-border">·</span>
                            <Link
                              to="/plan"
                              search={{ destination: dest.id }}
                              onClick={() => setFavouritesOpen(false)}
                              className="text-accent hover:underline"
                            >
                              Calculate cost
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {savedExplorePlaces.length > 0 && (
                <div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                    Explore Bucket List ({savedExplorePlaces.length})
                  </p>
                  <div className="space-y-2.5">
                    {savedExplorePlaces.map((place) => (
                      <div
                        key={`${place.countryName}-${place.placeName}`}
                        className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-background p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-sm">{place.placeName}</p>
                          <p className="text-xs text-accent">
                            {place.regionName}, {place.countryName}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">{place.note}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${place.placeName}`}
                          onClick={() => {
                            const added = toggleExplorePlace(place);
                            recordExploreWishlistAction(place, added);
                            toast.info(`Removed ${place.placeName} from bucket list`);
                          }}
                          className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {totalCount > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/40 px-6 py-4">
            {savedDestinations.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  savedDestinations.forEach((destination) => {
                    recordDestinationWishlistAction(destination.id, false);
                  });
                  clearFavourites();
                  toast.info("Cleared saved destinations");
                }}
                className="text-xs font-semibold text-muted-foreground transition hover:text-destructive"
              >
                Clear destinations
              </button>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Compass className="h-3.5 w-3.5 text-accent" /> Temporary demo list
              </span>
            )}
            <Link
              to="/plan"
              search={savedDestinations[0] ? { destination: savedDestinations[0].id } : {}}
              onClick={() => setFavouritesOpen(false)}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-105"
            >
              Plan a trip <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
