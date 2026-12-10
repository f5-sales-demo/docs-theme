import type { StarlightRouteData } from '@astrojs/starlight/route-data';
import { describe, expect, it } from 'vitest';
import { normalizePublicationSidebar } from './publication-sidebar.ts';

type SidebarEntry = StarlightRouteData['sidebar'][number];

function link(label: string, isCurrent = false): SidebarEntry {
  return {
    type: 'link',
    label,
    href: `/ansible/en/${label.toLowerCase()}/`,
    isCurrent,
    badge: undefined,
    attrs: {},
  };
}

function group(label: string, entries: SidebarEntry[]): SidebarEntry {
  return { type: 'group', label, entries, collapsed: true, badge: undefined };
}

describe('normalizePublicationSidebar', () => {
  it('promotes a singleton in place with its resolved link data', () => {
    const before = link('Before');
    const current = link('Current', true);
    const after = link('After');

    const sidebar = normalizePublicationSidebar('f5-sales-demo/ansible', [
      before,
      group('Singleton', [current]),
      after,
    ]);

    expect(sidebar).toEqual([before, current, after]);
    expect(sidebar[1]).toBe(current);
  });

  it('counts only entries that survived visibility filtering, from the inside out', () => {
    const page = link('Visible');

    expect(
      normalizePublicationSidebar('f5-sales-demo/ansible', [
        group('All pages hidden', []),
        group('Outer', [group('Hidden sibling', []), group('Inner', [page])]),
      ]),
    ).toEqual([page]);
  });

  it('keeps groups with multiple pages, even when they are in one subgroup', () => {
    const first = link('First');
    const second = link('Second');
    const third = link('Third');
    const inner = group('Inner', [first, second]);
    const outer = group('Outer', [inner]);
    const mixed = group('Mixed', [group('Singleton', [third]), first]);

    expect(normalizePublicationSidebar('f5-sales-demo/ansible', [outer, mixed])).toEqual([
      outer,
      { ...mixed, entries: [third, first] },
    ]);
  });

  it.each(['f5-sales-demo/docs-theme', 'f5-sales-demo/certificate-management', 'another-owner/ansible'])(
    'leaves the resolved sidebar unchanged for %s',
    (repository) => {
      const sidebar = [group('Singleton', [link('Page')]), group('Empty', [])];
      expect(normalizePublicationSidebar(repository, sidebar)).toBe(sidebar);
    },
  );
});
