import { publishedProjects } from '../components/utilities/projects';
import { getProjectSlug, SITE_URL } from './seo';

// Content revision dates, independent of builds and unrelated Airtable edits.
const rebrand = new Date('2026-12-31');
const resumeUpdated = new Date('2026-12-31');

export default function sitemap() {
  const projectUrls = publishedProjects.map(({ fields }) => {
    const modified = new Date(fields['Date Modified']);
    return {
      url: `${SITE_URL}/portfolio/${getProjectSlug(fields['Project Title'])}`,
      lastModified: modified > rebrand ? modified : rebrand,
    };
  });

  const portfolioUpdated = projectUrls.reduce(
    (latest, project) => project.lastModified > latest ? project.lastModified : latest,
    rebrand
  );

  return [
    { url: `${SITE_URL}/`, lastModified: rebrand },
    { url: `${SITE_URL}/portfolio`, lastModified: portfolioUpdated },
    { url: `${SITE_URL}/contact`, lastModified: rebrand },
    {
      url: `${SITE_URL}/files/Billy-Mitchell-Resume-Design-2026.pdf`,
      lastModified: resumeUpdated,
    },
    ...projectUrls,
  ];
}
