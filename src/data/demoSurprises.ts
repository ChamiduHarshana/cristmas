import type { SurpriseRecord } from '../types/surprise';

export const DEMO_SURPRISES: Record<string, SurpriseRecord> = {
  'demo-tree': {
    id: 'demo-tree',
    creatorUid: 'demo-creator',
    senderName: 'Clara Vance',
    recipientName: 'Julian',
    sceneType: 'tree',
    wishMessage:
      'Wishing you a Christmas filled with warm candlelight, unhurried mornings, and every quiet joy of the season. May the new year bring adventure and peace to your doorstep.',
    secretNote: 'DINNER-AT-8PM-DEC25 · Table reserved by the fireplace',
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
    isDemo: true,
  },
  'demo-gift': {
    id: 'demo-gift',
    creatorUid: 'demo-creator',
    senderName: 'Elena & Marco',
    recipientName: 'Sophie',
    sceneType: 'gift',
    wishMessage:
      'We wrapped a little winter magic for you! Tap the parcel to unwrap our holiday wish and claim your coffee & pastry treat whenever you are back in town.',
    secretNote: 'WARM-LATTE-ON-US-2026',
    createdAt: Date.now() - 43200000,
    updatedAt: Date.now() - 43200000,
    isDemo: true,
  },
  'demo-snowglobe': {
    id: 'demo-snowglobe',
    creatorUid: 'demo-creator',
    senderName: 'Grandma Evelyn',
    recipientName: 'Leo',
    sceneType: 'snowglobe',
    wishMessage:
      'No matter how far apart we celebrate this December, look inside this little winter cottage and know how deeply you are loved. Merry Christmas!',
    secretNote: 'Check under the bookshelf for your wrapped wool scarf.',
    createdAt: Date.now() - 21600000,
    updatedAt: Date.now() - 21600000,
    isDemo: true,
  },
};
