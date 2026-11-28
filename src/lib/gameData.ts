import { DevelopmentCard, GemColor, Noble } from '@/types/game';
import { nanoid } from 'nanoid';

export const GEM_TOKEN_IMAGES: Record<GemColor, string> = {
  diamond: '/assets/tokens/whiteGem-removebg.png',
  sapphire: '/assets/tokens/blueGem-removebg.png',
  emerald: '/assets/tokens/greenGem-removebg.png',
  ruby: '/assets/tokens/redGem-removebg.png',
  onyx: '/assets/tokens/blackGem-removebg.png',
  gold: '/assets/tokens/goldGem-removebg.png',
};

export const DECK_BACK_IMAGES: Record<1 | 2 | 3, string> = {
  1: '/assets/cards/green-00.jpg',
  2: '/assets/cards/yellow-00.jpg',
  3: '/assets/cards/blue-00.jpg',
};

export const NOBLES_DATA: Omit<Noble, 'id'>[] = [
  {
    "score": 3,
    "cost": {
      "emerald": 3,
      "ruby": 3,
      "onyx": 3
    },
    "image": "/assets/nobles/nobles-01.jpg"
  },
  {
    "score": 3,
    "cost": {
      "diamond": 3,
      "sapphire": 3,
      "onyx": 3
    },
    "image": "/assets/nobles/nobles-02.jpg"
  },
  {
    "score": 3,
    "cost": {
      "emerald": 4,
      "ruby": 4
    },
    "image": "/assets/nobles/nobles-03.jpg"
  },
  {
    "score": 3,
    "cost": {
      "diamond": 4,
      "onyx": 4
    },
    "image": "/assets/nobles/nobles-04.jpg"
  },
  {
    "score": 3,
    "cost": {
      "diamond": 3,
      "sapphire": 3,
      "emerald": 3
    },
    "image": "/assets/nobles/nobles-05.jpg"
  },
  {
    "score": 3,
    "cost": {
      "sapphire": 4,
      "emerald": 4
    },
    "image": "/assets/nobles/nobles-06.jpg"
  },
  {
    "score": 3,
    "cost": {
      "diamond": 3,
      "ruby": 3,
      "onyx": 3
    },
    "image": "/assets/nobles/nobles-07.jpg"
  },
  {
    "score": 3,
    "cost": {
      "diamond": 4,
      "sapphire": 4
    },
    "image": "/assets/nobles/nobles-08.jpg"
  },
  {
    "score": 3,
    "cost": {
      "ruby": 4,
      "onyx": 4
    },
    "image": "/assets/nobles/nobles-09.jpg"
  },
  {
    "score": 3,
    "cost": {
      "sapphire": 3,
      "emerald": 3,
      "ruby": 3
    },
    "image": "/assets/nobles/nobles-10.jpg"
  }
];

