import Link from 'next/link';
import Footer from '@/components/globals/footer';
import Header_global from '@/components/globals/headerGlobal';
import Seo from '@/components/globals/seo';
import { getPost, postSlugs, allPosts, formatDate } from '@/lib/blog';
import { SITE_URL } from '@/lib/site';

export async function getStaticPaths() {
    return { paths: postSlugs().map((slug) => ({ params: { slug } })), fallback: false };
}

export async function getStaticProps({ params }) {
    const post = getPost(params.slug);
    const more = allPosts().filter((p) => p.slug !== post.slug).slice(0, 3);
    return { props: { post: { ...post, dateText: formatDate(post.date) }, more } };
}

export default function BlogPost({ post, more }) {
    const path = '/blog/' + post.slug;
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        dateModified: post.updated,
        mainEntityOfPage: SITE_URL + path,
        image: SITE_URL + '/images/og.png',
        author: { '@type': 'Organization', name: 'StringBox', url: SITE_URL },
        publisher: { '@type': 'Organization', name: 'StringBox', logo: { '@type': 'ImageObject', url: SITE_URL + '/icon-512.png' } },
    };
    return (
        <main className="font-karla">
            <Seo title={post.title + ' | StringBox'} description={post.description} path={path} type="article" jsonLd={jsonLd} />
            <Header_global />
            <div className="min-h-screen bg-gray-100 pt-28 pb-16 px-4">
                <article className="max-w-3xl mx-auto bg-white shadow-lg p-10 max-sm:p-6">
                    <p className="text-sm"><Link href="/blog" className="text-clay-red font-bold hover:underline">Stringing advice</Link></p>
                    <h1 className="mt-3 text-4xl max-sm:text-3xl font-hiraKakuW8 font-bold text-midnight-blue leading-tight">{post.title}</h1>
                    <p className="mt-3 text-sm text-gray-500">{post.dateText} · {post.minutes} min read</p>
                    <div
                        className="mt-8 leading-relaxed space-y-4 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-midnight-blue [&_h2]:mt-10 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-midnight-blue [&_h3]:mt-6 [&_ul]:list-disc [&_ul]:ml-6 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:ml-6 [&_ol]:space-y-2 [&_a]:underline [&_a]:text-midnight-blue [&_a]:font-bold [&_table]:w-full [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:p-2 [&_th]:text-left [&_th]:bg-off-white"
                        dangerouslySetInnerHTML={{ __html: post.html }}
                    />
                    <div className="mt-12 bg-off-white border-l-4 border-clay-red p-6">
                        <p className="font-bold text-midnight-blue text-lg">Need a restring?</p>
                        <p className="mt-2 text-gray-700">Hand strung, from £25 with the string included. Post it from anywhere in the UK or drop it off in Donaghadee, County Down.</p>
                        <Link href="/stringing" className="inline-block mt-4 bg-clay-red text-white font-bold px-6 py-3 rounded hover:opacity-90">Book a restring</Link>
                    </div>
                </article>
                {more.length > 0 && (
                    <div className="max-w-3xl mx-auto mt-10">
                        <h2 className="text-xl font-bold text-midnight-blue">More advice</h2>
                        <ul className="mt-4 space-y-3">
                            {more.map((p) => (
                                <li key={p.slug}><Link href={'/blog/' + p.slug} className="underline text-midnight-blue">{p.title}</Link></li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
            <Footer />
        </main>
    );
}
