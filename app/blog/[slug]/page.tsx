import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Calendar, Clock, ArrowLeft } from "lucide-react";
import { createMetadata } from "@/lib/seo/metadata";
import { getAllPosts, getPublicPostBySlug, getRelatedPosts, postIsoDate } from "@/lib/blog/posts";
import { PostCard } from "@/components/blog/PostCard";
import { Button, JsonLd } from "@/components/ui";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { siteConfig } from "@/lib/site";

interface Props {
  params: Promise<{ slug: string }>;
}

/**
 * Where a generated post's URL should go once it no longer exists: posts lost
 * while the Blob store was suspended, and duplicates deleted in /admin/blog.
 * Only used while the post is missing, so existing posts always win.
 */
const MISSING_POST_REDIRECTS: Record<string, string> = {
  "preparer-premier-voyage-en-inde-conseils-itineraires": "/guides/premier-voyage-inde",
  "reussir-son-premier-voyage-en-inde": "/guides/premier-voyage-inde",
  "comprendre-la-culture-indienne-guide-voyageur": "/guides/premier-voyage-inde",
  "voyage-rajasthan-et-benares-itineraire": "/circuits/tour-inde-du-nord-16-jours",
  "visa-inde-voyageurs-francais-mode-d-emploi": "/blog/visa-inde-voyageurs-francais",
  "circuit-prive-en-inde-avec-chauffeur-comment-ca-marche": "/voyages/circuit-prive-inde-avec-chauffeur",
  "organiser-circuit-prive-rajasthan": "/destinations/rajasthan",
  "comment-organiser-un-circuit-prive-au-rajasthan": "/destinations/rajasthan",
};

/** French punctuation must not wrap alone onto the next line. */
const nbsp = (text: string) => text.replace(/ ([:;?!»])/g, "\u00a0$1");

export const revalidate = 86400;

export async function generateStaticParams() {
  return (await getAllPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = await getPublicPostBySlug(slug);
  if (!post) return {};
  return createMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPublicPostBySlug(slug);
  if (!post) {
    if (MISSING_POST_REDIRECTS[slug]) permanentRedirect(MISSING_POST_REDIRECTS[slug]);
    notFound();
  }

  const published = postIsoDate(post);
  const related = await getRelatedPosts(post, 3);
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: `${siteConfig.url}${post.image}`,
    inLanguage: "fr-FR",
    ...(published ? { datePublished: published } : {}),
    author: { "@type": "Person", name: siteConfig.founder.name, jobTitle: siteConfig.founder.title, url: `${siteConfig.url}/a-propos` },
    publisher: { "@type": "TravelAgency", name: siteConfig.name, url: siteConfig.url },
    mainEntityOfPage: `${siteConfig.url}/blog/${post.slug}`,
  };

  return (
    <article className="border-b border-cream-dark bg-white px-4 py-12 md:py-16">
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema([["Blog", "/blog"], [post.title, `/blog/${post.slug}`]])} />
      <div className="mx-auto max-w-3xl">
        <Link
          href="/blog"
          className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft size={14} />
          Retour au blog
        </Link>

        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-brand-blue">
          {post.category}
        </p>
        <h1 className="font-display text-3xl font-bold leading-tight text-ink md:text-4xl">
          {post.title}
        </h1>

        <div className="mt-4 flex items-center gap-4 text-sm text-muted">
          <span className="flex items-center gap-1">
            <Calendar size={14} />
            {post.date}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={14} />
            {post.readTime} de lecture
          </span>
        </div>

        <div className="relative mt-8 aspect-video overflow-hidden rounded-xl">
          <Image
            src={post.image}
            alt={post.title}
            fill
            className="object-cover"
            sizes="768px"
            priority
            fetchPriority="high"
          />
        </div>

        <div className="mt-8 space-y-5 text-base leading-relaxed text-muted md:text-lg">
          {post.content.map((paragraph) =>
            paragraph.startsWith("## ") ? (
              <h2 key={paragraph} className="pt-5 font-display text-2xl font-bold leading-snug text-ink">
                {nbsp(paragraph.slice(3))}
              </h2>
            ) : (
              <p key={paragraph.slice(0, 40)}>{nbsp(paragraph)}</p>
            )
          )}
        </div>

        {post.tables?.map((table) => (
          <div key={table.caption} className="mt-10 overflow-x-auto rounded-xl border border-cream-dark">
            <table className={`w-full border-collapse text-left text-sm ${table.headers.length > 2 ? "min-w-[560px]" : ""}`}>
              <caption className="bg-brand-blue px-4 py-3 text-left font-display text-lg font-bold text-white">
                {table.caption}
              </caption>
              <thead className="bg-cream-dark/40 text-xs uppercase tracking-wide text-brand-blue">
                <tr>
                  {table.headers.map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row[0]} className="border-t border-cream-dark align-top">
                    {row.map((cell, i) =>
                      i === 0 ? (
                        <th key={i} scope="row" className="px-4 py-3 font-semibold text-ink">{nbsp(cell)}</th>
                      ) : (
                        <td key={i} className="px-4 py-3 text-muted">{nbsp(cell)}</td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        {post.links?.length ? (
          <nav aria-label="Pour aller plus loin" className="mt-10 border-t border-cream-dark pt-6">
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-brand-blue">Pour aller plus loin</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {post.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="font-medium text-ink underline decoration-brand-blue/40 underline-offset-4 hover:text-brand-blue">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div className="mt-10 rounded-xl border border-cream-dark bg-white p-6 text-center shadow-sm">
          <p className="font-display text-xl font-bold text-ink">
            Prêt à organiser votre voyage ?
          </p>
          <p className="mt-2 text-sm text-muted">
            Raja prépare votre circuit sur mesure — devis gratuit sous 24h.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button href="/contact" variant="primary">
              Demander un devis
            </Button>
            <Button
              href={`https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(
                `Bonjour Raja, j'ai lu votre article « ${post.title} » et j'aimerais recevoir un devis pour un voyage en Inde.`
              )}`}
              variant="outline"
            >
              Écrire sur WhatsApp
            </Button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="articles-lies" className="mx-auto mt-14 max-w-6xl border-t border-cream-dark pt-10">
          <h2 id="articles-lies" className="font-display text-2xl font-bold text-ink md:text-3xl">Articles liés</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {related.map((item) => (
              <PostCard key={item.slug} post={item} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
