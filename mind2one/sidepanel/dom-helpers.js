function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function createSafeElement(tag, attrs, children) {
  attrs = attrs || {};
  children = children || [];
  const el = document.createElement(tag);
  for (const key in attrs) {
    if (!attrs.hasOwnProperty(key)) continue;
    const value = attrs[key];
    if (key === 'className') {
      el.className = value;
    } else if (key === 'textContent') {
      el.textContent = value;
    } else if (key === 'style' && typeof value === 'object') {
      Object.assign(el.style, value);
    } else if (key.startsWith('data-')) {
      const dataKey = key.slice(5).replace(/-([a-z])/g, function(_, c) { return c.toUpperCase(); });
      el.dataset[dataKey] = value;
    } else {
      el.setAttribute(key, value);
    }
  }
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (typeof child === 'string') {
      el.appendChild(document.createTextNode(child));
    } else if (child) {
      el.appendChild(child);
    }
  }
  return el;
}
