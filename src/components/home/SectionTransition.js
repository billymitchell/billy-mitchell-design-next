'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';
import { MorphSVGPlugin } from 'gsap/dist/MorphSVGPlugin';

// Each pair uses the same bottom edge so adjoining section colors stay joined.
const shapes = [
  ['M0,94 L1000,48 V120 H0 Z', 'M0,83 L1000,0 V120 H0 Z'],
  ['M0,52 L1000,98 V120 H0 Z', 'M0,0 L1000,87 V120 H0 Z'],
  ['M0,91 C290,110 700,45 1000,73 V120 H0 Z', 'M0,53 C280,123 680,-44 1000,54 V120 H0 Z'],
  ['M0,88 L370,65 L610,85 L1000,73 V120 H0 Z', 'M0,89 L370,5 L610,62 L1000,24 V120 H0 Z'],
  ['M0,81 Q500,29 1000,81 V120 H0 Z', 'M0,74 Q500,-72 1000,74 V120 H0 Z'],
  ['M0,67 C210,66 290,96 500,96 S790,66 1000,67 V120 H0 Z', 'M0,2 C220,2 280,104 500,104 S780,2 1000,2 V120 H0 Z'],
  ['M0,78 C320,98 640,58 1000,86 V120 H0 Z', 'M0,30 C300,110 660,-10 1000,60 V120 H0 Z'],
];

// The accent line follows the divider's edge but is sheared to a different
// angle around the horizontal centre (x = 500), so it always crosses the edge
// mid-screen: above it on one side, dipping into the next section on the other.
// A shear is an affine change, so the curves stay exact and the crossing point
// stays put. As you scroll, the tilt eases flatter, pivoting on that crossing.
// Offsets are in screen pixels at each side of the screen, so phones (shorter
// dividers) get the same visible crossing as desktop.
const LINE_RISE_START = 16;
const LINE_RISE_END = 8;

// The shapes use a 120-unit-tall viewBox stretched to the divider's height.
const riseToTilt = (rise, height) => (2 * rise * 120) / (height || 220);

function toLine(shape, index, tiltAmount) {
  const edge = shape.split(' V120')[0];
  const tilt = index % 2 ? tiltAmount : -tiltAmount;
  return edge.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => {
    const px = parseFloat(x);
    const py = parseFloat(y) + tilt * (px / 1000 - 0.5);
    return `${px},${Math.round(py * 10) / 10}`;
  });
}

let loadShapes;

function getLoadShapes() {
  if (!loadShapes) {
    loadShapes = [...shapes];
    for (let i = loadShapes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [loadShapes[i], loadShapes[j]] = [loadShapes[j], loadShapes[i]];
    }
  }
  return loadShapes;
}

