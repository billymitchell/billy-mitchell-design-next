import { SITE_NAME } from '../seo';
import { cardSize, cardType, renderCard } from '../og/card';

export const alt = `Selected branding, websites and applications by ${SITE_NAME}`;
export const size = cardSize;
export const contentType = cardType;

export default function Image() {
  return renderCard({
    eyebrow: 'Portfolio · Selected work',
    headline: ['Explore the', { brush: 'brands', after: ',' }, 'websites, and apps we’ve built.'],
  });
}
