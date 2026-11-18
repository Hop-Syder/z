import type { MetadataRoute } from 'next'

/* Le site est une SPA sur « / » (navigation par ancres) : le sitemap référence la racine. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://alixcoluxe.com/',
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ]
}