export default function SectionTransition({ index, from, to, heroRef, mediaRef }) {
  const dividerRef = useRef(null);
  const pathRef = useRef(null);
  const lineRef = useRef(null);
  const warpedLineRef = useRef(null);
  const isHero = Boolean(heroRef);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, MorphSVGPlugin);
    const path = pathRef.current;
    const line = lineRef.current;
    const [startShape, endShape] = getLoadShapes()[index];
    path.setAttribute('d', startShape);
    const height = dividerRef.current?.getBoundingClientRect().height;
    line.setAttribute('d', toLine(startShape, index, riseToTilt(LINE_RISE_START, height)));
    const warpedLine = warpedLineRef.current;
    warpedLine.setAttribute('d', line.getAttribute('d'));

    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      // Animate a hidden guide; sample it for the visible elastic line. This
      // keeps pointer deformation independent of the divider's scroll morph.
      let pointer = null;
      let amplitude = 0;
      let speed = 0;
      let scrollBend = 0;
      let lastScroll = window.scrollY;
      let cachedShape = '';
      let points = [];
      const move = (event) => {
        if (event.pointerType !== 'touch') pointer = { x: event.clientX, y: event.clientY };
      };
      const leave = () => { pointer = null; };
      const renderLine = () => {
        const delta = Math.min(2, gsap.ticker.deltaRatio());
        const scrollDelta = window.scrollY - lastScroll;
        lastScroll = window.scrollY;
        const bounds = dividerRef.current.getBoundingClientRect();
        if (bounds.bottom < -80 || bounds.top > window.innerHeight + 80) return;
        const shape = line.getAttribute('d');
        if (shape !== cachedShape) {
          cachedShape = shape;
          const length = line.getTotalLength();
          points = Array.from({ length: 101 }, (_, i) => line.getPointAtLength(length * i / 100));
        }
        if (!points.length || !bounds.height) return;
        const px = pointer ? (pointer.x - bounds.left) / bounds.width * 1000 : 500;
        const nearest = points.reduce((a, b) => Math.abs(b.x - px) < Math.abs(a.x - px) ? b : a);
        const distance = pointer ? pointer.y - (bounds.top + nearest.y / 120 * bounds.height) : 1000;
        const near = pointer && px >= 0 && px <= 1000 && Math.abs(distance) < 90;
        const target = near ? Math.max(-22, Math.min(22, distance * 0.6)) : 0;
        speed = (speed + (target - amplitude) * 0.12 * delta) * Math.pow(0.72, delta);
        amplitude += speed * delta;
        scrollBend = scrollBend * Math.pow(0.87, delta) + Math.max(-3, Math.min(3, scrollDelta * 0.07));
        const scaleY = 120 / bounds.height;
        const radius = Math.min(0.35, 150 / bounds.width) * 1000;
        warpedLine.setAttribute('d', points.map((point, i) => {
          const x = point.x / 1000;
          // Pin the ends and centre crossing while the neighbouring line flexes.
          const pin = Math.sin(Math.PI * x) * Math.min(1, Math.abs(x - 0.5) * 12);
          const local = Math.exp(-Math.pow((point.x - px) / radius, 2) * 2);
          const bend = (amplitude * local + scrollBend * Math.sin(x * Math.PI * 2)) * pin;
          return `${i ? 'L' : 'M'}${point.x.toFixed(2)},${(point.y + bend * scaleY).toFixed(2)}`;
        }).join(' '));
      };
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('pointerout', leave, { passive: true });
      window.addEventListener('blur', leave);
      gsap.ticker.add(renderLine);
      const hero = heroRef?.current;
      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: hero ?? dividerRef.current,
          start: hero ? 'top top' : 'top 95%',
          end: hero ? 'bottom 52%' : 'bottom 38%',
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      timeline.to(path, { morphSVG: { shape: endShape, shapeIndex: 0 } }, 0);
      timeline.to(line, { morphSVG: { shape: toLine(endShape, index, riseToTilt(LINE_RISE_END, height)) } }, 0);
      if (hero) {
        timeline.to(mediaRef.current, { y: () => Math.min(hero.clientHeight * 0.34, 300) }, 0);
        const heroMark = hero.querySelector('.home-hero-logo svg');
        const menuLink = document.querySelector('header.home .logo');
        const menuMark = menuLink?.querySelector('svg');
        if (heroMark && menuMark) {
          const measure = () => {
            const source = heroMark.getBoundingClientRect();
            const target = menuLink.getBoundingClientRect();
            return {
              x: source.left + source.width / 2 - target.left - target.width / 2,
              y: source.top + window.scrollY + source.height / 2 - target.top - target.height / 2,
              scale: source.width / target.width,
            };
          };
          gsap.set(heroMark, { opacity: 0 });
          const logoTimeline = gsap.timeline({
            scrollTrigger: {
              trigger: hero,
              start: 'top top',
              end: () => '+=' + gsap.utils.clamp(150, 260, hero.clientHeight * 0.3),
              scrub: true,
              invalidateOnRefresh: true,
            },
          });
          logoTimeline.fromTo(menuMark, {
            x: () => measure().x,
            y: () => measure().y,
            scale: () => measure().scale,
          }, { x: 0, y: 0, scale: 1, ease: 'none' });
          const intro = hero.querySelector('.home-hero-logo lottie-player');
          logoTimeline
            .fromTo(intro, { opacity: 1 }, { opacity: 0, duration: 0.12 }, 0)
            .fromTo(menuMark, { '--intro-mark-opacity': 0 }, {
              '--intro-mark-opacity': 1,
              duration: 0.12,
            }, 0);
        }
      }
      return () => {
        gsap.ticker.remove(renderLine);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerout', leave);
        window.removeEventListener('blur', leave);
        warpedLine.setAttribute('d', line.getAttribute('d'));
      };
    });

    return () => motion.revert();
  }, [heroRef, index, mediaRef]);

  return (
    <svg
      ref={dividerRef}
      className={isHero ? 'section-transition section-transition--hero' : 'section-transition'}
      data-from={from}
      data-to={to}
      viewBox="0 0 1000 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`divider-line-${index}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0">
          <stop offset="0" stopColor="hsl(141, 76%, 38%)" />
          <stop offset="1" stopColor="hsl(201, 95%, 39%)" />
        </linearGradient>
      </defs>
      <path ref={pathRef} d={shapes[index][0]} />
      <path
        ref={lineRef}
        visibility="hidden"
        d={toLine(shapes[index][0], index, riseToTilt(LINE_RISE_START))}
      />
      <path
        ref={warpedLineRef}
        className="section-transition__line"
        d={toLine(shapes[index][0], index, riseToTilt(LINE_RISE_START))}
        stroke={`url(#divider-line-${index})`}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
