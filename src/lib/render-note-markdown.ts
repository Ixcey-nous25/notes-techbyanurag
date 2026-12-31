import { unified } from 'unified';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import type { Root, RootContent } from 'hast';

const safeMarkdown = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize);

const processor = safeMarkdown().use(rehypeStringify);

export type SafeNoteNode =
  | { type: 'text'; value: string }
  | {
      type: 'element';
      tagName: string;
      properties: Record<string, unknown>;
      children: SafeNoteNode[];
    };

export const safeNoteTags = new Set([
  'a', 'blockquote', 'br', 'code', 'del', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'hr', 'img', 'li', 'ol', 'p', 'pre', 's', 'strong', 'sub', 'sup', 'table', 'tbody',
  'td', 'th', 'thead', 'tr', 'ul',
]);

export const safeNoteAttributes = new Set([
  'align', 'alt', 'className', 'href', 'src', 'start', 'title',
]);

function toSafeNode(node: RootContent): SafeNoteNode | null {
  if (node.type === 'text') return { type: 'text', value: node.value };
  if (node.type !== 'element') return null;

  return {
    type: 'element',
    tagName: node.tagName,
    properties: node.properties as Record<string, unknown>,
    children: node.children.flatMap((child) => {
      const safeChild = toSafeNode(child);
      return safeChild ? [safeChild] : [];
    }),
  };
}

export async function renderSafeNoteMarkdownTree(markdown: string): Promise<SafeNoteNode[]> {
  const tree = await safeMarkdown.run(safeMarkdown.parse(markdown)) as Root;
  return tree.children.flatMap((node) => {
    const safeNode = toSafeNode(node);
    return safeNode ? [safeNode] : [];
  });
}

export async function renderSafeNoteMarkdown(markdown: string): Promise<string> {
  return String(await processor.process(markdown));
}
