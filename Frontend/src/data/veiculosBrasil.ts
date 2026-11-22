const catalogo: Record<string, string[]> = {
  'Audi': ['A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q3', 'Q5', 'Q7', 'Q8', 'e-tron'],
  'BMW': ['Série 1', 'Série 2', 'Série 3', 'Série 4', 'Série 5', 'Série 7', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'iX'],
  'BYD': ['Dolphin', 'Dolphin Mini', 'Han', 'King', 'Seal', 'Song Plus', 'Song Pro', 'Tan', 'Yuan Plus'],
  'Caoa Chery': ['Arrizo 6', 'Tiggo 5X', 'Tiggo 7', 'Tiggo 8'],
  'Chevrolet': ['Agile', 'Astra', 'Blazer', 'Bolt', 'Celta', 'Cobalt', 'Corsa', 'Cruze', 'Equinox', 'Montana', 'Onix', 'Prisma', 'S10', 'Spin', 'Tracker', 'Trailblazer', 'Vectra'],
  'Citroën': ['Aircross', 'Basalt', 'C3', 'C4 Cactus', 'C4 Lounge', 'C5 Aircross', 'Jumper'],
  'Dodge': ['Durango', 'Journey', 'Ram 2500'],
  'Fiat': ['Argo', 'Bravo', 'Cronos', 'Fastback', 'Fiorino', 'Idea', 'Mobi', 'Palio', 'Punto', 'Pulse', 'Siena', 'Strada', 'Toro', 'Uno'],
  'Ford': ['Bronco Sport', 'EcoSport', 'Edge', 'Escort', 'Fiesta', 'Focus', 'Fusion', 'Ka', 'Maverick', 'Mustang', 'Ranger', 'Territory'],
  'GWM': ['Haval H6', 'Ora 03', 'Poer', 'Tank 300'],
  'Honda': ['Accord', 'City', 'Civic', 'CR-V', 'Fit', 'HR-V', 'WR-V', 'ZR-V'],
  'Hyundai': ['Azera', 'Creta', 'HB20', 'HB20S', 'i30', 'ix35', 'Kona', 'Santa Fe', 'Tucson', 'Venue'],
  'Iveco': ['Daily', 'Eurocargo', 'S-Way', 'Tector'],
  'JAC': ['E-JS1', 'E-JS4', 'iEV40', 'T40', 'T50', 'T60', 'T80'],
  'Jeep': ['Commander', 'Compass', 'Gladiator', 'Grand Cherokee', 'Renegade', 'Wrangler'],
  'Kia': ['Bongo', 'Cerato', 'Carnival', 'Niro', 'Picanto', 'Seltos', 'Sorento', 'Soul', 'Sportage', 'Stonic'],
  'Land Rover': ['Defender', 'Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Evoque', 'Range Rover Sport', 'Range Rover Velar'],
  'Lexus': ['ES', 'NX', 'RX', 'UX'],
  'Maserati': ['Ghibli', 'Grecale', 'Levante', 'MC20', 'Quattroporte'],
  'Mercedes-Benz': ['Classe A', 'Classe C', 'Classe E', 'Classe G', 'Classe S', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'Sprinter'],
  'Mini': ['Cooper', 'Countryman', 'John Cooper Works'],
  'Mitsubishi': ['ASX', 'Eclipse Cross', 'L200 Triton', 'Lancer', 'Outlander', 'Pajero', 'Pajero Sport'],
  'Nissan': ['Frontier', 'Kicks', 'Leaf', 'March', 'Sentra', 'Tiida', 'Versa'],
  'Peugeot': ['2008', '208', '3008', '308', '408', '5008', 'Expert', 'Partner', 'Rifter'],
  'Porsche': ['718 Boxster', '718 Cayman', '911', 'Cayenne', 'Macan', 'Panamera', 'Taycan'],
  'RAM': ['1500', '2500', '3500', 'Classic'],
  'Renault': ['Captur', 'Clio', 'Duster', 'Fluence', 'Kardian', 'Kangoo', 'Kwid', 'Logan', 'Master', 'Oroch', 'Sandero'],
  'Subaru': ['Forester', 'Impreza', 'Legacy', 'Outback', 'XV'],
  'Suzuki': ['Jimny', 'S-Cross', 'Swift', 'Vitara'],
  'Toyota': ['Camry', 'Corolla', 'Corolla Cross', 'Etios', 'Hilux', 'Prius', 'RAV4', 'SW4', 'Yaris'],
  'Volkswagen': ['Amarok', 'Bora', 'Fox', 'Gol', 'Golf', 'Jetta', 'Nivus', 'Parati', 'Passat', 'Polo', 'Saveiro', 'T-Cross', 'Tiguan', 'Virtus', 'Voyage'],
  'Volvo': ['C40', 'EX30', 'S60', 'S90', 'XC40', 'XC60', 'XC90'],
};

export const MARCAS_VEICULOS = Object.keys(catalogo).sort((a, b) => a.localeCompare(b, 'pt-BR'));

export function getModelosPorMarca(marca: string) {
  return [...(catalogo[marca] ?? [])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
