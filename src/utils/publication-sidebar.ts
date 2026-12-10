import type { StarlightRouteData } from '@astrojs/starlight/route-data';

type SidebarEntry = StarlightRouteData['sidebar'][number];

function promoteSingletons(entries: SidebarEntry[]): SidebarEntry[] {
  return entries.flatMap((entry): SidebarEntry[] => {
    if (entry.type === 'link') return [entry];

    const children = promoteSingletons(entry.entries);
    const [first] = children;
    if (!first) return [];
    if (children.length === 1 && first.type === 'link') return [first];
    return [{ ...entry, entries: children }];
  });
}

/** Normalize Ansible navigation after the sidebar's visibility filters have run. */
export function normalizePublicationSidebar(repository: string, entries: SidebarEntry[]): SidebarEntry[] {
  return repository === 'f5-sales-demo/ansible' ? promoteSingletons(entries) : entries;
}
