import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Registers curated GSAP + ScrollTrigger entrance and parallax choreography
 * across HomePage architectural wings and spatial panels while honoring reducedMotion.
 */
export function useHomeScrollChoreography(
  rootRef: RefObject<HTMLElement | null>,
  reducedMotion: boolean
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reducedMotion) return;

    const ctx = gsap.context(() => {
      const heroSection = root.querySelector<HTMLElement>('.gsap-hero-section');
      const heroBackdrop = root.querySelector<HTMLElement>('.gsap-hero-backdrop');
      if (heroSection && heroBackdrop) {
        gsap.to(heroBackdrop, {
          yPercent: 7,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
      }

      const wingGrid = root.querySelector<HTMLElement>('.gsap-wings-grid');
      const wingCards = gsap.utils.toArray<HTMLElement>('.gsap-wing-card', root);
      if (wingGrid && wingCards.length > 0) {
        gsap.from(wingCards, {
          y: 22,
          opacity: 0.25,
          duration: 0.65,
          stagger: 0.09,
          ease: 'power2.out',
          immediateRender: false,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: wingGrid,
            start: 'top 88%',
            once: true,
          },
        });
      }

      const spatialPanels = gsap.utils.toArray<HTMLElement>('.gsap-spatial-panel', root);
      spatialPanels.forEach((panel, index) => {
        gsap.from(panel, {
          y: 24,
          opacity: 0.25,
          duration: 0.7,
          delay: index * 0.08,
          ease: 'power2.out',
          immediateRender: false,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: panel,
            start: 'top 90%',
            once: true,
          },
        });
      });

      const revealSections = gsap.utils.toArray<HTMLElement>('.gsap-section-reveal', root);
      revealSections.forEach((section) => {
        gsap.from(section, {
          y: 18,
          opacity: 0.3,
          duration: 0.6,
          ease: 'power2.out',
          immediateRender: false,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 90%',
            once: true,
          },
        });
      });
    }, root);

    return () => ctx.revert();
  }, [rootRef, reducedMotion]);
}
