import { Coordinates, Severity, Category, IncidentReport } from './types';

export const APP_NAME = "GüvenliSeyahat";

export const INITIAL_COORDINATES: Coordinates = {
  lat: 41.0082, // Istanbul
  lng: 28.9784
};

export const MOCK_REPORTS: IncidentReport[] = [
  {
    id: '1',
    title: 'Polis devriyesi sık',
    description: 'Galata çevresi güvenli, sürekli devriye var.',
    coordinates: { lat: 41.0256, lng: 28.9741 },
    severity: Severity.SAFE,
    category: Category.SAFETY,
    timestamp: Date.now() - 12000000,
    authorName: 'Sarah J.'
  },
  {
    id: '2',
    title: 'Kalabalıkta dikkat',
    description: 'İstiklal girişinde çanta ve cüzdanlarınıza dikkat edin.',
    coordinates: { lat: 41.0369, lng: 28.9775 },
    severity: Severity.MEDIUM,
    category: Category.SAFETY,
    timestamp: Date.now() - 86400000,
    authorName: 'Ahmet Y.'
  },
  {
    id: '3',
    title: 'Taksi yerine metro',
    description: 'Havalimanı hattında taksi yerine metro kullanmak daha güvenli.',
    coordinates: { lat: 41.0054, lng: 28.9768 },
    severity: Severity.LOW,
    category: Category.TIP,
    timestamp: Date.now() - 3600000
  }
];

export const SEVERITY_COLORS = {
  [Severity.LOW]: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  [Severity.MEDIUM]: 'bg-orange-100 text-orange-800 border-orange-200',
  [Severity.HIGH]: 'bg-red-100 text-red-800 border-red-200',
  [Severity.SAFE]: 'bg-green-100 text-green-800 border-green-200',
};

export const CATEGORY_LABELS = {
  [Category.SAFETY]: 'Güvenlik',
  [Category.TIP]: 'Tavsiye',
  [Category.OTHER]: 'Diğer'
};

export const CATEGORY_ICONS = {
  [Category.SAFETY]: '🛡️',
  [Category.TIP]: '💡',
  [Category.OTHER]: '📝'
};
