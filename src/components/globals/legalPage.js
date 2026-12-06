import Seo from '@/components/globals/seo';
import Footer from '@/components/globals/footer';
import Header_global from '@/components/globals/headerGlobal';

export default function LegalPage({ title, updated, path, description, children }) {
    return (
        <main className="font-karla">
            <Seo title={title + ' | StringBox'} description={description || title + ' for StringBox racquet restringing.'} path={path} />
            <Header_global />
            <div className="min-h-screen bg-gray-100 pt-28 pb-16 px-4">
                <article className="max-w-3xl mx-auto bg-white shadow-lg p-10 max-sm:p-6 leading-relaxed">
                    {(process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_DEMO === '1') && (
                        <p className="bg-off-white border-l-4 border-clay-red px-4 py-3 text-sm mb-8">Preview copy. This note does not appear on the live site.</p>
                    )}
                    <h1 className="text-3xl font-hiraKakuW8 font-bold text-midnight-blue">{title}</h1>
                    <p className="text-sm text-gray-600 mt-2 mb-8">Last updated {updated}</p>
                    <div className="space-y-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-midnight-blue [&_h2]:mt-10 [&_ul]:list-disc [&_ul]:ml-6 [&_ul]:space-y-2 [&_a]:underline">{children}</div>
                </article>
            </div>
            <Footer />
        </main>
    );
}
