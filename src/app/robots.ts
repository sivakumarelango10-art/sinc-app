import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/login', '/signup', '/privacy', '/terms', '/child-safety'],
        // Signed-in areas render per-user data and have no value in search results.
        disallow: ['/api/', '/messages', '/notifications', '/settings', '/saved', '/profile/'],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
