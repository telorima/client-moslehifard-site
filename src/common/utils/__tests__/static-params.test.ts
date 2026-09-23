// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { EMPTY_COLLECTION_SLUG, localeSlugParams } from '../static-params';

describe('localeSlugParams', () => {
  it('crosses every slug with both locales', () => {
    expect(localeSlugParams(['a', 'b'])).toEqual([
      { locale: 'en', slug: 'a' },
      { locale: 'en', slug: 'b' },
      { locale: 'fa', slug: 'a' },
      { locale: 'fa', slug: 'b' },
    ]);
  });

  it('never returns an empty list, which Cache Components refuses at build time', () => {
    expect(localeSlugParams([])).toEqual([
      { locale: 'en', slug: EMPTY_COLLECTION_SLUG },
      { locale: 'fa', slug: EMPTY_COLLECTION_SLUG },
    ]);
  });

  it('uses a placeholder no real slug can collide with', () => {
    expect(EMPTY_COLLECTION_SLUG).not.toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });
});
