import Image from 'next/image';

export function BrandLogo() {
  return <span className="brand-logo" aria-hidden="true">
    <Image className="brand-logo-dark" src="/brand/knowback-dark.png" alt="" width={205} height={48} priority unoptimized />
    <Image className="brand-logo-light" src="/brand/knowback-light.png" alt="" width={398} height={75} priority unoptimized />
  </span>;
}

export function BrandSymbol() {
  return <span className="brand-symbol" aria-hidden="true">
    <Image className="brand-symbol-dark" src="/brand/symbol-dark.png" alt="" width={99} height={76} unoptimized />
    <Image className="brand-symbol-light" src="/brand/symbol-light.png" alt="" width={100} height={76} unoptimized />
  </span>;
}
