import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { TripStatus } from "@/data/trips";

export type MapPlace = {
  id: string;
  destinationId: string;
  name: string;
  country: string;
  coordinates: [number, number];
  status: TripStatus;
  date: string;
};

function FocusPlace({ place }: { place: MapPlace | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (place) map.flyTo(place.coordinates, 5, { duration: 1.1 });
  }, [map, place]);
  return null;
}

export default function TravelMap({ places, selectedId, onSelect }: { places: MapPlace[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const selected = places.find((place) => place.id === selectedId);
  const icons = useMemo(() => ({
    visited: L.divIcon({ className: "travel-map-icon", html: '<span class="travel-map-dot travel-map-dot--visited"></span>', iconSize: [28, 28], iconAnchor: [14, 14] }),
    upcoming: L.divIcon({ className: "travel-map-icon", html: '<span class="travel-map-dot travel-map-dot--upcoming"></span>', iconSize: [28, 28], iconAnchor: [14, 14] }),
  }), []);

  return (
    <MapContainer center={[28, 18]} zoom={2} minZoom={2} scrollWheelZoom className="h-full w-full" worldCopyJump>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FocusPlace place={selected} />
      {places.map((place) => (
        <Marker key={place.id} position={place.coordinates} icon={icons[place.status]} eventHandlers={{ click: () => onSelect(place.id) }}>
          <Popup>
            <button type="button" onClick={() => onSelect(place.id)} className="text-left font-sans">
              <strong className="block text-sm">{place.name}</strong>
              <span className="block text-xs">{place.country} · {place.status === "visited" ? "Visited" : "Upcoming"}</span>
            </button>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
