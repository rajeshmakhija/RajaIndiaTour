import { createMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/site";
import { SectionHeading } from "@/components/ui";
import { Award, Users, MapPin } from "lucide-react";

export const metadata = createMetadata({
  title: "À propos de Raja",
  description:
    "Découvrez Rajesh (Raja), guide francophone agréé en Inde depuis 25 ans. Voyages sur mesure pour voyageurs français.",
  path: "/a-propos",
});

export default function AboutPage() {
  return (
    <div className="py-16 px-4">
      <div className="mx-auto max-w-3xl">
        <SectionHeading as="h1"
          eyebrow="À propos"
          title={`${siteConfig.founder.name} — ${siteConfig.founder.title}`}
        />

        <div className="prose prose-lg max-w-none text-muted leading-relaxed space-y-6">
          <p>
            Je m&apos;appelle Rajesh, mais mes voyageurs m&apos;appellent Raja. Guide francophone agréé par le
            ministère du Tourisme indien, j&apos;accompagne depuis {siteConfig.founder.experience} des voyageurs français
            en Inde, au Népal et au Bhoutan.
          </p>
          <p>
            Avec mon agence Raja India Tour, je prépare des voyages privés et sur mesure pour ceux qui veulent
            comprendre l&apos;Inde plutôt que la survoler. Vous traitez directement avec moi, sans tour-opérateur
            intermédiaire : le voyage reste personnel et le prix reste juste.
          </p>
          <p>
            Venez découvrir l&apos;Inde qui vous fascinera : en liberté et à votre rythme, en compagnie d&apos;un guide
            chevronné qui a à cœur de vous faire aimer son pays.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {[
            { icon: Award, label: "25 ans d'expérience", sub: "Guide agréé" },
            { icon: Users, label: "500+ voyageurs", sub: "Clients français" },
            { icon: MapPin, label: "Basé en Inde", sub: "Expertise locale" },
          ].map(({ icon: Icon, label, sub }) => (
            <div key={label} className="rounded-xl bg-white p-6 text-center shadow-sm">
              <Icon className="mx-auto text-brand-red" size={28} />
              <p className="mt-3 font-semibold text-ink">{label}</p>
              <p className="text-sm text-muted">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
