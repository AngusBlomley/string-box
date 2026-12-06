// Blog posts are Markdown files in content/blog, read at build time only (getStaticProps),
// so nothing here runs in the worker. Each file starts with a small frontmatter block:
// ---
// title: ...
// description: ...
// date: YYYY-MM-DD
// ---
import fs from 'fs';
import path from 'path';
import { marked } from 'marked';

const DIR = path.join(process.cwd(), 'content', 'blog');

function parse(slug) {
    const raw = fs.readFileSync(path.join(DIR, slug + '.md'), 'utf8');
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!match) throw new Error('Missing frontmatter in ' + slug + '.md');
    const meta = {};
    for (const line of match[1].split(/\r?\n/)) {
        const i = line.indexOf(':');
        if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
    for (const key of ['title', 'description', 'date']) {
        if (!meta[key]) throw new Error('Missing ' + key + ' in ' + slug + '.md');
    }
    return { slug, title: meta.title, description: meta.description, date: meta.date, updated: meta.updated || meta.date, body: match[2] };
}

export function postSlugs() {
    if (!fs.existsSync(DIR)) return [];
    return fs.readdirSync(DIR).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''));
}

// Newest first; ties broken by title so the order is stable.
export function allPosts() {
    return postSlugs().map(parse)
        .map(({ body, ...rest }) => ({ ...rest, minutes: Math.max(1, Math.round(body.split(/\s+/).length / 200)) }))
        .sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : b.date.localeCompare(a.date)));
}

export function getPost(slug) {
    const post = parse(slug);
    const { body, ...rest } = post;
    return { ...rest, minutes: Math.max(1, Math.round(body.split(/\s+/).length / 200)), html: marked.parse(body) };
}

// "5 December 2026"
export function formatDate(iso) {
    return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });
}
