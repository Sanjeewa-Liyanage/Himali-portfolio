import DeepSeaArchive from '@/components/dive/DeepSeaArchive';
import { SITE_DESCRIPTION, SITE_URL } from '@/lib/site';
import data from '../../data/portfolio.json';

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": data.profile.name,
    "jobTitle": data.profile.title,
    "url": SITE_URL,
    "mainEntityOfPage": SITE_URL,
    "image": `${SITE_URL}/himali.jpeg`,
    "description": SITE_DESCRIPTION,
    "email": data.profile.email,
    "sameAs": [data.profile.github, data.profile.linkedin],
    "knowsAbout": data.skills.map((skill) => skill.name),
    "alumniOf": data.profile.education.map((entry) => ({
      "@type": "EducationalOrganization",
      "name": entry.institution.trim(),
    })),
    "memberOf": data.experience.map((entry) => ({
      "@type": "Organization",
      "name": entry.organization.trim(),
    })),
    "makesOffer": [
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "SoftwareApplication",
          "name": "The Maths Class",
          "applicationCategory": "EducationalApplication"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "SoftwareApplication",
          "name": "Stock Analyzing Python Model",
          "applicationCategory": "FinanceApplication"
        }
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "SoftwareApplication",
          "name": "Fixpoint",
          "applicationCategory": "BusinessApplication"
        }
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <DeepSeaArchive />
    </>
  );
}
