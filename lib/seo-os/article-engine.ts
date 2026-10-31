import { BlogPost } from '@/lib/blogData';
import { getRedis } from './redis';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import fs from 'fs';
import path from 'path';

const DYNAMIC_POSTS_KEY = 'seo-os:dynamic-posts';
const CONTENT_DIR = path.join(process.cwd(), 'content', 'blog');
const REDIS_TIMEOUT_MS = 1500;

// Redis must never block page rendering. A dead/unreachable Upstash instance
// otherwise costs ~5s per request before the fallback content is used.
function withTimeout<T>(promise: Promise<T>, ms = REDIS_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Redis timeout after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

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

export async function getDynamicPosts(): Promise<BlogPost[]> {
  const redis = getRedis();
  try {
    const posts = await withTimeout(redis.get<BlogPost[]>(DYNAMIC_POSTS_KEY));
    return posts || [];
  } catch (e) {
    console.error('Redis Fetch Error:', e);
    return [];
  }
}

export async function saveDynamicPost(post: BlogPost) {
  const redis = getRedis();
  const posts = await getDynamicPosts();
  
  const existingIdx = posts.findIndex(p => p.slug === post.slug);
  if (existingIdx >= 0) {
    posts[existingIdx] = post;
  } else {
    posts.unshift(post);
  }

  await redis.set(DYNAMIC_POSTS_KEY, posts);
}

const CONTENT_OVERRIDE_PREFIX = 'seo-os:content-override:';

export interface ContentOverride {
  content: string;
  title?: string;
  excerpt?: string;
}

export async function getContentOverride(slug: string): Promise<ContentOverride | null> {
  const redis = getRedis();
  try {
    const data = await withTimeout(redis.get<ContentOverride>(`${CONTENT_OVERRIDE_PREFIX}${slug}`));
    return data;
  } catch (e) {
    console.error('[ContentOverride] Redis read error:', e);
    return null;
  }
}

export async function saveContentOverride(slug: string, override: ContentOverride) {
  const redis = getRedis();
  await redis.set(`${CONTENT_OVERRIDE_PREFIX}${slug}`, override);
}

export async function deleteContentOverride(slug: string) {
  const redis = getRedis();
  await redis.del(`${CONTENT_OVERRIDE_PREFIX}${slug}`);
}

async function getPostBySlugUncached(slug: string): Promise<BlogPost | null> {
  const { BLOG_POSTS } = await import('@/lib/blogData');
  const staticPost = BLOG_POSTS.find(p => p.slug === slug);

  if (staticPost) {
    const override = await getContentOverride(slug);
    if (override) {
      return {
        ...staticPost,
        content: override.content,
        title: override.title || staticPost.title,
        excerpt: override.excerpt || staticPost.excerpt,
        updatedAt: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      };
    }
    const markdownContent = loadMarkdownContent(slug);
    if (markdownContent) {
      return {
        ...staticPost,
        content: markdownContent,
      };
    }
    return staticPost;
  }

  const dynamicPosts = await getDynamicPosts();
  return dynamicPosts.find(p => p.slug === slug) || null;
}

// Cache rendered post data for an hour so crawlers get a fast response and
// Redis is only consulted on a cold cache, not on every page view.
const getCachedPostBySlug = unstable_cache(
  getPostBySlugUncached,
  ['blog-post-by-slug'],
  { revalidate: 3600, tags: ['blog-posts'] }
);

// React cache() dedupes the generateMetadata + page render calls in a request.
export const getPostBySlug = cache(getCachedPostBySlug);
