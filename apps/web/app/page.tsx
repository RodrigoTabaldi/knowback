import { ArrowRight } from 'lucide-react';
import { copy } from './text';
import { SiteNavigation } from './site-navigation';
import { BrandLogo } from './brand-logo';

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
          <video className="hero-background-video" autoPlay loop muted playsInline aria-hidden="true" preload="metadata">
            <source src="/brand/animacao-logo-hq.webm" type="video/webm" />
          </video>
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="hero-actions">
                <a className="button button-primary" href="/entrar">
                  <span>Entrar</span>
                  <ArrowRight className="button-arrow" size={17} aria-hidden="true" />
                </a>
                <a className="button hero-secondary" href="#problema">
                  <span>Saber mais sobre</span>
                </a>
              </div>
            </div>
          </div>
        </section>

      </main>
    </>
  );
}
