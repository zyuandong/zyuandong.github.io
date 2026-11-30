const RAW = /\{%-?\s*raw\s*-?%\}([\s\S]*?)\{%-?\s*endraw\s*-?%\}/g;
const COMMENT = /\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g;
const HIGHLIGHT = /\{%-?\s*highlight\s+([^\s%]+)(?:\s+linenos)?\s*-?%\}([\s\S]*?)\{%-?\s*endhighlight\s*-?%\}/g;
const LINK = /\{%-?\s*link\s+([^\s%]+)\s*-?%\}/g;
const POST_URL = /\{%-?\s*post_url\s+([^\s%]+)\s*-?%\}/g;

export function slugFromFilename(filename: string) {
  const base = filename.replace(/\.md$/i, '').split('/').pop() ?? filename;
  const dated = base.match(/^\d{4}-\d{2}-\d{2}-(.+)$/);
  return dated ? dated[1] : base;
}

export function dateFromFilename(filename: string) {
  const base = filename.split('/').pop() ?? filename;
  const matched = base.match(/^(\d{4})-(\d{2})-(\d{2})-/);
  if (!matched) return undefined;
  return new Date(Number(matched[1]), Number(matched[2]) - 1, Number(matched[3]));
}

function hrefForLink(target: string) {
  const slug = slugFromFilename(target);
  return target.includes('_drafts') ? `/drafts/${slug}` : `/posts/${slug}`;
}

/** 把文章里的 Jekyll Liquid 转成 Markdown，不改源文件。 */
export function preprocessLiquid(markdown: string) {
  const raws: string[] = [];
  let text = markdown.replace(RAW, (_, inner: string) => {
    raws.push(inner);
    return `\u0000RAW${raws.length - 1}\u0000`;
  });

  text = text.replace(COMMENT, '');
  text = text.replace(HIGHLIGHT, (_, lang: string, code: string) => {
    const body = code.replace(/^\n/, '').replace(/\n$/, '');
    return `\n\`\`\`${lang}\n${body}\n\`\`\`\n`;
  });
  text = text.replace(LINK, (_, target: string) => hrefForLink(target.trim()));
  text = text.replace(POST_URL, (_, slug: string) => `/posts/${slugFromFilename(slug.trim())}`);
  text = text.replace(/\u0000RAW(\d+)\u0000/g, (_, index: string) => raws[Number(index)] ?? '');
  return text;
}

export function makeExcerpt(markdown: string, limit = 150) {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_~>#|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= limit) return text;
  return `${text.slice(0, limit - 3)}...`;
}
