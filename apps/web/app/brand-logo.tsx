import Image from 'next/image';

export function BrandLogo() {
  return <span className="brand-logo" aria-hidden="true">
    <Image className="brand-logo-dark" src="/brand/knowback-dark.png?v=5" alt="" width={1025} height={240} priority unoptimized />
    <Image className="brand-logo-light" src="/brand/knowback-light.png?v=5" alt="" width={1025} height={240} priority unoptimized />
  </span>;
}

export function BrandSymbol() {
  return <span className="brand-symbol" aria-hidden="true">
    <Image className="brand-symbol-dark" src="/brand/symbol-dark.png?v=5" alt="" width={434} height={434} unoptimized />
    <Image className="brand-symbol-light" src="/brand/symbol-light.png?v=5" alt="" width={434} height={434} unoptimized />
  </span>;
}