export const DEVELOPMENT_CARDS_DATA: Omit<DevelopmentCard, 'id'>[] = [
  {
    "level": 3,
    "score": 5,
    "gemType": "onyx",
    "cost": {
      "ruby": 7,
      "onyx": 3
    },
    "image": "/assets/cards/blue-01.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "onyx",
    "cost": {
      "emerald": 3,
      "ruby": 6,
      "onyx": 3
    },
    "image": "/assets/cards/blue-02.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "onyx",
    "cost": {
      "ruby": 7
    },
    "image": "/assets/cards/blue-03.jpg"
  },
  {
    "level": 3,
    "score": 3,
    "gemType": "onyx",
    "cost": {
      "diamond": 3,
      "sapphire": 3,
      "emerald": 5,
      "ruby": 3
    },
    "image": "/assets/cards/blue-04.jpg"
  },
  {
    "level": 3,
    "score": 5,
    "gemType": "ruby",
    "cost": {
      "emerald": 7,
      "ruby": 3
    },
    "image": "/assets/cards/blue-05.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "ruby",
    "cost": {
      "sapphire": 3,
      "emerald": 6,
      "ruby": 3
    },
    "image": "/assets/cards/blue-06.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "ruby",
    "cost": {
      "emerald": 7
    },
    "image": "/assets/cards/blue-07.jpg"
  },
  {
    "level": 3,
    "score": 3,
    "gemType": "ruby",
    "cost": {
      "diamond": 3,
      "sapphire": 5,
      "emerald": 3,
      "onyx": 3
    },
    "image": "/assets/cards/blue-08.jpg"
  },
  {
    "level": 3,
    "score": 5,
    "gemType": "emerald",
    "cost": {
      "sapphire": 7,
      "emerald": 3
    },
    "image": "/assets/cards/blue-09.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "emerald",
    "cost": {
      "diamond": 3,
      "sapphire": 6,
      "emerald": 3
    },
    "image": "/assets/cards/blue-10.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "emerald",
    "cost": {
      "sapphire": 7
    },
    "image": "/assets/cards/blue-11.jpg"
  },
  {
    "level": 3,
    "score": 3,
    "gemType": "emerald",
    "cost": {
      "diamond": 5,
      "sapphire": 3,
      "ruby": 3,
      "onyx": 3
    },
    "image": "/assets/cards/blue-12.jpg"
  },
  {
    "level": 3,
    "score": 5,
    "gemType": "sapphire",
    "cost": {
      "diamond": 7,
      "sapphire": 3
    },
    "image": "/assets/cards/blue-13.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "sapphire",
    "cost": {
      "diamond": 6,
      "sapphire": 3,
      "onyx": 3
    },
    "image": "/assets/cards/blue-14.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "sapphire",
    "cost": {
      "diamond": 7
    },
    "image": "/assets/cards/blue-15.jpg"
  },
  {
    "level": 3,
    "score": 3,
    "gemType": "sapphire",
    "cost": {
      "diamond": 3,
      "emerald": 3,
      "ruby": 3,
      "onyx": 5
    },
    "image": "/assets/cards/blue-16.jpg"
  },
  {
    "level": 3,
    "score": 5,
    "gemType": "diamond",
    "cost": {
      "diamond": 3,
      "onyx": 7
    },
    "image": "/assets/cards/blue-17.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "diamond",
    "cost": {
      "diamond": 3,
      "ruby": 3,
      "onyx": 6
    },
    "image": "/assets/cards/blue-18.jpg"
  },
  {
    "level": 3,
    "score": 4,
    "gemType": "diamond",
    "cost": {
      "onyx": 7
    },
    "image": "/assets/cards/blue-19.jpg"
  },
  {
    "level": 3,
    "score": 3,
    "gemType": "diamond",
    "cost": {
      "sapphire": 3,
      "emerald": 3,
      "ruby": 5,
      "onyx": 3
    },
    "image": "/assets/cards/blue-20.jpg"
  },
  {
    "level": 2,
    "score": 3,
    "gemType": "onyx",
    "cost": {
      "onyx": 6
    },
    "image": "/assets/cards/yellow-01.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "onyx",
    "cost": {
      "diamond": 5
    },
    "image": "/assets/cards/yellow-02.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "onyx",
    "cost": {
      "sapphire": 1,
      "emerald": 4,
      "ruby": 2
    },
    "image": "/assets/cards/yellow-03.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "onyx",
    "cost": {
      "emerald": 5,
      "ruby": 3
    },
    "image": "/assets/cards/yellow-04.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "onyx",
    "cost": {
      "diamond": 3,
      "sapphire": 2,
      "emerald": 2
    },
    "image": "/assets/cards/yellow-05.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "onyx",
    "cost": {
      "diamond": 3,
      "emerald": 3,
      "onyx": 2
    },
    "image": "/assets/cards/yellow-06.jpg"
  },
  {
    "level": 2,
    "score": 3,
    "gemType": "ruby",
    "cost": {
      "ruby": 6
    },
    "image": "/assets/cards/yellow-07.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "ruby",
    "cost": {
      "onyx": 5
    },
    "image": "/assets/cards/yellow-08.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "ruby",
    "cost": {
      "diamond": 1,
      "sapphire": 4,
      "emerald": 2
    },
    "image": "/assets/cards/yellow-09.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "ruby",
    "cost": {
      "diamond": 3,
      "onyx": 5
    },
    "image": "/assets/cards/yellow-10.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "ruby",
    "cost": {
      "diamond": 2,
      "ruby": 2,
      "onyx": 3
    },
    "image": "/assets/cards/yellow-11.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "ruby",
    "cost": {
      "sapphire": 3,
      "ruby": 2,
      "onyx": 3
    },
    "image": "/assets/cards/yellow-12.jpg"
  },
  {
    "level": 2,
    "score": 3,
    "gemType": "emerald",
    "cost": {
      "emerald": 6
    },
    "image": "/assets/cards/yellow-13.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "emerald",
    "cost": {
      "emerald": 5
    },
    "image": "/assets/cards/yellow-14.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "emerald",
    "cost": {
      "diamond": 4,
      "sapphire": 2,
      "onyx": 1
    },
    "image": "/assets/cards/yellow-15.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "emerald",
    "cost": {
      "sapphire": 5,
      "emerald": 3
    },
    "image": "/assets/cards/yellow-16.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "emerald",
    "cost": {
      "diamond": 2,
      "sapphire": 3,
      "onyx": 2
    },
    "image": "/assets/cards/yellow-17.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "emerald",
    "cost": {
      "diamond": 3,
      "emerald": 2,
      "ruby": 3
    },
    "image": "/assets/cards/yellow-18.jpg"
  },
  {
    "level": 2,
    "score": 3,
    "gemType": "sapphire",
    "cost": {
      "sapphire": 6
    },
    "image": "/assets/cards/yellow-19.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "sapphire",
    "cost": {
      "sapphire": 5
    },
    "image": "/assets/cards/yellow-20.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "sapphire",
    "cost": {
      "diamond": 2,
      "ruby": 1,
      "onyx": 4
    },
    "image": "/assets/cards/yellow-21.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "sapphire",
    "cost": {
      "diamond": 5,
      "sapphire": 3
    },
    "image": "/assets/cards/yellow-22.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "sapphire",
    "cost": {
      "sapphire": 2,
      "emerald": 2,
      "ruby": 3
    },
    "image": "/assets/cards/yellow-23.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "sapphire",
    "cost": {
      "sapphire": 2,
      "emerald": 3,
      "onyx": 3
    },
    "image": "/assets/cards/yellow-24.jpg"
  },
  {
    "level": 2,
    "score": 3,
    "gemType": "diamond",
    "cost": {
      "diamond": 6
    },
    "image": "/assets/cards/yellow-25.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "diamond",
    "cost": {
      "ruby": 5
    },
    "image": "/assets/cards/yellow-26.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "diamond",
    "cost": {
      "emerald": 1,
      "ruby": 4,
      "onyx": 2
    },
    "image": "/assets/cards/yellow-27.jpg"
  },
  {
    "level": 2,
    "score": 2,
    "gemType": "diamond",
    "cost": {
      "ruby": 5,
      "onyx": 3
    },
    "image": "/assets/cards/yellow-28.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "diamond",
    "cost": {
      "emerald": 3,
      "ruby": 2,
      "onyx": 2
    },
    "image": "/assets/cards/yellow-29.jpg"
  },
  {
    "level": 2,
    "score": 1,
    "gemType": "diamond",
    "cost": {
      "diamond": 2,
      "sapphire": 3,
      "ruby": 3
    },
    "image": "/assets/cards/yellow-30.jpg"
  },
  {
    "level": 1,
    "score": 1,
    "gemType": "onyx",
    "cost": {
      "sapphire": 4
    },
    "image": "/assets/cards/green-01.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "onyx",
    "cost": {
      "emerald": 2,
      "ruby": 1
    },
    "image": "/assets/cards/green-02.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "onyx",
    "cost": {
      "emerald": 3
    },
    "image": "/assets/cards/green-03.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "onyx",
    "cost": {
      "diamond": 1,
      "sapphire": 1,
      "emerald": 1,
      "ruby": 1
    },
    "image": "/assets/cards/green-04.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "onyx",
    "cost": {
      "diamond": 2,
      "emerald": 2
    },
    "image": "/assets/cards/green-05.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "onyx",
    "cost": {
      "diamond": 1,
      "sapphire": 2,
      "emerald": 1,
      "ruby": 1
    },
    "image": "/assets/cards/green-06.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "onyx",
    "cost": {
      "diamond": 2,
      "sapphire": 2,
      "ruby": 1
    },
    "image": "/assets/cards/green-07.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "onyx",
    "cost": {
      "emerald": 1,
      "ruby": 3,
      "onyx": 1
    },
    "image": "/assets/cards/green-08.jpg"
  },
  {
    "level": 1,
    "score": 1,
    "gemType": "ruby",
    "cost": {
      "diamond": 4
    },
    "image": "/assets/cards/green-09.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "ruby",
    "cost": {
      "sapphire": 2,
      "emerald": 1
    },
    "image": "/assets/cards/green-10.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "ruby",
    "cost": {
      "diamond": 3
    },
    "image": "/assets/cards/green-11.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "ruby",
    "cost": {
      "diamond": 1,
      "sapphire": 1,
      "emerald": 1,
      "onyx": 1
    },
    "image": "/assets/cards/green-12.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "ruby",
    "cost": {
      "diamond": 2,
      "ruby": 2
    },
    "image": "/assets/cards/green-13.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "ruby",
    "cost": {
      "diamond": 2,
      "sapphire": 1,
      "emerald": 1,
      "onyx": 1
    },
    "image": "/assets/cards/green-14.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "ruby",
    "cost": {
      "diamond": 2,
      "emerald": 1,
      "onyx": 2
    },
    "image": "/assets/cards/green-15.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "ruby",
    "cost": {
      "diamond": 1,
      "ruby": 1,
      "onyx": 3
    },
    "image": "/assets/cards/green-16.jpg"
  },
  {
    "level": 1,
    "score": 1,
    "gemType": "emerald",
    "cost": {
      "onyx": 4
    },
    "image": "/assets/cards/green-17.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "emerald",
    "cost": {
      "diamond": 2,
      "sapphire": 1
    },
    "image": "/assets/cards/green-18.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "emerald",
    "cost": {
      "ruby": 3
    },
    "image": "/assets/cards/green-19.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "emerald",
    "cost": {
      "diamond": 1,
      "sapphire": 1,
      "ruby": 1,
      "onyx": 1
    },
    "image": "/assets/cards/green-20.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "emerald",
    "cost": {
      "sapphire": 2,
      "ruby": 2
    },
    "image": "/assets/cards/green-21.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "emerald",
    "cost": {
      "diamond": 1,
      "sapphire": 1,
      "ruby": 1,
      "onyx": 2
    },
    "image": "/assets/cards/green-22.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "emerald",
    "cost": {
      "sapphire": 1,
      "ruby": 2,
      "onyx": 2
    },
    "image": "/assets/cards/green-23.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "emerald",
    "cost": {
      "diamond": 1,
      "sapphire": 3,
      "emerald": 1
    },
    "image": "/assets/cards/green-24.jpg"
  },
  {
    "level": 1,
    "score": 1,
    "gemType": "sapphire",
    "cost": {
      "ruby": 4
    },
    "image": "/assets/cards/green-25.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "sapphire",
    "cost": {
      "diamond": 1,
      "onyx": 2
    },
    "image": "/assets/cards/green-26.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "sapphire",
    "cost": {
      "onyx": 3
    },
    "image": "/assets/cards/green-27.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "sapphire",
    "cost": {
      "diamond": 1,
      "emerald": 1,
      "ruby": 1,
      "onyx": 1
    },
    "image": "/assets/cards/green-28.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "sapphire",
    "cost": {
      "emerald": 2,
      "onyx": 2
    },
    "image": "/assets/cards/green-29.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "sapphire",
    "cost": {
      "diamond": 1,
      "emerald": 1,
      "ruby": 2,
      "onyx": 1
    },
    "image": "/assets/cards/green-30.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "sapphire",
    "cost": {
      "diamond": 1,
      "emerald": 2,
      "ruby": 2
    },
    "image": "/assets/cards/green-31.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "sapphire",
    "cost": {
      "sapphire": 1,
      "emerald": 3,
      "ruby": 1
    },
    "image": "/assets/cards/green-32.jpg"
  },
  {
    "level": 1,
    "score": 1,
    "gemType": "diamond",
    "cost": {
      "emerald": 4
    },
    "image": "/assets/cards/green-33.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "diamond",
    "cost": {
      "ruby": 2,
      "onyx": 1
    },
    "image": "/assets/cards/green-34.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "diamond",
    "cost": {
      "sapphire": 3
    },
    "image": "/assets/cards/green-35.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "diamond",
    "cost": {
      "sapphire": 1,
      "emerald": 1,
      "ruby": 1,
      "onyx": 1
    },
    "image": "/assets/cards/green-36.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "diamond",
    "cost": {
      "sapphire": 2,
      "onyx": 2
    },
    "image": "/assets/cards/green-37.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "diamond",
    "cost": {
      "sapphire": 1,
      "emerald": 2,
      "ruby": 1,
      "onyx": 1
    },
    "image": "/assets/cards/green-38.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "diamond",
    "cost": {
      "sapphire": 2,
      "emerald": 2,
      "onyx": 1
    },
    "image": "/assets/cards/green-39.jpg"
  },
  {
    "level": 1,
    "score": 0,
    "gemType": "diamond",
    "cost": {
      "diamond": 3,
      "sapphire": 1,
      "onyx": 1
    },
    "image": "/assets/cards/green-40.jpg"
  }
];

export const getAllDevelopmentCards = (): DevelopmentCard[] => {
  return DEVELOPMENT_CARDS_DATA.map((card) => ({
    ...card,
    id: nanoid(),
  }));
};

export const getAllNobles = (): Noble[] => {
  return NOBLES_DATA.map((noble) => ({
    ...noble,
    id: nanoid(),
  }));
};
