import type { MetadataRoute } from 'next';
import { BLOG_POSTS } from '@/lib/blogData';
import { TOOLS } from '@/lib/toolsData';

export const revalidate = 3600;

const STATIC_LAST_MODIFIED = new Date('2026-10-31T00:00:00.000Z');

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://usmantrades.co.uk';

  const ensureValidDate = (dateStr: string | undefined): Date => {
    if (!dateStr) return STATIC_LAST_MODIFIED;
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? STATIC_LAST_MODIFIED : d;
  };

  const latestPostDate = BLOG_POSTS.reduce((latest, post) => {
    const d = ensureValidDate(post.updatedAt);
    return d > latest ? d : latest;
  }, STATIC_LAST_MODIFIED);

  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: latestPostDate, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${baseUrl}/blog`, lastModified: latestPostDate, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/tools`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${baseUrl}/about`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/contact`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${baseUrl}/privacy-policy`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/cookie-policy`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/editorial-policy`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/terms-of-service`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/disclaimer`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const blogPosts: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${baseUrl}${post.route}`,
    lastModified: ensureValidDate(post.updatedAt),
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const toolPages: MetadataRoute.Sitemap = TOOLS.map((tool) => ({
    url: `${baseUrl}${tool.href}`,
    lastModified: STATIC_LAST_MODIFIED,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticPages, ...blogPosts, ...toolPages];
}
