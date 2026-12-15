import { ArrowDown, ArrowRight } from 'lucide-react';
import { copy } from './text';
import { SiteNavigation } from './site-navigation';
import { BrandLogo } from './brand-logo';
import { HeroConstellation } from './hero-constellation';
import { InteractivePrinciples, InteractiveTrust, ScrollEffects } from './interactive-sections';

function Brand() {
  return (
    <a className="brand" href="#inicio" aria-label="Início da KnowBack">
      <BrandLogo />
    </a>
  );
}

export default function Home() {
  return (
    <>
      <ScrollEffects />
      <a className="skip-link" href="#conteudo">
        {copy.skip}
      </a>
      <header className="header" id="inicio">
        <div className="header-inner">
          <Brand />
          <SiteNavigation identityEnabled={process.env.NEXT_PUBLIC_IDENTITY_ENABLED === 'true'} />
        </div>
      </header>
      <main id="conteudo">
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                {copy.eyebrow}
              </div>
              <h1>
                {copy.hero.first}
                <br />
                <span>{copy.hero.second}</span>
              </h1>
              <p className="hero-description">{copy.hero.description}</p>
              <div className="hero-actions">
                <a className="button button-primary" href="#abordagem">
                  <span>{copy.hero.action}</span>
                  <ArrowRight className="button-arrow" size={17} aria-hidden="true" />
                </a>
                <a className="text-link" href="#problema">
                  <span>{copy.hero.secondary}</span>
                  <ArrowDown className="link-arrow" size={15} aria-hidden="true" />
                </a>
              </div>
              <p className="availability">
                <span aria-hidden="true" />
                {copy.availability}
              </p>
            </div>
            <HeroConstellation />
          </div>
          <div className="hero-bottom">
            <span>{copy.hero.bottomLeft}</span>
            <span>
              {copy.hero.bottomRight} <span className="tiny-star" aria-hidden="true">✳</span>
            </span>
          </div>
        </section>

        <section className="problem section-wrap" id="problema" data-reveal="">
          <div className="section-kicker">
            <span>01 / {copy.problem.label}</span>
            <span className="kicker-line" />
          </div>
          <div className="problem-grid">
            <h2>
              {copy.problem.heading}
              <span>{copy.problem.accent}</span>
            </h2>
            <div>
              <p>{copy.problem.text}</p>
              <p>{copy.problem.second}</p>
            </div>
          </div>
        </section>

        <section className="approach" id="abordagem">
          <div className="section-wrap">
            <div className="section-kicker" data-reveal="">
              <span>02 / {copy.approach.label}</span>
              <span className="kicker-line" />
            </div>
            <div className="section-heading" data-reveal="">
              <div>
                <h2>
                  {copy.approach.heading}
                  <br />
                  <span>{copy.approach.accent}</span>
                </h2>
              </div>
              <p>{copy.approach.text}</p>
            </div>
            <InteractivePrinciples />
            <p className="roadmap-note">{copy.approach.note}</p>
          </div>
        </section>

        <section className="trust section-wrap" id="principios">
          <div className="section-kicker" data-reveal="">
            <span>03 / {copy.trust.label}</span>
            <span className="kicker-line" />
          </div>
          <InteractiveTrust />
        </section>

        <section className="closing" data-reveal="">
          <div className="section-wrap closing-inner">
            <div>
              <span className="closing-label">{copy.closing.label}</span>
              <h2>
                {copy.closing.heading}
                <br />
                <span>{copy.closing.accent}</span>
              </h2>
            </div>
            <a className="button button-light" href="#inicio">
              <span>{copy.closing.action}</span>
              <ArrowRight className="button-arrow" size={17} aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>
      <footer className="footer">
        <div className="section-wrap footer-inner">
          <div>
            <Brand />
            <p>{copy.footer.description}</p>
          </div>
          <div className="footer-right">
            <span>{copy.footer.note}</span>
            <span>© {new Date().getFullYear()} KNOWBACK</span>
          </div>
        </div>
      </footer>
    </>
  );
}
