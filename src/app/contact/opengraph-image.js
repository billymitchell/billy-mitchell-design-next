import { SITE_NAME } from '../seo';
import { cardSize, cardType, renderCard } from '../og/card';

export const alt = `Start a project with ${SITE_NAME}`;
export const size = cardSize;
export const contentType = cardType;

export default function Image() {
  return renderCard({
    eyebrow: 'Start a project',
    headline: ['Tell us what you’re', { brush: 'building', after: '.' }, 'Let’s plan the next step.'],
  });
}
