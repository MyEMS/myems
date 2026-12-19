/**
 * SVG preview sanitizer, a 1:1 port of
 * myems-admin/app/helpers/svg-preview.js (renderSanitizedSvgPreview).
 *
 * Stored SVG markup can carry onload/onerror handlers or <script> nodes that
 * would run for every admin who opens the preview, so the source is never
 * assigned to innerHTML. Instead the markup is parsed with DOMParser and
 * rebuilt element-by-element, dropping blocked elements, event/on* attributes,
 * dangerous URL values and non-SVG namespaces.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';
const XMLNS_NS = 'http://www.w3.org/2000/xmlns/';

const BLOCKED_ELEMENTS = {
  animate: true,
  animatemotion: true,
  animatetransform: true,
  annotationxml: true,
  applet: true,
  audio: true,
  base: true,
  body: true,
  button: true,
  canvas: true,
  discard: true,
  embed: true,
  foreignobject: true,
  form: true,
  frame: true,
  frameset: true,
  handler: true,
  head: true,
  html: true,
  iframe: true,
  img: true,
  input: true,
  link: true,
  math: true,
  meta: true,
  noscript: true,
  object: true,
  option: true,
  script: true,
  select: true,
  set: true,
  slot: true,
  template: true,
  textarea: true,
  video: true
};

const BLOCKED_ATTRIBUTES = {
  archive: true,
  code: true,
  codebase: true,
  event: true,
  formaction: true,
  ping: true,
  srcdoc: true
};

const URL_ATTRIBUTES = {
  action: true,
  data: true,
  formaction: true,
  href: true,
  icon: true,
  ping: true,
  poster: true,
  profile: true,
  src: true,
  srcset: true
};

function compact(value) {
  // eslint-disable-next-line no-control-regex -- strip NUL/control/space chars so obfuscated schemes (e.g. "java\0script:") cannot slip past the URL checks, mirroring the legacy helper
  return String(value).replace(/[\u0000-\u0020\u007f\u2028\u2029\ufeff]+/g, '').toLowerCase();
}

function isDangerousUrl(value) {
  const url = compact(value);
  if (url.indexOf('javascript:') === 0 || url.indexOf('vbscript:') === 0) {
    return true;
  }
  if (url.indexOf('data:') === 0) {
    if (url.indexOf('data:image/') !== 0 || url.indexOf('data:image/svg') === 0) {
      return true;
    }
  }
  return false;
}

function containsDangerousUrl(value) {
  const parts = String(value).split(/[\s,]+/);
  for (let i = 0; i < parts.length; i += 1) {
    if (parts[i] && isDangerousUrl(parts[i])) {
      return true;
    }
  }
  return isDangerousUrl(value);
}

function cssHasDangerousUrl(value) {
  const packed = compact(value);
  if (
    packed.indexOf('javascript:') !== -1 ||
    packed.indexOf('vbscript:') !== -1 ||
    packed.indexOf('expression(') !== -1 ||
    packed.indexOf('behavior:') !== -1 ||
    packed.indexOf('-moz-binding') !== -1 ||
    packed.indexOf('data:text/html') !== -1 ||
    packed.indexOf('data:image/svg') !== -1 ||
    packed.indexOf('@import') !== -1
  ) {
    return true;
  }
  const re = /url\s*\(\s*(['"]?)([^)'"]*)\1\s*\)/gi;
  let match;
  while ((match = re.exec(String(value))) !== null) {
    if (compact(match[2]).charAt(0) !== '#') {
      return true;
    }
  }
  return false;
}

function attributeValueBlocked(localName, value) {
  const text = value == null ? '' : String(value);
  if (URL_ATTRIBUTES[localName] && containsDangerousUrl(text)) {
    return true;
  }
  if (localName === 'style' || /url\s*\(|javascript\s*:|vbscript\s*:/i.test(text)) {
    return cssHasDangerousUrl(text);
  }
  return false;
}

function isBlockedElement(node) {
  const name = (node.localName || '').toLowerCase().replace(/-/g, '');
  if (!name || BLOCKED_ELEMENTS[name]) {
    return true;
  }
  return !!(node.namespaceURI && node.namespaceURI !== SVG_NS);
}

function copyAttributes(sourceNode, target) {
  const attrs = sourceNode.attributes;
  if (!attrs) {
    return;
  }
  for (let i = 0; i < attrs.length; i += 1) {
    const attr = attrs[i];
    const rawLocal = attr.localName || '';
    const local = rawLocal.toLowerCase();
    const name = attr.name || rawLocal;
    const value = attr.value;
    if (!local || local.indexOf('on') === 0 || name.toLowerCase().indexOf('on') === 0) {
      continue;
    }
    if (BLOCKED_ATTRIBUTES[local]) {
      continue;
    }
    if (attr.namespaceURI === XMLNS_NS || local === 'xmlns') {
      const nsVal = compact(value);
      if (nsVal !== compact(SVG_NS) && nsVal !== compact(XLINK_NS) && nsVal !== compact(XML_NS)) {
        continue;
      }
    }
    if (attributeValueBlocked(local, value)) {
      continue;
    }
    if (attr.namespaceURI) {
      target.setAttributeNS(attr.namespaceURI, name, value);
    } else {
      target.setAttribute(rawLocal, value);
    }
  }
}

function cloneSvgNode(sourceNode) {
  if (!sourceNode || sourceNode.nodeType !== 1 || isBlockedElement(sourceNode)) {
    return null;
  }
  const name = (sourceNode.localName || '').toLowerCase();
  if (name === 'style') {
    const css = sourceNode.textContent || '';
    if (cssHasDangerousUrl(css)) {
      return null;
    }
    const styleEl = document.createElementNS(SVG_NS, 'style');
    styleEl.textContent = css;
    return styleEl;
  }
  const clean = document.createElementNS(SVG_NS, sourceNode.localName);
  copyAttributes(sourceNode, clean);
  for (let i = 0; i < sourceNode.childNodes.length; i += 1) {
    const child = sourceNode.childNodes[i];
    if (child.nodeType === 1) {
      const cloned = cloneSvgNode(child);
      if (cloned) {
        clean.appendChild(cloned);
      }
    } else if (child.nodeType === 3 || child.nodeType === 4) {
      clean.appendChild(document.createTextNode(child.nodeValue));
    }
  }
  return clean;
}

function clearContainer(container) {
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
}

/**
 * Rebuild sourceCode as sanitized SVG DOM inside container.
 * A blank / invalid / non-svg source simply leaves the container cleared.
 */
export function renderSanitizedSvgPreview(container, sourceCode) {
  if (!container) {
    return;
  }
  clearContainer(container);
  if (typeof sourceCode !== 'string' || sourceCode.trim() === '') {
    return;
  }
  let parsed;
  try {
    parsed = new DOMParser().parseFromString(sourceCode, 'image/svg+xml');
  } catch {
    return;
  }
  const root = parsed && parsed.documentElement;
  if (!root || root.nodeType !== 1 || (root.localName || '').toLowerCase() !== 'svg') {
    return;
  }
  let clean;
  try {
    clean = cloneSvgNode(root);
  } catch {
    clearContainer(container);
    return;
  }
  if (clean) {
    container.appendChild(clean);
  }
}
