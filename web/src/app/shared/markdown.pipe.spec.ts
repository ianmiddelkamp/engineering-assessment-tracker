import { MarkdownPipe } from './markdown.pipe';

describe('MarkdownPipe', () => {
  const pipe = new MarkdownPipe();

  it('renders basic markdown to HTML', () => {
    expect(pipe.transform('**bold** and a [link](https://example.com)')).toContain('<strong>bold</strong>');
    expect(pipe.transform('**bold**')).toContain('<strong>bold</strong>');
  });

  it('returns an empty string for null/undefined/empty input', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform('')).toBe('');
  });
});
