import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import matter from 'gray-matter';
import type { Loader } from 'astro/loaders';
import { dateFromFilename, makeExcerpt, preprocessLiquid, slugFromFilename } from './liquid';

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));

export function isLocalPreview() {
  return import.meta.env.DEV || process.env.NODE_ENV === 'development';
}

function asLocalDate(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate());
  }
  if (typeof value === 'string') {
    const matched = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (matched) return new Date(Number(matched[1]), Number(matched[2]) - 1, Number(matched[3]));
  }
  return undefined;
}

function asTags(value: unknown) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return [];
}

function asCategory(value: unknown) {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (Array.isArray(value) && value.length) return String(value[0]).trim();
  return '';
}

async function listMarkdown(dir: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listMarkdown(full)));
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(full);
  }
  return files;
}

export function jekyllLoader(options: { dirName: '_posts' | '_drafts'; draft: boolean }): Loader {
  let listening = false;

  const sync: Loader['load'] = async ({ store, logger, parseData, renderMarkdown, generateDigest }) => {
    store.clear();
    if (options.draft && !isLocalPreview()) return;

    const dir = path.join(repoRoot, options.dirName);
    const files = await listMarkdown(dir);
    const used = new Set<string>();

    for (const file of files) {
      try {
        const raw = await readFile(file, 'utf8');
        const parsed = matter(raw);
        const filename = path.basename(file);
        let id = slugFromFilename(filename);
        while (used.has(id)) id = `${id}-2`;
        used.add(id);

        const fileStat = await stat(file);
        const filenameDate = dateFromFilename(filename);
        const createTime = asLocalDate(parsed.data.create_time);
        const updateTime = asLocalDate(parsed.data.update_time);
        const mtime = new Date(fileStat.mtime);
        const date =
          filenameDate ??
          createTime ??
          updateTime ??
          new Date(mtime.getFullYear(), mtime.getMonth(), mtime.getDate());
        const body = preprocessLiquid(parsed.content);
        const data = await parseData({
          id,
          filePath: path.relative(path.join(repoRoot, 'astro'), file),
          data: {
            title: typeof parsed.data.title === 'string' && parsed.data.title.trim()
              ? parsed.data.title.trim()
              : id,
            category: options.draft ? '草稿' : asCategory(parsed.data.category ?? parsed.data.categories),
            tags: asTags(parsed.data.tags),
            date,
            updateTime,
            excerpt: makeExcerpt(body),
            draft: options.draft,
          },
        });

        const rendered = await renderMarkdown(body, { fileURL: pathToFileURL(file) });
        store.set({
          id,
          data,
          body,
          filePath: path.relative(path.join(repoRoot, 'astro'), file),
          rendered,
          digest: generateDigest(raw),
        });
      } catch (error) {
        logger.warn(`跳过 ${path.relative(repoRoot, file)}：${error instanceof Error ? error.message : String(error)}`);
      }
    }
  };

  return {
    name: `jekyll-${options.dirName}`,
    load: async (context) => {
      await sync(context);
      const dir = path.join(repoRoot, options.dirName);
      if (!context.watcher || listening) return;
      listening = true;
      try {
        context.watcher.add(dir);
      } catch {
        return;
      }
      const reload = (file: string) => {
        if (file.startsWith(dir) && file.endsWith('.md')) void sync(context);
      };
      context.watcher.on('add', reload);
      context.watcher.on('change', reload);
      context.watcher.on('unlink', reload);
    },
  };
}

