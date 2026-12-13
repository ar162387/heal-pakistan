import DOMPurify from "dompurify";
import { sanitizeHtml } from "./utils";
import "./article.css";

export function articleBody(content: string, title: string) {
  const doc = new DOMParser().parseFromString(sanitizeHtml(content), "text/html");
  const first = doc.body.firstElementChild;
  if (title.trim() && first?.textContent?.trim() === title.trim()) first.remove();
  doc.querySelectorAll<HTMLElement>("p,h1,h2,h3,h4,h5,h6").forEach((node) => {
    const align = node.style.textAlign;
    if (["center", "right", "justify", "left"].includes(align)) node.dataset.align = align;
  });
  return DOMPurify.sanitize(doc.body.innerHTML, {
    ADD_TAGS: ["iframe"],
    ADD_ATTR: ["allowfullscreen"],
    FORBID_ATTR: ["style", "srcdoc"],
  });
}
