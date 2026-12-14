export type SceneType = 'tree' | 'gift' | 'snowglobe';

export interface SurpriseRecord {
  id: string;
  creatorUid: string;
  senderName: string;
  recipientName: string;
  sceneType: SceneType;
  wishMessage: string;
  secretNote?: string;
  photoUrl?: string;
  audioUrl?: string;
  createdAt: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface CreateSurpriseInput {
  senderName: string;
  recipientName: string;
  sceneType: SceneType;
  wishMessage: string;
  secretNote?: string;
  photoUrl?: string;
  audioUrl?: string;
}

export const SCENE_META: Record<
  SceneType,
  {
    id: SceneType;
    title: string;
    subtitle: string;
    revealPrompt: string;
  }
> = {
  tree: {
    id: 'tree',
    title: 'Magic 3D Christmas Tree',
    subtitle: 'Gold star, glowing lights & velvet tree skirt',
    revealPrompt: 'Tap the tree or star to reveal your surprise',
  },
  gift: {
    id: 'gift',
    title: 'Floating Gift & Ornaments',
    subtitle: 'Crimson velvet parcel with orbiting baubles',
    revealPrompt: 'Tap the gift box to unwrap your surprise',
  },
  snowglobe: {
    id: 'snowglobe',
    title: 'Cozy Snow Globe',
    subtitle: 'Crystal dome with glowing cottage & swirling snow',
    revealPrompt: 'Tap the snow globe to open your surprise',
  },
};
