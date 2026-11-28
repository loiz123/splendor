import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Splendor Online',
    short_name: 'Splendor',
    description: 'Chơi board game Splendor trực tuyến cho 2-4 người chơi hoặc đấu AI.',
    start_url: '/vi',
    display: 'standalone',
    background_color: '#f1f5f9',
    theme_color: '#4f46e5',
    categories: ['games', 'entertainment'],
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
