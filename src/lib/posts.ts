import { getCollection, type CollectionEntry } from 'astro:content';
import { isLocalPreview } from './jekyll-loader';

export type PostEntry = CollectionEntry<'posts'> | CollectionEntry<'drafts'>;

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isoDay(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(date: Date) {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function postHref(post: PostEntry) {
  return post.data.draft ? `/drafts/${post.id}` : `/posts/${post.id}`;
}

function byDateDesc(a: PostEntry, b: PostEntry) {
  const diff = b.data.date.getTime() - a.data.date.getTime();
  if (diff !== 0) return diff;
  return a.id < b.id ? 1 : -1;
}

export async function getPublishedPosts() {
  const posts = await getCollection('posts');
  return posts.sort(byDateDesc);
}

export async function getDraftPosts() {
  if (!isLocalPreview()) return [];
  const posts = await getCollection('drafts');
  return posts.sort(byDateDesc);
}

export function neighbors(posts: PostEntry[], id: string) {
  const index = posts.findIndex((post) => post.id === id);
  return {
    previous: index > 0 ? posts[index - 1] : undefined,
    next: index >= 0 && index < posts.length - 1 ? posts[index + 1] : undefined,
  };
}

export function recentPosts(posts: PostEntry[], limit = 5) {
  const updated = posts
    .filter((post) => post.data.updateTime)
    .sort((a, b) => (b.data.updateTime?.getTime() ?? 0) - (a.data.updateTime?.getTime() ?? 0));
  const rest = posts.filter((post) => !post.data.updateTime);
  return [...updated, ...rest].slice(0, limit);
}

const CATEGORY_ORDER = ['技术', '工具', '生活', '随笔'];

export interface CategoryGroup {
  name: string;
  key: string;
  posts: PostEntry[];
}

export function groupCategories(posts: PostEntry[]) {
  const groups = new Map<string, PostEntry[]>();
  for (const post of posts) {
    const name = post.data.category || '未分类';
    const list = groups.get(name) ?? [];
    list.push(post);
    groups.set(name, list);
  }
  const rank = (name: string) => {
    const index = CATEGORY_ORDER.indexOf(name);
    return index === -1 ? CATEGORY_ORDER.length : index;
  };
  return [...groups.entries()]
    .map(([name, items]) => ({
      name,
      key: slugify(name) || name,
      posts: items,
    }))
    .sort((a, b) => rank(a.name) - rank(b.name));
}

export function tagMap(posts: PostEntry[]) {
  const tags = new Map<string, PostEntry[]>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      const list = tags.get(tag) ?? [];
      list.push(post);
      tags.set(tag, list);
    }
  }
  return [...tags.entries()].sort((a, b) => a[0].localeCompare(b[0], 'zh', { numeric: true, sensitivity: 'base' }));
}

export function compareByCountThenName(a: { name: string; count: number }, b: { name: string; count: number }) {
  if (a.count !== b.count) return b.count - a.count;
  if (a.name === b.name) return 0;
  return [a.name, b.name].sort()[0] === a.name ? -1 : 1;
}

export function trendingTags(posts: PostEntry[], limit = 10) {
  return tagMap(posts)
    .map(([name, items]) => ({ name, key: slugify(name) || name, count: items.length }))
    .sort(compareByCountThenName)
    .slice(0, limit);
}

export const PAGE_SIZE = 10;

export function paginate(posts: PostEntry[], page: number) {
  const totalPosts = posts.length;
  const totalPages = Math.max(1, Math.ceil(totalPosts / PAGE_SIZE));
  const current = Math.min(Math.max(page, 1), totalPages);
  const start = (current - 1) * PAGE_SIZE;
  return {
    posts: posts.slice(start, start + PAGE_SIZE),
    page: current,
    totalPages,
    totalPosts,
  };
}

export interface Pager {
  showPrevMore: boolean;
  newPrevPage: number;
  showNextMore: boolean;
  newNextPage: number;
  pagers: number[];
}

export function buildPager(current: number, total: number): Pager {
  const pagerCount = 5;
  const half = Math.floor((pagerCount - 1) / 2);
  let showPrevMore = false;
  let newPrevPage = 1;
  let showNextMore = false;
  let newNextPage = total;

  if (total > pagerCount) {
    if (current > pagerCount - half) {
      showPrevMore = true;
      newPrevPage = Math.max(1, current - pagerCount + 2);
    }
    if (current < total - half) {
      showNextMore = true;
      newNextPage = Math.min(total, current + pagerCount - 2);
    }
  }

  const pagers: number[] = [];
  const pushRange = (start: number, end: number) => {
    for (let n = start; n <= end; n += 1) pagers.push(n);
  };

  if (showPrevMore && !showNextMore) pushRange(total - pagerCount + 2, total - 1);
  else if (!showPrevMore && showNextMore) pushRange(2, pagerCount - 1);
  else if (showPrevMore && showNextMore) {
    const offset = Math.floor((pagerCount - 3) / 2);
    pushRange(current - offset, current + offset);
  } else pushRange(2, total - 1);

  return { showPrevMore, newPrevPage, showNextMore, newNextPage, pagers };
}

export function homeHref(page: number) {
  return page <= 1 ? '/home' : `/home/page${page}`;
}

export function draftHref(page: number) {
  return page <= 1 ? '/drafts' : `/drafts/page${page}`;
}

export async function buildSearchIndex() {
  const posts = await getPublishedPosts();
  const drafts = await getDraftPosts();
  const categories = groupCategories(posts).map((group) => ({
    name: group.name,
    url: `/categories#${encodeURIComponent(group.key)}`,
  }));
  const tags = tagMap(posts)
    .map(([name, items]) => ({
      name,
      count: items.length,
      url: `/tags#${encodeURIComponent(slugify(name) || name)}`,
    }))
    .sort(compareByCountThenName)
    .map(({ name, url }) => ({ name, url }));

  return {
    posts: [...posts, ...drafts].map((post) => ({
      title: post.data.title,
      url: postHref(post),
    })),
    categories,
    tags,
  };
}
