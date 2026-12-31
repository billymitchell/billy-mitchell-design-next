import { SITE_NAME } from '../seo';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cloneElement } from 'react';
import { ImageResponse } from 'next/og';
import BrandMark from '../../components/BrandMark';

// Shared social share card (1200×630) in the site's look: the painted hero
// gradient, Mulish, the bone section divider and the brand-gradient line.
// Each route's opengraph-image.js passes its own words.

export const cardSize = { width: 1200, height: 630 };
export const cardType = 'image/png';

const dir = join(process.cwd(), 'src/app/og');
const green = '#17ab4b'; // hsl(141, 76%, 38%)
const blue = '#0580c2'; // hsl(201, 95%, 39%)
const sky = '#80b6dc'; // hsl(204, 59%, 68%)
const bone = '#f2efe8'; // hsl(42, 28%, 93%)
const ink = '#0f1412'; // hsl(156, 16%, 7%)

export const disciplines = ['Brand identity', 'Websites & e-commerce', 'Applications', 'Automation'];

// headline: array of strings; a word written as { brush: 'word', after: ',' } gets the
// hand-drawn underline from the home page hero (punctuation in `after` stays outside it).
export async function renderCard({ eyebrow, headline, tags = disciplines }) {
  const [painted, regular, bold, extraBold] = await Promise.all([
    readFile(join(dir, 'painted.jpg')),
    readFile(join(dir, 'Mulish-Regular.ttf')),
    readFile(join(dir, 'Mulish-Bold.ttf')),
    readFile(join(dir, 'Mulish-ExtraBold.ttf')),
  ]);
  const background = `data:image/jpeg;base64,${painted.toString('base64')}`;

  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', fontFamily: 'Mulish', color: '#fff', background: ink }}>
        <img src={background} width={1200} height={630} style={{ position: 'absolute', inset: 0 }} />
        {/* Darken the left side so the words read cleanly over the paint. */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', background: 'linear-gradient(90deg, rgba(10,16,14,0.78) 0%, rgba(10,16,14,0.5) 55%, rgba(10,16,14,0.12) 100%)' }} />
        {/* The 4px gradient bar from the top of the site's header. */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 8, display: 'flex', background: `linear-gradient(90deg, ${green}, ${blue})` }} />

        <div style={{ display: 'flex', flexDirection: 'column', padding: '60px 72px 0', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            {/* Satori needs a fixed size on SVGs; the mark is 1361×897. */}
            {cloneElement(BrandMark(), { width: 76, height: 50 })}
            <div style={{ display: 'flex', fontSize: 26, fontWeight: 800, letterSpacing: 3.5, textTransform: 'uppercase' }}>
              {SITE_NAME}
            </div>
          </div>

          <div style={{ display: 'flex', marginTop: 52, fontSize: 21, fontWeight: 700, letterSpacing: 3.5, textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' }}>
            {eyebrow}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 16, maxWidth: 900, fontSize: 64, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1 }}>
            {headline.flatMap((part) => (typeof part === 'string' ? part.split(' ') : [part])).map((word, i) =>
              typeof word === 'string' ? (
                <span key={i} style={{ marginRight: 16 }}>{word}</span>
              ) : (
                <span key={i} style={{ display: 'flex', marginRight: 16 }}>
                  <span style={{ display: 'flex', position: 'relative' }}>
                    {word.brush}
                    <svg width="100%" height="22" viewBox="0 0 200 18" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: -12 }}>
                      <path d="M4 12 C 38 6, 82 4, 126 6 S 186 11, 196 6" fill="none" stroke={sky} strokeWidth="6" strokeLinecap="round" />
                    </svg>
                  </span>
                  {word.after}
                </span>
              ),
            )}
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 34 }}>
            {tags.map((tag) => (
              <div key={tag} style={{ display: 'flex', padding: '10px 20px', borderRadius: 999, border: '1.5px solid rgba(255,255,255,0.42)', background: 'rgba(10,16,14,0.35)', fontSize: 21, fontWeight: 700 }}>
                {tag}
              </div>
            ))}
          </div>
        </div>

        {/* Bone section divider with the gradient line crossing it mid-card. */}
        <svg width="1200" height="120" viewBox="0 0 1200 120" style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="line" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={green} />
              <stop offset="1" stopColor={blue} />
            </linearGradient>
          </defs>
          <path d="M0,74 C300,44 720,104 1200,58 V120 H0 Z" fill={bone} />
          {/* The edge tilted around x = 600, as on the site, so it crosses at the centre. */}
          <path d="M0,54 C300,34 720,108 1200,78" fill="none" stroke="url(#line)" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <div style={{ position: 'absolute', left: 72, bottom: 18, display: 'flex', fontSize: 22, fontWeight: 800, letterSpacing: 1, color: ink }}>
          billymitchell.design
        </div>
      </div>
    ),
    {
      ...cardSize,
      fonts: [
        { name: 'Mulish', data: regular, weight: 400, style: 'normal' },
        { name: 'Mulish', data: bold, weight: 700, style: 'normal' },
        { name: 'Mulish', data: extraBold, weight: 800, style: 'normal' },
      ],
    },
  );
}
