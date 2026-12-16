'use client';

import dynamic from 'next/dynamic';
import '../../src/sections/announcement-and-navigation/style.css';
import '../../src/sections/ai-notetaking-hero/style.css';
import '../../src/sections/meeting-capture-and/style.css';
import '../../src/sections/move-work-forward-faster/style.css';
import '../../src/sections/fathom-for-teams-and/style.css';
import '../../src/sections/clarity-momentum-and-ease/style.css';
import '../../src/sections/fathom-teams-work-smarter/style.css';
import '../../src/sections/make-your-team-unstoppable/style.css';
import '../../src/sections/works-where-you-meet/style.css';
import '../../src/sections/every-team-in-flow/style.css';
import '../../src/sections/start-today-for-free/style.css';
import '../../src/sections/footer/style.css';
import './reference.css';

const AnnouncementAndNavigation = dynamic(() => import('../../src/sections/announcement-and-navigation/App.jsx'), { ssr: false });
const AiNotetakingHero = dynamic(() => import('../../src/sections/ai-notetaking-hero/App.jsx'), { ssr: false });
const MeetingCaptureAnd = dynamic(() => import('../../src/sections/meeting-capture-and/App.jsx'), { ssr: false });
const MoveWorkForwardFaster = dynamic(() => import('../../src/sections/move-work-forward-faster/App.jsx'), { ssr: false });
const FathomForTeamsAnd = dynamic(() => import('../../src/sections/fathom-for-teams-and/App.jsx'), { ssr: false });
const ClarityMomentumAndEase = dynamic(() => import('../../src/sections/clarity-momentum-and-ease/App.jsx'), { ssr: false });
const FathomTeamsWorkSmarter = dynamic(() => import('../../src/sections/fathom-teams-work-smarter/App.jsx'), { ssr: false });
const MakeYourTeamUnstoppable = dynamic(() => import('../../src/sections/make-your-team-unstoppable/App.jsx'), { ssr: false });
const WorksWhereYouMeet = dynamic(() => import('../../src/sections/works-where-you-meet/App.jsx'), { ssr: false });
const EveryTeamInFlow = dynamic(() => import('../../src/sections/every-team-in-flow/App.jsx'), { ssr: false });
const StartTodayForFree = dynamic(() => import('../../src/sections/start-today-for-free/App.jsx'), { ssr: false });
const Footer = dynamic(() => import('../../src/sections/footer/App.jsx'), { ssr: false });

export function FathomReference() {
  return <>
    <div className="announcement-and-navigation-root reference-section"><AnnouncementAndNavigation /></div>
    <div className="ai-notetaking-hero-root reference-section"><AiNotetakingHero /></div>
    <div className="meeting-capture-and-root reference-section"><MeetingCaptureAnd /></div>
    <div className="move-work-forward-faster-root reference-section"><MoveWorkForwardFaster /></div>
    <div className="fathom-for-teams-and-root reference-section"><FathomForTeamsAnd /></div>
    <div className="clarity-momentum-and-ease-root reference-section"><ClarityMomentumAndEase /></div>
    <div className="fathom-teams-work-smarter-root reference-section"><FathomTeamsWorkSmarter /></div>
    <div className="make-your-team-unstoppable-root reference-section"><MakeYourTeamUnstoppable /></div>
    <div className="works-where-you-meet-root reference-section"><WorksWhereYouMeet /></div>
    <div className="every-team-in-flow-root reference-section"><EveryTeamInFlow /></div>
    <div className="start-today-for-free-root reference-section"><StartTodayForFree /></div>
    <div className="footer-root reference-section"><Footer /></div>
  </>;
}
