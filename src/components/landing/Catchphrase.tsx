import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const Catchphrase: React.FC = () => {
  const elRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const updateHeight = () => {
      const activeContent = el.querySelector<HTMLElement>('.s__content');
      if (activeContent && el) {
        el.style.setProperty('--content-height', `${activeContent.offsetHeight}px`);
      }
    };

    let rafId: number | null = null;
    const handleResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateHeight();
      });
    };

    updateHeight();
    window.addEventListener('resize', handleResize);

    const ctx = gsap.context(() => {
      const titles = el.querySelectorAll<HTMLElement>('.s__title');
      titles.forEach((title) => {
        const lines = Array.from(title.querySelectorAll('.line')).reverse() as HTMLElement[];
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: el,
            start: 'top -25%',
            end: 'bottom 50%',
            scrub: 0,
            invalidateOnRefresh: true,
          },
        });

        tl.fromTo(title, { y: '-50%' }, { y: '0%', duration: 1, ease: 'expo.out' }, 0);

        lines.forEach((line, f) => {
          tl.fromTo(
            line,
            { scale: 0.75, opacity: 0 },
            { scale: 1, opacity: 1, ease: 'power4.out', duration: 0.7 },
            f * 0.05
          );
          tl.fromTo(
            line,
            { y: '200%' },
            { y: '0%', ease: 'power4.out', duration: 0.9 },
            f * 0.025
          );
        });
      });
    }, el);

    ScrollTrigger.refresh();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      ctx.revert();
    };
  }, []);

  return (
    <section ref={elRef} className="s-catchphrase relative">
      <div className="s__content">
        <h2
          className="s__title t-h-3xl"
          style={{ maxWidth: 'none', lineHeight: 1.05 }}
        >
          <span className="line block md:whitespace-nowrap">Better access to learning.</span>
          <span className="line block md:whitespace-nowrap">Fewer barriers to it.</span>
        </h2>
      </div>
    </section>
  );
};
