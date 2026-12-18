import MarkdownIt from 'markdown-it';

// Repository documents are untrusted. Render text and structure, never active
// HTML or external resources. Preserve the original file for copy and anchors.
export function previews(files) {
  const md = new MarkdownIt({ html: false, linkify: false });
  md.renderer.rules.image = (tokens, i) => md.utils.escapeHtml(tokens[i].content);
  md.renderer.rules.link_open = () => '<span class="doc-link">';
  md.renderer.rules.link_close = () => '</span>';
  const entries = Object.entries(files)
    .filter(([path]) => /\.(md|markdown|mdx)$/i.test(path))
    .map(([path, source]) => [path, md.render(source)]);
  return Object.fromEntries(entries);
}
