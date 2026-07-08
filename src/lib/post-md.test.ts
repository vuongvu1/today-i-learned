import { describe, it, expect } from 'vitest';
import { slugify, buildMarkdown } from './post-md';

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('Hello World')).toBe('hello-world');
  });
  it('strips punctuation and collapses separators', () => {
    expect(slugify('  useDeferredValue: a React Hook!  ')).toBe('usedeferredvalue-a-react-hook');
  });
});

describe('buildMarkdown', () => {
  it('quotes title, includes description, ends with newline', () => {
    const md = buildMarkdown({
      title: 'My Post',
      date: '2026-07-07T00:00:00.000Z',
      description: 'A note',
      body: '# Hi\n\ncontent',
    });
    expect(md).toBe(
      '---\ntitle: "My Post"\ndate: 2026-07-07T00:00:00.000Z\ndescription: "A note"\n---\n\n# Hi\n\ncontent\n',
    );
  });
  it('omits description when empty', () => {
    const md = buildMarkdown({ title: 'X', date: 'D', body: 'b' });
    expect(md).toBe('---\ntitle: "X"\ndate: D\n---\n\nb\n');
  });
  it('escapes double quotes in title (YAML-safe)', () => {
    const md = buildMarkdown({ title: 'say "hi"', date: 'D', body: 'b' });
    expect(md).toContain('title: "say \\"hi\\""');
  });
  it('escapes backslashes in title (YAML-safe)', () => {
    const md = buildMarkdown({ title: 'Regex \\d word', date: 'D', body: 'b' });
    expect(md).toContain('title: "Regex \\\\d word"');
  });
});
