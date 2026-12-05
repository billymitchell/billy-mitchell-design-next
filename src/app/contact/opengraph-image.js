import { cardSize, cardType, renderCard } from '../og/card';

export const alt = 'Start a project with Billy Mitchell Design';
export const size = cardSize;
export const contentType = cardType;

export default function Image() {
  return renderCard({
    eyebrow: 'Start a project',
    headline: ['Tell us what you’re', { brush: 'building', after: '.' }, 'We’ll help you design it, build it, and run it.'],
  });
}
