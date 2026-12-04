import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin',
        '/api/',
        '/checkout',
        '/login',
        '/profile',
        '/my-business',
        '/business/dashboard',
        '/business/login',
        '/professional/dashboard',
        '/professional/login',
      ],
    },
    sitemap: 'https://kurnoolone.com/sitemap.xml',
  };
}
