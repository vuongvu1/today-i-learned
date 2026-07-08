export function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const yamlStr = (s: string): string =>
  `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

export function buildMarkdown(fields: {
  title: string;
  date: string;
  description?: string;
  body: string;
}): string {
  const lines = ['---', `title: ${yamlStr(fields.title)}`, `date: ${fields.date}`];
  if (fields.description) lines.push(`description: ${yamlStr(fields.description)}`);
  lines.push('---', '', fields.body, '');
  return lines.join('\n');
}
