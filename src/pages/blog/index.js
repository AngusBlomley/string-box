import Link from 'next/link';
import Footer from '@/components/globals/footer';
import Header_global from '@/components/globals/headerGlobal';
import Seo from '@/components/globals/seo';
import { allPosts, formatDate } from '@/lib/blog';

export async function getStaticProps() {
    return { props: { posts: allPosts().map((p) => ({ ...p, dateText: formatDate(p.date) })) } };
}

export default function Blog({ posts }) {
    return (
        <main className="font-karla">
            <Seo
                title="Tennis Stringing Advice | StringBox Blog"
                description="Straightforward advice on tennis strings, tension and restringing from a hand stringer with 40 years of experience. When to restring, what to choose and why."
                path="/blog"
            />
            <Header_global />
            <div className="min-h-screen bg-gray-100 pt-28 pb-16 px-4">
                <div className="max-w-3xl mx-auto">
                    <h1 className="text-4xl max-sm:text-3xl font-hiraKakuW8 font-bold text-midnight-blue">Stringing advice</h1>
                    <p className="mt-3 text-gray-700 leading-relaxed">Plain answers to the questions players ask us most: when to restring, which string to pick and what tension to use.</p>
                    <ul className="mt-10 space-y-6">
                        {posts.map((post) => (
                            <li key={post.slug}>
                                <Link href={'/blog/' + post.slug} className="block bg-white shadow p-6 max-sm:p-5 border-l-4 border-transparent hover:border-clay-red transition-colors">
                                    <h2 className="text-xl font-bold text-midnight-blue">{post.title}</h2>
                                    <p className="mt-2 text-gray-700 leading-relaxed">{post.description}</p>
                                    <p className="mt-3 text-sm text-gray-500">{post.dateText} · {post.minutes} min read</p>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <Footer />
        </main>
    );
}
