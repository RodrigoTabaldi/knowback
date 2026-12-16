'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import { BrandSymbol } from '../brand-logo';

function youtubeEmbed(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();
    const id = host === 'youtu.be' ? url.pathname.slice(1) : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host) ? (url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]) : null;
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` : null;
  } catch { return null; }
}

export function PresentationVideo({ url }: { url?: string }) {
  const [playing, setPlaying] = useState(false);
  const embedUrl = youtubeEmbed(url);
  return <div className="platform-video-frame">{embedUrl && playing ? <iframe src={embedUrl} title="Vídeo de apresentação da KnowBack" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : embedUrl ? <button type="button" className="platform-video-play" onClick={() => setPlaying(true)} aria-label="Reproduzir vídeo de apresentação"><BrandSymbol /><span className="platform-play-icon"><Play size={22} fill="currentColor" /></span><strong>Assistir apresentação</strong></button> : <div className="platform-video-placeholder"><BrandSymbol /><strong>Vídeo de apresentação</strong><p>Em breve, você poderá assistir aqui.</p></div>}</div>;
}
