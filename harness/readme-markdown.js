'use strict';

const fs = require('node:fs');
const path = require('node:path');
const MarkdownIt = require('./vendor/markdown-it-14.4.1.cjs');

// Parse repository Markdown as data only. No rendering, plugins or network.
const parser = MarkdownIt({ html: true, linkify: false, typographer: false });

function commentRemainder(content) {
  const start = content.match(/^\s*<!--/);
  if (!start) return content;
  const end = content.indexOf('-->', start[0].length);
  // An incomplete or ambiguous HTML token is not safe to discard.
  return end < 0 ? content : content.slice(end + 3);
}

function inlineProjection(tokens) {
  const result = { text: '', destinations: [], rawHtml: [] };

  function collect(items) {
    for (const token of items) {
      switch (token.type) {
        case 'text':
        case 'code_inline':
          // Text/escape/entity tokens are already decoded by the parser;
          // code content is literal, even if it looks like an HTML comment.
          result.text += token.content;
          break;
        case 'softbreak':
        case 'hardbreak':
          result.text += '\n';
          break;
        case 'html_inline': {
          const remainder = commentRemainder(token.content);
          if (remainder.trim()) result.rawHtml.push(remainder);
          break;
        }
        case 'link_open': {
          const href = token.attrGet('href');
          if (href !== null) result.destinations.push(href);
          break;
        }
        case 'image': {
          const src = token.attrGet('src');
          if (src !== null) result.destinations.push(src);
          if (token.children) collect(token.children);
          else result.text += token.content;
          break;
        }
        default:
          if (token.children) collect(token.children);
          else if (token.content) result.text += token.content;
          break;
      }
    }
  }

  collect(tokens);
  return result;
}

function diagnosticText(text, destinations, rawHtml) {
  return [text, ...destinations, ...rawHtml.map(value => parser.utils.unescapeAll(value))].join(' ');
}

function projectMarkdown(source) {
  const blocks = [];
  const destinations = [];
  let tableRow = null;

  function addBlock(block) {
    if (tableRow) {
      tableRow.reference += ' ' + block.reference;
      tableRow.diagnostic += ' ' + block.diagnostic;
    } else blocks.push(block);
  }

  for (const token of parser.parse(source, {})) {
    if (token.type === 'tr_open') {
      tableRow = { reference: '', diagnostic: '' };
    } else if (token.type === 'tr_close') {
      if (tableRow) blocks.push(tableRow);
      tableRow = null;
    } else if (token.type === 'inline') {
      const projection = inlineProjection(token.children || []);
      destinations.push(...projection.destinations);
      addBlock({
        // Only actual visible text/code and parsed destinations may supply
        // evidence of the current contract, never raw HTML attributes.
        reference: [projection.text, ...projection.destinations].join(' '),
        diagnostic: diagnosticText(projection.text, projection.destinations, projection.rawHtml),
      });
    } else if (token.type === 'fence' || token.type === 'code_block') {
      // Code examples are visible in a README, unlike in agent policy routes.
      blocks.push({ reference: token.content, diagnostic: token.content });
    } else if (token.type === 'html_block') {
      const remainder = commentRemainder(token.content);
      if (!remainder.trim()) continue;
      // Only a lexer-confirmed leading complete comment is removed. Raw HTML
      // beyond it cannot prove the current contract. Retain the content for
      // conservative stale-claim diagnostics, plus projected inline text to
      // catch words split by tags. This is not a general HTML renderer.
      const inline = inlineProjection(parser.parseInline(remainder, {})[0].children || []);
      blocks.push({
        reference: '',
        diagnostic: diagnosticText(inline.text, inline.destinations, [remainder, ...inline.rawHtml]),
      });
    }
  }

  return { blocks, destinations };
}

function localMarkdownLinks(root, relativePath, projection) {
  const file = path.join(root, relativePath);
  return projection.destinations
    // All absolute URI schemes and network-path references are non-local.
    // The audit never fetches them; only repository files are checked.
    .filter(target => target && !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target))
    // Query strings and fragments are URI metadata, not filesystem paths.
    .map(target => target.split(/[?#]/, 1)[0])
    .filter(Boolean)
    .map(target => {
      // The parser normalizes URLs, including percent-encoded filenames.
      try { return decodeURIComponent(target); } catch { return target; }
    })
    // GitHub repository-root links begin with a single slash. Resolve them
    // against the repository, not the runner's filesystem root.
    .map(target => path.relative(root, target.startsWith('/')
      ? path.resolve(root, '.' + target)
      : path.resolve(path.dirname(file), target)));
}

function localLinkProblem(root, target) {
  // Reject escapes after URI decoding and lexical normalization, before
  // probing any path. An absolute relative() result can occur across drives.
  if (target === '..' || target.startsWith('..' + path.sep) ||
      path.isAbsolute(target) || target.includes('\0')) return 'unsafe local path';

  // Walk only normalized descendants, using lstat rather than following
  // symlinks. The supplied repository root is the trusted boundary.
  let current = path.resolve(root);
  const components = target.split(path.sep).filter(Boolean);
  try {
    if (components.length === 0) return fs.statSync(current).isDirectory() ? null : 'missing local path';
    for (let i = 0; i < components.length; i++) {
      current = path.join(current, components[i]);
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) return 'unsafe local path';
      if (i < components.length - 1 && !stat.isDirectory()) return 'missing local path';
      if (i === components.length - 1 && !stat.isFile() && !stat.isDirectory()) return 'unsafe local path';
    }
    return null;
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return 'missing local path';
    return 'unreadable local path';
  }
}

function localMarkdownLinkFailures(root, relativePath, projection) {
  const failures = [];
  for (const target of localMarkdownLinks(root, relativePath, projection)) {
    const problem = localLinkProblem(root, target);
    if (problem) failures.push(`${relativePath} links to ${problem}: ${target || '.'}.`);
  }
  return failures;
}

module.exports = { projectMarkdown, localMarkdownLinks, localMarkdownLinkFailures };
