import { Children, cloneElement, Fragment, isValidElement, type ComponentPropsWithoutRef, type ReactNode } from "react";

const intactText = /[+−-]?\$\d+(?:,\d{3})*(?:\.\d+)?|[\p{L}\p{N}]+(?:[-‐‑][\p{L}\p{N}]+)+/gu;
const tableParts = new Set(["thead", "tbody", "tfoot", "tr", "th", "td"]);
const displayParts = new Set(["b", "strong", "small", "span", "em", "code", "p", "div"]);

function tableText(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let offset = 0;

  for (const { 0: token, index } of text.matchAll(intactText)) {
    parts.push(text.slice(offset, index), <span className="admin-table-token" key={index}>{token}</span>);
    offset = index + token.length;
  }

  return parts.length ? [...parts, text.slice(offset)] : text;
}

function formatCells(children: ReactNode, inCell = false): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === "string") return inCell ? tableText(child) : child;
    if (!isValidElement<{ children?: ReactNode }>(child)) return child;

    const type = child.type;
    if (type === Fragment || (typeof type === "string" && (inCell ? displayParts : tableParts).has(type))) {
      return cloneElement(child, {}, formatCells(child.props.children, inCell || type === "td" || type === "th"));
    }

    return child;
  });
}

export function AdminTable({ children, ...props }: ComponentPropsWithoutRef<"table">) {
  return <table {...props}>{formatCells(children)}</table>;
}
