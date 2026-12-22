// Building blocks for the content of a page. Running text goes inside <Prose>, which
// styles ordinary headings, paragraphs, lists, links, tables and code.
import { useState } from "react";
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import lean from "highlightjs-lean";
import { marked } from "marked";
import DOMPurify from "dompurify";
import ButtonIcon from "./ButtonIcon.jsx";
import { newTab } from "../site/site.js";

hljs.registerLanguage("bash", bash);
hljs.registerLanguage("lean", lean);

export function Prose({ children }) {
  return <div className="prose">{children}</div>;
}

// A titled part of a page. `id` lets other pages link straight to it.
export function Section({ id, title, intro, children }) {
  return (
    <section className="page-section" id={id}>
      <h2>{title}</h2>
      {intro && <p className="page-section-intro">{intro}</p>}
      {children}
    </section>
  );
}

// A link drawn as a button. `kind` is "primary" (filled) or "secondary" (outlined).
export function ButtonLink({ href, kind = "primary", external, children }) {
  return (
    <a className={`button button-${kind}`} href={href} {...(external ? newTab : {})}>
      {children}
      {external && <ButtonIcon name="external" />}
    </a>
  );
}

export function Buttons({ children }) {
  return <div className="buttons">{children}</div>;
}

// A block of code with a small button in its top right corner to copy it. `language` is "lean" or "bash"; `title`
// replaces the label in its bar, for example with a file name.
export function CodeBlock({ code, language = "lean", title }) {
  const [copied, setCopied] = useState(false);
  const text = code.trim();
  const copy = () => navigator.clipboard.writeText(text).then(() => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  });
  return (
    <div className="code-block">
      <div className="code-block-bar">
        <span>{title || (language === "bash" ? "Terminal" : "Lean")}</span>
        <button type="button" onClick={copy} aria-label={copied ? "Copied" : "Copy the code"} title={copied ? "Copied" : "Copy"}>
          {/* Two overlapping sheets; a tick once the code has been copied. */}
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {copied ? <path d="M3 8.5l3.2 3.2L13 4.5" /> : <><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5v-.5a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" /></>}
          </svg>
        </button>
      </div>
      <pre><code dangerouslySetInnerHTML={{ __html: hljs.highlight(text, { language }).value }} /></pre>
    </div>
  );
}

// A short aside that should stand out from the running text.
export function Note({ title, children }) {
  return (
    <aside className="note">
      {title && <strong>{title}</strong>}
      {children}
    </aside>
  );
}

// A list of links, each with a line of explanation: for "where to go next" lists.
// `items` is [{ title, note, href, external, id }]; an `id` lets a link land on that entry.
export function LinkList({ items }) {
  return (
    <ul className="link-list">
      {items.map((item) => (
        <li key={item.title} id={item.id}>
          <a href={item.href} {...(item.external ? newTab : {})}>
            <span>
              <strong>{item.title}</strong>
              {item.note && <span>{item.note}</span>}
            </span>
            <ButtonIcon name={item.external ? "external" : "arrow"} />
          </a>
        </li>
      ))}
    </ul>
  );
}

// Markdown text, rendered as running text. Raw HTML in it is cleaned before it is shown.
export function Markdown({ text }) {
  return <div className="prose" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(marked.parse(text)) }} />;
}
