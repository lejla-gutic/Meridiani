// Približni radiji večjih otokov in jezer v kilometrih.
const locationRadii: Record<number, number> = {
  // Otoki
  6001: 450, // Velika Britanija
  6002: 200, // Irska
  6003: 250, // Islandija
  6004: 150, // Sicilija
  6005: 140, // Sardinija
  6006: 100, // Korzika
  6007: 130, // Kreta
  6008: 80,  // Evia
  6009: 110, // Ciper
  6011: 50,  // Mallorca
  6012: 40,  // Rodos
  6014: 40,  // Cres
  6022: 90, // Gotland
  6023: 85, // Öland
  6025: 35, // Rügen

  // Jezera
  7001: 120, // Ladoško jezero
  7002: 120, // Oneško jezero
  7003: 80,  // Vänern
  7004: 45,  // Balaton
  7005: 40,  // Bodensko jezero
  7006: 40,  // Ženevsko jezero
  7007: 30,  // Gardsko jezero
  7018: 75, // Vättern
  7019: 65, // Mälaren
  7020: 50, // Inari
  7021: 65, // Päijänne
  7022: 80, // Peipus
};

// Privzeti radij za manjše geografske objekte.
export const getLocationRadius = (questionId: number): number =>
  locationRadii[questionId] ?? 25;