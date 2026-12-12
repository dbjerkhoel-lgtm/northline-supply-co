import { Children, cloneElement, Fragment, isValidElement, useLayoutEffect, useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";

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
  const ref = useRef<HTMLTableElement>(null);

  useLayoutEffect(() => {
    const table = ref.current;
    const panel = table?.parentElement;
    if (!table || !panel) return;

    // Measure the same rows we display, including sort buttons, badges and open
    // controls. The minimum width can change with a filter, font or zoom level.
    const fit = () => {
      if (window.matchMedia("(max-width: 700px)").matches) {
        table.setAttribute("data-cards", "");
        return;
      }
      const top = panel.scrollTop;
      table.removeAttribute("data-cards");
      if (table.offsetWidth > panel.clientWidth) table.setAttribute("data-cards", "");
      panel.scrollTop = top;
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(panel);
    table.addEventListener("toggle", fit, true);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      resize.disconnect();
      table.removeEventListener("toggle", fit, true);
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [children]);

  return <table {...props} ref={ref}>{formatCells(children)}</table>;
}
