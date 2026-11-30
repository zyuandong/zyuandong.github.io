declare module 'gray-matter' {
  export interface GrayMatterFile<T = Record<string, unknown>> {
    data: T;
    content: string;
  }

  export default function matter(input: string): GrayMatterFile;
}
