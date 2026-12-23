export type ClassId = "business" | "electric" | "van" | "first";

export type VehicleClass = {
  id: ClassId;
  name: string;
  vehicle: string;
  maxPassengers: number;
  maxLuggage: number;
  hourlyRate: number;
  transferStart: number;
  transferPerKm: number;
  transferPerKmLong: number;
  transferMinimum: number;
  supplement: number;
};

export const CLASSES: VehicleClass[] = [
  {
    id: "business",
    name: "Business Class",
    vehicle: "Mercedes-Benz E-Class",
    maxPassengers: 3,
    maxLuggage: 3,
    hourlyRate: 60,
    transferStart: 35,
    transferPerKm: 3.1,
    transferPerKmLong: 1.6,
    transferMinimum: 45,
    supplement: 0,
  },
  {
    id: "electric",
    name: "Electric Class",
    vehicle: "Mercedes-Benz EQE",
    maxPassengers: 3,
    maxLuggage: 3,
    hourlyRate: 60,
    transferStart: 35,
    transferPerKm: 3.1,
    transferPerKmLong: 1.6,
    transferMinimum: 45,
    supplement: 10,
  },
  {
    id: "van",
    name: "Business Van/SUV",
    vehicle: "Mercedes-Benz V-Class",
    maxPassengers: 7,
    maxLuggage: 7,
    hourlyRate: 78,
    transferStart: 45,
    transferPerKm: 4.7,
    transferPerKmLong: 2,
    transferMinimum: 63,
    supplement: 0,
  },
  {
    id: "first",
    name: "First Class",
    vehicle: "Mercedes-Benz S-Class",
    maxPassengers: 3,
    maxLuggage: 2,
    hourlyRate: 110,
    transferStart: 70,
    transferPerKm: 5.4,
    transferPerKmLong: 2.7,
    transferMinimum: 112,
    supplement: 0,
  },
];

export const LUGGAGE = {
  business: { carryOn: 2, standard: 2, extraLarge: 1 },
  electric: { carryOn: 2, standard: 2, extraLarge: 1 },
  van: { carryOn: 12, standard: 8, extraLarge: 6 },
  first: { carryOn: 3, standard: 2, extraLarge: 1 },
} as const;

export const VAT_RATE = 9;
export const LONG_KM = 30;
export const BUFFERS = [10, 15, 20, 30, 45, 60, 75, 90, 120];
export const FREE_CANCEL_HOURS = 24;

export function money(amount: number, digits = 0) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

export function vatParts(amount: number) {
  const fare = Math.round((amount / (1 + VAT_RATE / 100)) * 100) / 100;
  const vat = Math.round((amount - fare) * 100) / 100;
  return { fare, vat, amount };
}

export function transferAmount(cls: VehicleClass, km: number) {
  const billedKm = Math.max(0, km);
  const kmPrice =
    billedKm <= LONG_KM
      ? billedKm * cls.transferPerKm
      : LONG_KM * cls.transferPerKm + (billedKm - LONG_KM) * cls.transferPerKmLong;
  const raw = Math.max(cls.transferMinimum, cls.transferStart + kmPrice) + cls.supplement;
  return Math.round(raw);
}

export function hourlyAmount(cls: VehicleClass, hours: number) {
  return Math.round(cls.hourlyRate * hours + cls.supplement);
}
