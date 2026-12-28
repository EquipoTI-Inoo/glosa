import type { ReactNode } from "react";
import Link from "next/link";
import { inlineText, parseMarkdown, type BlockNode, type InlineNode } from "@/lib/markdown/parse";
import { slugify } from "@/lib/blog/posts";

function Inline({ nodes }: { nodes: InlineNode[] }) {
  return <>{nodes.map((node, i) => renderInline(node, i))}</>;
}

function renderInline(node: InlineNode, key: number): ReactNode {
  switch (node.type) {
    case "text":
      return node.value;
    case "strong":
      return <strong key={key}><Inline nodes={node.children} /></strong>;
    case "em":
      return <em key={key}><Inline nodes={node.children} /></em>;
    case "del":
      return <del key={key}><Inline nodes={node.children} /></del>;
    case "code":
      return <code key={key}>{node.value}</code>;
    case "break":
      return <br key={key} />;
    case "cite":
      return (
        <span key={key} className="cite mx-0.5 inline-block align-baseline" aria-label={`cita ${node.n}`}>
          [{node.n}]
        </span>
      );
    case "link":
      return node.internal ? (
        <Link key={key} href={node.href}><Inline nodes={node.children} /></Link>
      ) : (
        <a key={key} href={node.href} target="_blank" rel="noopener noreferrer">
          <Inline nodes={node.children} />
        </a>
      );
  }
}

function Block({ node }: { node: BlockNode }) {
  switch (node.type) {
    case "heading": {
      const text = inlineText(node.children);
      if (node.level <= 2) return <h2 id={slugify(text)}><Inline nodes={node.children} /></h2>;
      return <h3><Inline nodes={node.children} /></h3>;
    }
    case "paragraph":
      return <p><Inline nodes={node.children} /></p>;
    case "list": {
      const items = node.items.map((item, i) => <li key={i}><Inline nodes={item} /></li>);
      return node.ordered ? <ol start={node.start}>{items}</ol> : <ul>{items}</ul>;
    }
    case "blockquote":
      return <blockquote>{node.children.map((child, i) => <Block key={i} node={child} />)}</blockquote>;
    case "table":
      return (
        <div className="pub-table-wrap">
          <table>
            <thead>
              <tr>{node.header.map((cell, i) => <th key={i} scope="col"><Inline nodes={cell} /></th>)}</tr>
            </thead>
            <tbody>
              {node.rows.map((row, r) => (
                <tr key={r}>{row.map((cell, c) => <td key={c}><Inline nodes={cell} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "code":
      return <pre className="overflow-x-auto rounded-[12px] p-4 text-sm"><code>{node.value}</code></pre>;
    case "hr":
      return <hr />;
  }
}

export function Markdown({ source }: { source: string }) {
  const blocks = parseMarkdown(source);
  return <>{blocks.map((block, i) => <Block key={i} node={block} />)}</>;
}
