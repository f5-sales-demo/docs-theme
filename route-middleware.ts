import type { StarlightRouteData } from '@astrojs/starlight/route-data';
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { itemLabels, menuLabels } from './src/i18n/mega-menu-translations.ts';
import { isCanonicalReference } from './src/utils/canonical-provider.ts';
import { suppressIndexToc } from './src/utils/index-toc.ts';
import { normalizePublicationSidebar } from './src/utils/publication-sidebar.ts';

const titleTranslations: Record<string, Record<string, string>> = { ...menuLabels, ...itemLabels };

type SidebarEntry = StarlightRouteData['sidebar'][number];

function hrefToSlug(href: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  let s = href;
  if (base && s.startsWith(base)) s = s.slice(base.length);
  s = s.replace(/^\/+|\/+$/g, '');
  if (s.endsWith('.html')) s = s.slice(0, -5);
  if (s === 'index') s = '';
  return s;
}

// Discover all index pages at build time via Vite glob — no astro:content needed
const indexPaths = Object.keys(
  import.meta.glob(['/src/content/docs/**/index.md', '/src/content/docs/**/index.mdx'], { eager: false }),
);

const indexSlugs = new Set<string>(
  indexPaths.map((p) => {
    const relative = p.replace(/^\/src\/content\/docs\//, '').replace(/\/?index\.mdx?$/, '');
    // Strip locale prefix (e.g., "en/guides" → "guides")
    return relative.replace(/^[a-z]{2}(-[a-z]{2,4})?\/?/, '');
  }),
);

function filterIndexPages(entries: SidebarEntry[], slugs: Set<string>): SidebarEntry[] {
  return entries.reduce<SidebarEntry[]>((acc, entry) => {
    if (entry.type === 'link') {
      const slug = hrefToSlug(entry.href);
      if (!slugs.has(slug)) {
        acc.push(entry);
      }
    } else {
      acc.push({
        ...entry,
        entries: filterIndexPages(entry.entries, slugs),
      });
    }
    return acc;
  }, []);
}

export const onRequest = defineRouteMiddleware(async (context, next) => {
  const route = context.locals.starlightRoute;
  const entry = route.entry;

  const repository = import.meta.env.F5_DOCS_REPOSITORY || '';
  if (!isCanonicalReference(entry.data) && suppressIndexToc(repository, entry.filePath, entry.data.tableOfContents)) {
    route.toc = undefined;
  }

  if (repository !== 'f5-sales-demo/certificate-management' && indexSlugs.size > 0) {
    route.sidebar = filterIndexPages(route.sidebar, indexSlugs);
  }
  route.sidebar = normalizePublicationSidebar(repository, route.sidebar);

  if (route.lang && route.lang !== 'en') {
    const translated = titleTranslations[route.siteTitle]?.[route.lang];
    if (translated) route.siteTitle = translated;
  }

  await next();
});
