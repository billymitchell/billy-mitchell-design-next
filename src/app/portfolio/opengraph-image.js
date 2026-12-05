import { cardSize, cardType, renderCard } from '../og/card';

export const alt = 'Selected work by Billy Mitchell Design: brand identity, websites, and applications';
export const size = cardSize;
export const contentType = cardType;

export default function Image() {
  return renderCard({
    eyebrow: 'Portfolio · Selected work',
    headline: ['Brands, websites, and applications we’ve', { brush: 'designed', after: ',' }, 'built, and launched'],
  });
}
