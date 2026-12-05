import { cardSize, cardType, renderCard } from './og/card';

export const alt = 'Billy Mitchell Design: design and development for brands, websites, and applications';
export const size = cardSize;
export const contentType = cardType;

export default function Image() {
  return renderCard({
    eyebrow: 'Baltimore, Maryland',
    headline: ['Design and development for', { brush: 'brands', after: ',' }, 'websites, and applications'],
  });
}
