import type { ClassId } from "./classes";
import { LUGGAGE } from "./classes";

export const CARD_IMAGE: Record<ClassId, string> = {
  business: "/chauffeur/business-card.webp",
  electric: "/chauffeur/electric-card.webp",
  van: "/chauffeur/van-card.webp",
  first: "/chauffeur/first-card.webp",
};

export const STUDIO_IMAGE: Record<ClassId, string> = {
  business: "/chauffeur/business-studio.webp",
  electric: "/chauffeur/electric-studio.webp",
  van: "/chauffeur/van-studio.webp",
  first: "/chauffeur/first-studio.webp",
};

export const INTERIOR_IMAGE: Record<ClassId, string> = {
  business: "/chauffeur/business-interior.webp",
  electric: "/chauffeur/electric-interior.webp",
  van: "/chauffeur/van-interior.webp",
  first: "/chauffeur/first-interior.webp",
};

export const AMENITY_GALLERY = [
  { id: "drinks", image: "/chauffeur/amenity-drinks.webp", title: "Refreshments on board", body: "Chilled drinks wait in the rear console." },
  { id: "charging", image: "/chauffeur/amenity-charging.webp", title: "Charged on arrival", body: "USB-C charging at hand for every passenger." },
  { id: "details", image: "/chauffeur/amenity-details.webp", title: "Quiet details", body: "Ambient light, leather and space to unwind." },
] as const;

export function luggageOptions(id: ClassId) {
  return (["carryOn", "standard", "extraLarge"] as const).map((kind) => ({
    id: kind,
    image: `/chauffeur/${id}-luggage-${kind}.webp`,
    count: LUGGAGE[id][kind],
  }));
}

export function seatOptions(id: ClassId) {
  return (["baby", "child", "booster"] as const).map((kind) => ({
    id: kind,
    image: `/chauffeur/${id}-seat-${kind}.webp`,
  }));
}
