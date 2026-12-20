import { memo } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { normalizeReply } from "./normalizeReply";
import styles from "./ConciergePanel.module.css";

const plugins = [remarkGfm];
const elements = [
  "p", "strong", "em", "del", "br", "hr", "blockquote", "pre", "code",
  "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "a",
  "table", "thead", "tbody", "tr", "th", "td",
];

function safeLink(value: string) {
  if (value.startsWith("#")) return value;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
    return value;
  }
  try {
    const url = new URL(value);
    if (url.username || url.password) return "";
    return ["https:", "http:", "tel:", "mailto:"].includes(url.protocol)
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function labelWideRows(table: HTMLTableElement | null) {
  const headers = table?.tHead?.rows[0]?.cells;
  if (!table || !headers || headers.length < 6) return;
  for (const row of Array.from(table.tBodies[0]?.rows ?? [])) {
    for (const cell of Array.from(row.cells)) {
      cell.dataset.label = headers[cell.cellIndex]?.textContent ?? "";
    }
  }
}

const components: Components = {
  a({ href, children }) {
    if (!href) return <>{children}</>;
    const external = href.startsWith("https:") || href.startsWith("http:");
    return (
      <a href={href} target={external ? "_blank" : undefined} rel="noopener noreferrer">
        {children}
      </a>
    );
  },
  table({ children }) {
    return (
      <div className={styles.tableWrap} role="region" aria-label="Comparison table" tabIndex={0}>
        <table ref={labelWideRows}>{children}</table>
      </div>
    );
  },
};

export default memo(function TrailMateMessage({ text }: { text: string }) {
  return (
    <div className={styles.markdown}>
      <Markdown
        skipHtml
        allowedElements={elements}
        remarkPlugins={plugins}
        urlTransform={safeLink}
        components={components}
      >
        {normalizeReply(text)}
      </Markdown>
    </div>
  );
});
