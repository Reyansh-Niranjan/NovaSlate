import React from 'react';
import { ArrowUpRight } from 'lucide-react';

const ATLAS_FEATURES = [
  {
    description: 'Class 1–12 NCERT textbooks, exemplar problems, and syllabus guides offline.',
    pillA: 'Syllabus',
    pillB: 'Class 1–12',
    href: 'https://github.com/Reyansh-Niranjan/Atlas',
  },
  {
    description: 'Zero social media alerts, ads, or browser tabs while you study.',
    pillA: 'Focus',
    pillB: 'No Ads',
    href: 'https://github.com/Reyansh-Niranjan/Atlas',
  },
  {
    description: 'E-Ink display built for long reading sessions without eye strain.',
    pillA: 'E-Ink',
    pillB: 'Eye-Safe',
    href: 'https://github.com/Reyansh-Niranjan/Atlas',
  },
  {
    description: 'Days of battery life on a single charge with simple SD-card updates.',
    pillA: 'ESP32',
    pillB: 'Open-Source',
    href: 'https://github.com/Reyansh-Niranjan/Atlas',
  },
] as const;

interface WorkProps {
  onOpenShowreel?: () => void;
  onOpenContact?: () => void;
}

export const Work: React.FC<WorkProps> = () => {
  return (
    <section className="s-work" id="curriculum">
      <div className="u-container">
        <div className="s__execution">
          <div className="b-execution flex flex-col justify-between p-8 lg:p-12">
            <div>
              <h2 className="t-h-xl font-heading text-[var(--color-heading)] tracking-tight leading-[1.02] max-w-[8em]">
                No signal required.
              </h2>
              <p className="t-t-md text-[var(--color-gray-dark)] leading-relaxed max-w-md mt-6 font-sans text-pretty">
                Internet in India can be slow or drop right before exam season. Atlas is a dedicated
                offline reader that keeps your entire NCERT library on an SD card, so your revision
                never&nbsp;stops.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-8">
              <a
                href="https://github.com/Reyansh-Niranjan/Atlas"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-main btn-main--primary btn-main--black btn-main--md inline-flex items-center"
              >
                <span className="btn-main__outer">
                  <span className="btn-main__inner">
                    <span className="btn-main__text u-height-fix">Explore on GitHub</span>
                  </span>
                  <span className="btn-main__hover" aria-hidden="true">
                    <span className="btn-main__text u-height-fix" data-text="Explore on GitHub" />
                  </span>
                </span>
              </a>
              <span className="font-mono text-xs font-semibold tracking-wider text-[#0F6B91] px-3 py-1.5 rounded-full bg-[#0F6B91]/10 border border-[#0F6B91]/20">
                Atlas Hardware Edition
              </span>
            </div>
          </div>
        </div>

        <div className="s__quote">
          <div
            className="b-quote"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '6px 6px',
            }}
          >
            <blockquote className="b__content t-h-xl">
              <p className="b__text" style={{ opacity: 1 }}>
                Your entire school bag in one dedicated offline reader.
              </p>
              <footer className="b__author t-t-sm">
                Atlas Open-Source Reader, Class 1–12
              </footer>
            </blockquote>
          </div>
        </div>

        <div className="s__showreel">
          <div className="b-showreel flex flex-col justify-between p-5 rounded-3xl bg-[var(--color-black)] text-[var(--color-white-dark)] h-full min-h-[8.5rem]">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--color-gray)]">
              ESP32 · E-Ink
            </span>
            <a
              href="https://github.com/Reyansh-Niranjan/Atlas"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-main btn-main--secondary btn-main--white btn-main--sm b__link inline-flex items-center justify-center w-full"
            >
              <span className="btn-main__outer">
                <span className="btn-main__inner">
                  <span className="btn-main__text u-height-fix">Source</span>
                </span>
                <span className="btn-main__hover" aria-hidden="true">
                  <span className="btn-main__text u-height-fix" data-text="Source" />
                </span>
              </span>
            </a>
          </div>
        </div>

        <div className="s__delivery">
          <div className="b-delivery">
            <div className="b__header">
              <div className="b__header__top">
                <h2 className="b__title t-h-xs">Atlas highlights</h2>
                <p className="b__text t-t-2xs">100% offline hardware architecture.</p>
              </div>
              <a
                href="https://github.com/Reyansh-Niranjan/Atlas"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-main btn-main--primary btn-main--black btn-main--sm b__cta inline-flex items-center"
              >
                <span className="btn-main__outer">
                  <span className="btn-main__inner">
                    <span className="btn-main__text u-height-fix">View repo</span>
                  </span>
                  <span className="btn-main__hover" aria-hidden="true">
                    <span className="btn-main__text u-height-fix" data-text="View repo" />
                  </span>
                </span>
              </a>
            </div>

            <ul className="b__projects">
              {ATLAS_FEATURES.map((feature) => (
                <li key={feature.pillA} className="sb-project">
                  <p className="sb__description t-t-sm">{feature.description}</p>
                  <div className="sb__footer">
                    <div className="sb__meta">
                      <span className="sb__pill">
                        <span className="u-height-fix">{feature.pillA}</span>
                      </span>
                      <span className="sb__pill">
                        <span className="u-height-fix">{feature.pillB}</span>
                      </span>
                    </div>
                    <a
                      href={feature.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sb__link text-[var(--color-gray-dark)] hover:text-[var(--color-black)] transition-colors"
                      aria-label={`${feature.pillA} on GitHub`}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
