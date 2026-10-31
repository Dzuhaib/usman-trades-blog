/**
 * SEO-OS Schema Engine
 * Centralized utility for generating high-integrity JSON-LD structured data.
 */

interface OrganizationConfig {
  name: string;
  url: string;
  logo: string;
}

const ORG_CONFIG: OrganizationConfig = {
  name: "Usman Trades",
  url: "https://usmantrades.co.uk",
  logo: "https://usmantrades.co.uk/favicon.ico",
};

function toIsoDate(value: string): string {
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  if (!/\d{1,2}:\d{2}/.test(value)) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return d.toISOString();
}

export function generateBlogSchema(post: {
  title: string;
  excerpt: string;
  image: string;
  date: string;
  updatedAt: string;
  route: string;
  author: { name: string; url?: string };
}) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": post.title,
    "description": post.excerpt,
    "image": post.image,
    "datePublished": toIsoDate(post.date),
    "dateModified": toIsoDate(post.updatedAt),
    "author": {
      "@type": "Person",
      "name": post.author.name,
      "url": post.author.url || ORG_CONFIG.url,
    },
    "publisher": {
      "@type": "Organization",
      "name": ORG_CONFIG.name,
      "logo": {
        "@type": "ImageObject",
        "url": ORG_CONFIG.logo,
      },
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${ORG_CONFIG.url}${post.route}`,
    },
  };
}

export function generateWebPageSchema(page: {
  name: string;
  description: string;
  url: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": page.name,
    "description": page.description,
    "url": `${ORG_CONFIG.url}${page.url}`,
    "publisher": {
      "@type": "Organization",
      "name": ORG_CONFIG.name,
      "url": ORG_CONFIG.url,
    },
  };
}

export function generateBreadcrumbSchema(items: { label: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.label,
      "item": `${ORG_CONFIG.url}${item.href}`,
    })),
  };
}
