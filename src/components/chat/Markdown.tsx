"use client";

import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { parseMarkdown, type BlockNode, type InlineNode } from "@/lib/markdown/parse";
import type { Citation } from "@/lib/types";

type Props = {
  content: string;
  citations?: Citation[];
  onCite?: (citation: Citation) => void;
  /** Se llama al seguir un enlace interno (p. ej. para cerrar el panel de Alexia). */
  onNavigate?: () => void;
};

/**
 * Renderiza Markdown como elementos React (sin dangerouslySetInnerHTML).
 * Los enlaces internos usan <Link> de Next.js; los externos abren en otra pestaña.
 */
export function Markdown({ content, citations, onCite, onNavigate }: Props) {
  const blocks = parseMarkdown(content);
  return <div className="alexia-md space-y-2.5">{blocks.map((block, index) => renderBlock(block, `b${index}`))}</div>;

  function renderInline(nodes: InlineNode[], key: string): ReactNode[] {
    return nodes.map((node, index) => {
      const k = `${key}-${index}`;
      switch (node.type) {
        case "text":
          return <Fragment key={k}>{node.value}</Fragment>;
        case "break":
          return <br key={k} />;
        case "strong":
          return (
            <strong key={k} className="font-semibold text-ink">
              {renderInline(node.children, k)}
            </strong>
          );
        case "em":
          return <em key={k}>{renderInline(node.children, k)}</em>;
        case "del":
          return <del key={k}>{renderInline(node.children, k)}</del>;
        case "code":
          return (
            <code key={k} className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[0.85em]">
              {node.value}
            </code>
          );
        case "cite": {
          const citation = citations?.[node.n - 1];
          if (!citation || !onCite) return <Fragment key={k}>[{node.n}]</Fragment>;
          return (
            <button
              key={k}
              type="button"
              className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-[12px] border border-[#1B2F5B]/30 bg-[#34508A] px-1 align-baseline font-mono text-[11px] font-medium text-white"
              onClick={() => onCite(citation)}
              aria-label={`Abrir cita ${node.n}: ${citation.title}`}
            >
              {node.n}
            </button>
          );
        }
        case "link":
          if (node.internal) {
            return (
              <Link key={k} href={node.href} onClick={onNavigate} className="font-medium text-primary-text underline underline-offset-2">
                {renderInline(node.children, k)}
              </Link>
            );
          }
          return (
            <a
              key={k}
              href={node.href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="break-words text-primary-text underline underline-offset-2"
            >
              {renderInline(node.children, k)}
            </a>
          );
      }
    });
  }

  function renderBlock(block: BlockNode, key: string): ReactNode {
    switch (block.type) {
      case "heading": {
        const size =
          block.level <= 2 ? "text-[15.5px] font-semibold" : block.level === 3 ? "text-[14.5px] font-semibold" : "text-sm font-semibold";
        const Tag = `h${Math.min(6, block.level + 2)}` as "h3" | "h4" | "h5" | "h6";
        return (
          <Tag key={key} className={`${size} mt-3 text-ink first:mt-0`}>
            {renderInline(block.children, key)}
          </Tag>
        );
      }
      case "paragraph":
        return (
          <p key={key} className="leading-6">
            {renderInline(block.children, key)}
          </p>
        );
      case "list": {
        const items = block.items.map((item, index) => (
          <li key={`${key}-${index}`} className="pl-1 leading-6">
            {renderInline(item, `${key}-${index}`)}
          </li>
        ));
        return block.ordered ? (
          <ol key={key} start={block.start} className="list-decimal space-y-1 pl-5">
            {items}
          </ol>
        ) : (
          <ul key={key} className="list-disc space-y-1 pl-5">
            {items}
          </ul>
        );
      }
      case "code":
        return (
          <pre key={key} className="overflow-x-auto rounded-[10px] border border-border bg-surface-2 p-3 text-[12.5px] leading-5">
            <code className="font-mono">{block.value}</code>
          </pre>
        );
      case "blockquote":
        return (
          <blockquote key={key} className="space-y-2 border-l-2 border-[#C2A15A] pl-3 text-ink-2">
            {block.children.map((child, index) => renderBlock(child, `${key}-${index}`))}
          </blockquote>
        );
      case "table":
        return (
          <div key={key} className="max-w-full overflow-x-auto rounded-[10px] border border-border">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead className="bg-surface-2">
                <tr>
                  {block.header.map((cell, index) => (
                    <th
                      key={index}
                      scope="col"
                      className="border-b border-border px-2.5 py-1.5 font-semibold"
                      style={block.align[index] ? { textAlign: block.align[index] ?? undefined } : undefined}
                    >
                      {renderInline(cell, `${key}-h${index}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-border last:border-0">
                    {row.map((cell, index) => (
                      <td
                        key={index}
                        className="px-2.5 py-1.5 align-top"
                        style={block.align[index] ? { textAlign: block.align[index] ?? undefined } : undefined}
                      >
                        {renderInline(cell, `${key}-${rowIndex}-${index}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case "hr":
        return <hr key={key} className="border-border" />;
    }
  }
}
