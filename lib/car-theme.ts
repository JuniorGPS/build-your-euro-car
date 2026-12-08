/** Accent colour used for the ambient light and highlights, per brand. */
export const brandAccent = (brand: string) => {
  switch (brand) {
    case 'BMW':
      return '#4f8cff';
    case 'Mercedes-Benz':
      return '#9cc3d8';
    case 'Audi':
      return '#ff4d5e';
    case 'Volkswagen':
      return '#5aa9ff';
    default:
      return '#7fa7ff';
  }
};

export interface Paint {
  name: string;
  hex: string;
  metalness: number;
  roughness: number;
}

export const PAINTS: Paint[] = [
  { name: 'Obsidian Black', hex: '#0b0c0f', metalness: 0.55, roughness: 0.28 },
  { name: 'Glacier White', hex: '#e9ecef', metalness: 0.15, roughness: 0.32 },
  { name: 'Iridium Silver', hex: '#9aa2ab', metalness: 0.85, roughness: 0.3 },
  { name: 'Graphite Grey', hex: '#3c4148', metalness: 0.75, roughness: 0.32 },
  { name: 'Portimao Blue', hex: '#1d4fbf', metalness: 0.7, roughness: 0.25 },
  { name: 'Tango Red', hex: '#a3101c', metalness: 0.65, roughness: 0.27 },
];

