// Writes public/sitemap.xml before each build (npm "prebuild"), from the fixed pages
// plus every post in content/blog. The worker cannot read files, so the sitemap is static.
import fs from 'fs';
import path from 'path';

const SITE = 'https://stringbox.co.uk';
const root = process.cwd();
const blogDir = path.join(root, 'content', 'blog');
const today = new Date().toISOString().slice(0, 10);

const pages = [
    { loc: '/', priority: '1.0', changefreq: 'monthly' },
    { loc: '/stringing', priority: '0.9', changefreq: 'monthly' },
    { loc: '/blog', priority: '0.7', changefreq: 'weekly' },
    { loc: '/track', priority: '0.4', changefreq: 'yearly' },
    { loc: '/terms', priority: '0.2', changefreq: 'yearly' },
    { loc: '/privacy', priority: '0.2', changefreq: 'yearly' },
];

if (fs.existsSync(blogDir)) {
    for (const f of fs.readdirSync(blogDir).filter((n) => n.endsWith('.md')).sort()) {
        const raw = fs.readFileSync(path.join(blogDir, f), 'utf8');
        const field = (k) => (raw.match(new RegExp('^' + k + ':\\s*(.+)$', 'm')) || [])[1];
        pages.push({ loc: '/blog/' + f.replace(/\.md$/, ''), lastmod: field('updated') || field('date'), priority: '0.6', changefreq: 'yearly' });
    }
}

const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + pages.map((p) => '  <url><loc>' + SITE + p.loc + '</loc><lastmod>' + (p.lastmod || today) + '</lastmod><changefreq>' + p.changefreq + '</changefreq><priority>' + p.priority + '</priority></url>').join('\n')
    + '\n</urlset>\n';
fs.writeFileSync(path.join(root, 'public', 'sitemap.xml'), xml);
console.log('sitemap.xml: ' + pages.length + ' URLs');
