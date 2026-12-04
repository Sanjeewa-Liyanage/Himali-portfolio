import DeepSeaArchive from '@/components/dive/DeepSeaArchive';
import { SITE_DESCRIPTION, SITE_URL } from '@/lib/site';
import data from '../../data/portfolio.json';

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Sanjeewa Liyanage",
    "alternateName": ["Prabath Sanjeewa", "Prabath Liyanage", "Prabath Sanjeewa Liyanage"],
    "jobTitle": "Full-Stack Developer",
    "url": SITE_URL,
    "mainEntityOfPage": SITE_URL,
    "image": `${SITE_URL}/sanjeewa_pro.png`,
    "description": SITE_DESCRIPTION,
    "email": data.profile.email,
    "sameAs": [data.profile.github, data.profile.linkedin],
    "knowsAbout": data.skills.map((skill) => skill.name),
    "alumniOf": [
      {
        "@type": "CollegeOrUniversity",
        "name": "Uva Wellassa University of Sri Lanka"
      },
      {
        "@type": "CollegeOrUniversity",
        "name": "Esoft Metro College Jaela"
      }
    ],
    "worksFor": [
      {
        "@type": "Organization",
        "name": "UnicusX Private Limited"
      },
      {
        "@type": "Organization",
        "name": "Web Wizards"
      },
      {
        "@type": "Organization",
        "name": "CSI Dev Team"
      },
      {
        "@type": "Organization",
        "name": "MCS Computer Systems"
      }
    ],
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
