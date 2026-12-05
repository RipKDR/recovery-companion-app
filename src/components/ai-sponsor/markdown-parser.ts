// Minimal, safe markdown tokenizer for AI replies: headings, paragraphs, lists, bold, italics, inline code.
// Produces plain data (no HTML strings), rendered by Markdown.tsx as React elements.
// ponytail: no tables, links, blockquotes, nested lists or code fences; those render as plain text.

export type InlineNode =
  | { type: 'text'; text: string }
  | { type: 'strong' | 'em' | 'del'; children: InlineNode[] }
  | { type: 'code'; text: string }

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3; children: InlineNode[] }
  | { type: 'paragraph'; lines: InlineNode[][] }
  | { type: 'list'; ordered: boolean; items: InlineNode[][] }

const INLINE_PATTERN = /(\*\*[^*]+?\*\*|__[^_]+?__|~~[^~]+?~~|`[^`]+`|\*[^*\s](?:[^*]*[^*\s])?\*|\b_[^_\s](?:[^_]*[^_\s])?_\b)/

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = []
  for (const part of text.split(INLINE_PATTERN)) {
    if (!part) continue
    if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) {
      nodes.push({ type: 'strong', children: parseInline(part.slice(2, -2)) })
    } else if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      nodes.push({ type: 'del', children: parseInline(part.slice(2, -2)) })
    } else if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      nodes.push({ type: 'code', text: part.slice(1, -1) })
    } else if (part.length > 2 && ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_')))) {
      nodes.push({ type: 'em', children: parseInline(part.slice(1, -1)) })
    } else {
      nodes.push({ type: 'text', text: part })
    }
  }
  return nodes
}

const HEADING = /^(#{1,6})\s+(.*)$/
const UNORDERED_ITEM = /^\s*[-*+•]\s+(.*)$/
const ORDERED_ITEM = /^\s*\d+[.)]\s+(.*)$/

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = []
  let paragraph: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null

  const flushParagraph = () => {
    if (paragraph.length > 0) blocks.push({ type: 'paragraph', lines: paragraph.map(parseInline) })
    paragraph = []
  }
  const flushList = () => {
    if (list) blocks.push({ type: 'list', ordered: list.ordered, items: list.items.map(parseInline) })
    list = null
  }

  for (const line of source.replace(/\r\n?/g, '\n').split('\n')) {
    if (!line.trim()) {
      flushParagraph()
      flushList()
      continue
    }
    const heading = line.match(HEADING)
    if (heading) {
      flushParagraph()
      flushList()
      const level = Math.min(heading[1].length, 3)
      blocks.push({ type: 'heading', level: level === 1 ? 1 : level === 2 ? 2 : 3, children: parseInline(heading[2].trim()) })
      continue
    }
    const unordered = line.match(UNORDERED_ITEM)
    const ordered = unordered ? null : line.match(ORDERED_ITEM)
    const itemText = unordered?.[1] ?? ordered?.[1]
    if (itemText !== undefined) {
      flushParagraph()
      const isOrdered = ordered !== null
      if (list && list.ordered !== isOrdered) flushList()
      if (!list) list = { ordered: isOrdered, items: [] }
      list.items.push(itemText)
      continue
    }
    if (list) {
      // A non-item line directly under a list item continues that item.
      const items: string[] = list.items
      items[items.length - 1] += ' ' + line.trim()
      continue
    }
    paragraph.push(line.trim())
  }
  flushParagraph()
  flushList()
  return blocks
}
