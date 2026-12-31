// app/portfolio/page.tsx (Server Component)

import Portfolio from '../portfolio/portfolio.js';
import {
  publishedProjects,
  getFeaturedImageDimensions,
} from '../../components/utilities/projects';
import { SITE_NAME, SITE_URL } from '../seo';

// Only send the client the fields the grid actually needs.
const portfolioProjects = publishedProjects.map((project) => {
  const { fields } = project;

  return {
    id: project.id,
    fields: {
      'Project Title': fields['Project Title'],
      Published: fields.Published,
      'Creative Discipline': fields['Creative Discipline'],
      'End Date': fields['End Date'],
      'Featured Image URL': fields['Featured Image URL'],
    },
    featuredImageDimensions: getFeaturedImageDimensions(fields),
  };
});

export async function generateMetadata() {
  const title = `Selected Work | ${SITE_NAME}`;
  const description =
    `Explore websites, brand identities, illustrations and motion graphics from ${SITE_NAME}, a Baltimore design and development agency.`;

  return {
    title,
    description,
    keywords: [
      SITE_NAME,
      'Billy Mitchell',
      'Portfolio',
      'Motion Design',
      'UI Design',
      'Web Development',
      'UX Design',
      'Branding',
      'Print Design',
      'Graphic Design',
      'Creative Solutions',
    ],
    authors: [
      { name: 'Billy Mitchell', url: 'https://billymitchell.design' },
    ],
    alternates: {
      canonical: `${SITE_URL}/portfolio`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/portfolio`,
      siteName: SITE_NAME,
      locale: 'en_US',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    icons: {
      icon: '/files/favicon.ico', // Path to your favicon
    },
  };
}

export default function PortfolioPage() {
  return <Portfolio projects={portfolioProjects} />;
}
