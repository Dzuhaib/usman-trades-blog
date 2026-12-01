import { BlogPost } from '@/lib/blogData';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import fs from 'fs';
import path from 'path';

const CONTENT_DIR = path.join(process.cwd(), 'content', 'blog');

function loadMarkdownContent(slug: string): string | null {
  try {
    const filePath = path.join(CONTENT_DIR, `${slug}.md`);
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, 'utf8');
    }
  } catch (e) {
    console.error(`Failed to load markdown for ${slug}:`, e);
  }
  return null;
}

async function getPostBySlugUncached(slug: string): Promise<BlogPost | null> {
  const { BLOG_POSTS } = await import('@/lib/blogData');
  const staticPost = BLOG_POSTS.find((p) => p.slug === slug);

  if (!staticPost) return null;

  const markdownContent = loadMarkdownContent(slug);
  if (markdownContent) {
    return {
      ...staticPost,
      content: markdownContent,
    };
  }

  return staticPost;
}

// Cache rendered post data so crawlers get a fast response.
const getCachedPostBySlug = unstable_cache(
  getPostBySlugUncached,
  ['blog-post-by-slug'],
  { revalidate: 3600, tags: ['blog-posts'] }
);

// React cache() dedupes the generateMetadata + page render calls in a request.
export const getPostBySlug = cache(getCachedPostBySlug);
