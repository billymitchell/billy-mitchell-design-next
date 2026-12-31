import { SITE_NAME } from './seo';
import { cardSize, cardType, renderCard } from './og/card';

export const alt = `${SITE_NAME} in Baltimore, Maryland, brand identity, websites, applications and automation`;
export const size = cardSize;
export const contentType = cardType;

export default function Image() {
  return renderCard({
    eyebrow: 'Baltimore, Maryland',
    headline: ['Design and development for', { brush: 'brands', after: ',' }, 'websites, and apps'],
  });
}
