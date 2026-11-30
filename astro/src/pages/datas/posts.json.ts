import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../../lib/posts';

export const GET: APIRoute = async () => {
  const data = await buildSearchIndex();
  return new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
