import { blogPosts } from "@/lib/data/blog";
import { destinationPages } from "@/lib/data/destinations";
import { TOPIC_IDEAS, slugify } from "@/lib/blog/prompt";
import { chooseKeywordWithGemini, proposeKeywordWithGemini } from "@/lib/blog/providers/gemini";
import type { GeneratedPost } from "@/lib/blog/types";
import { landings } from "@/lib/data/landings";

/**
 * Topics deliberately deleted (duplicates of stronger pages). Deleting a post
 * frees its topic, so they must stay blocked here or the cron regenerates them.
 */
const RETIRED_TOPICS = [
  "Comment organiser un circuit privé au Rajasthan ?",
  "Circuit privé en Inde avec chauffeur : comment ça marche ?",
  "Préparer son premier voyage en Inde : conseils et itinéraires",
  "Réussir son premier voyage en Inde : conseils de guide",
  "Visa Inde pour les voyageurs français : le mode d'emploi complet",
  // Family travel is owned by /voyages/inde-en-famille and the static family post.
  "Voyager en Inde avec des enfants : ce qu'il faut savoir",
  "Voyager en famille au Rajasthan : itinéraire et conseils",
  "Le Kerala en famille : rythme, étapes et conseils",
];

const queries = [
  ...TOPIC_IDEAS,
  ...destinationPages.flatMap((destination) => {
    const place = ({
      nord: "en Inde du Nord",
      sud: "en Inde du Sud",
      goa: "à Goa",
      varanasi: "à Varanasi",
      "triangle-dor": "dans le Triangle d'Or",
    } as Record<string, string>)[destination.slug] || `au ${destination.name}`;
    return [
      `Voyage ${place} : quand partir ?`,
      `Que voir ${place} lors d'un premier voyage ?`,
      `Combien de jours prévoir ${place} ?`,
    ];
  }),
];

function tokens(value: string): Set<string> {
  return new Set(slugify(value).split("-").filter((word) => word.length > 2));
}

function tooSimilar(candidate: string, existing: string): boolean {
  if (slugify(candidate) === slugify(existing)) return true;
  const a = tokens(candidate);
  const b = tokens(existing);
  if (!a.size || !b.size) return false;
  const common = [...a].filter((word) => b.has(word)).length;
  return common / Math.min(a.size, b.size) >= 0.8;
}

/** Select an unused, relevant long-tail query; Gemini ranks available options. */
export async function chooseBlogKeyword(posts: GeneratedPost[]): Promise<string> {
  const existing = [
    ...blogPosts.map((post) => post.title),
    ...posts.flatMap((post) => [post.topic, post.title]),
    ...RETIRED_TOPICS,
    // Trip-type pages already own these searches.
    ...landings.map((landing) => landing.title),
  ];
  const available = [...new Set(queries)].filter(
    (candidate) => !existing.some((used) => tooSimilar(candidate, used)),
  );
  if (!available.length) {
    const rejected = [...existing];
    for (let attempt = 0; attempt < 3; attempt++) {
      const proposed = await proposeKeywordWithGemini(rejected, destinationPages.map((place) => place.name));
      if (!existing.some((used) => tooSimilar(proposed, used))) return proposed;
      rejected.push(proposed);
    }
    throw new Error("Gemini n'a pas trouvé de nouveau mot-clé distinct.");
  }

  // Keep the model prompt bounded as the archive grows. Rotate across topics by
  // moving past already used candidates, and retain a deterministic fallback.
  const shortlist = available.slice(0, 30);
  try {
    return await chooseKeywordWithGemini(shortlist, existing.slice(-60));
  } catch (error) {
    console.warn("Keyword selection failed; using the first unused topic.", error);
    return shortlist[0];
  }
}
