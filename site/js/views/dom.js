/** Makes an element. A text goes in as text and never as HTML, so a receipt cannot bring code with it. */
export function el(tag, properties = {}, ...children) {
  const made = Object.assign(document.createElement(tag), properties);
  made.append(...children);
  return made;
}

/** The hand that points at a line. It is drawn once in index.html. */
export function hand() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#hand");
  svg.setAttribute("class", "hand");
  svg.setAttribute("aria-hidden", "true");
  svg.append(use);
  return svg;
}
