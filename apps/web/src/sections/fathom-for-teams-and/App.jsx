'use client';
import React, {useEffect, useRef, useState} from 'react';

const sharedIcons=['https://assets.21st.dev/42nd/studio/0421bf6747c74946bc2873dfba40f9fac984dd868473d29e7af5467886c3092e/assets/bolt.svg','https://assets.21st.dev/42nd/studio/0421bf6747c74946bc2873dfba40f9fac984dd868473d29e7af5467886c3092e/assets/rocket.svg'];
const plans=[{
 name:'teams', title:'Shared visibility. Smarter execution.',
 paragraphs:['Fathom gives teams a shared source of truth across every customer conversation, internal sync, and strategy call – so decisions are visible, follow-through is consistent, and nothing gets lost between meetings.','Search conversations, spot patterns, and keep work moving without the manual work.'],
 icons:[...sharedIcons,'https://assets.21st.dev/42nd/studio/0421bf6747c74946bc2873dfba40f9fac984dd868473d29e7af5467886c3092e/assets/search.svg','https://assets.21st.dev/42nd/studio/0421bf6747c74946bc2873dfba40f9fac984dd868473d29e7af5467886c3092e/assets/sparkle.svg'],
 features:['Automatic notes, summaries, and updates reduce follow-ups and admin across the team.','Turn conversations into clear next steps that move deals and projects forward.','Keep decisions, commitments, and customer signals visible across meetings and teams.','Spot patterns, risks, and opportunities across conversations before they become problems.']
},{name:'individuals',title:'Fully present. Always prepared.',
 paragraphs:['Fathom captures every detail of your meetings so you can stay present, ask better questions, and never worry about missing something important.','Get clear summaries, searchable transcripts, and instant follow-ups without scrambling to take notes or recap the call.'],
 icons:[...sharedIcons,'https://assets.21st.dev/42nd/studio/0421bf6747c74946bc2873dfba40f9fac984dd868473d29e7af5467886c3092e/assets/record.svg','https://assets.21st.dev/42nd/studio/0421bf6747c74946bc2873dfba40f9fac984dd868473d29e7af5467886c3092e/assets/ask.svg'],
 features:['Automatic notes and summaries eliminate manual follow-ups and admin saving 38-minutes per meeting on average.','Stay engaged, ask better questions and build stronger relationships without worrying about capturing every detail.','Action items, key moments, and important context are recorded and searchable whenever you need them.','Ask Fathom questions across past conversations and instantly surface key insights and clarity.']
}];

function Starfield(){
 const ref=useRef(null);
 useEffect(()=>{
  const canvas=ref.current, ctx=canvas.getContext('2d');let raf, w=0,h=0,seed=73;const rand=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
  const layers=[120,90,60].map((count,l)=>Array.from({length:count},()=>({u:rand(),v:rand(),r:.6+l*.2+rand()*(.8+l*.2),blue:rand()>.8})));
  let mx=0,my=0,x=0,y=0,hasPointer=false,last=performance.now(),elapsed=0;
  const resize=()=>{w=canvas.parentElement.clientWidth;h=canvas.parentElement.clientHeight;canvas.width=w;canvas.height=h};resize();
  const observer=new ResizeObserver(resize);observer.observe(canvas.parentElement);
  const move=e=>{if(innerWidth<992)return;mx=(e.clientX/w-.5);my=((e.clientY+800)/(4003)-.5);hasPointer=true};
  window.addEventListener('pointermove',move);
  const draw=now=>{const dt=Math.min(50,now-last);last=now;elapsed+=dt;x+=(mx-x)*(1-Math.exp(-dt/130));y+=(my-y)*(1-Math.exp(-dt/130));ctx.clearRect(0,0,w,h);
   layers.forEach((stars,l)=>{const depth=(l+1)*6;const drift=(1-Math.abs((elapsed/20000)%2-1));const dx=innerWidth<992?0:hasPointer?x*depth:drift*(l+1)*2;const dy=innerWidth<992?0:hasPointer?y*depth:drift*(l+1);ctx.shadowBlur=8;ctx.shadowColor='rgba(190,230,255,.35)';stars.forEach(s=>{let sy=s.v*4003-800;if(sy< -10||sy>h+10)return;ctx.beginPath();ctx.arc(s.u*w+dx,sy+dy,s.r,0,Math.PI*2);ctx.fillStyle=s.blue?'#bfe8ff':'rgba(250,245,245,.45)';ctx.fill();});});raf=requestAnimationFrame(draw);
  };raf=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(raf);observer.disconnect();window.removeEventListener('pointermove',move)};
 },[]);
 return <canvas className="starfield" ref={ref} aria-hidden="true"/>;
}
function Planet(){
 const ref=useRef(null);
 useEffect(()=>{const video=ref.current;let frame,virtual=0, from=0, target=0,start=0;
  const goal=()=>innerWidth<992?0:Math.max(0,Math.min(video.duration||0,((innerHeight-video.getBoundingClientRect().top+virtual)/(innerHeight+video.clientHeight))*(video.duration||0)));
  const update=()=>{from=video.currentTime;target=goal();start=performance.now()};
  const loaded=()=>{target=goal();video.currentTime=target;from=target};
  const wheel=e=>{if(document.documentElement.scrollHeight<=innerHeight){virtual=Math.max(-innerHeight,Math.min(480,virtual+e.deltaY));update()}};
  const tick=t=>{if(video.readyState>=3&&Number.isFinite(target)){let p=Math.min(1,(t-start)/2000);let value=from+(target-from)*(1-Math.pow(1-p,3));if(Math.abs(video.currentTime-value)>.006)video.currentTime=value;}frame=requestAnimationFrame(tick)};
  video.addEventListener('loadeddata',loaded);window.addEventListener('scroll',update,{passive:true});window.addEventListener('wheel',wheel,{passive:true});window.addEventListener('resize',update);frame=requestAnimationFrame(tick);
  return()=>{cancelAnimationFrame(frame);video.removeEventListener('loadeddata',loaded);window.removeEventListener('scroll',update);window.removeEventListener('wheel',wheel);window.removeEventListener('resize',update)};
 },[]);
 return <div className="planet"><video ref={ref} src="https://assets.21st.dev/42nd/studio/0421bf6747c74946bc2873dfba40f9fac984dd868473d29e7af5467886c3092e/assets/planet.mp4" muted playsInline preload="auto" aria-hidden="true"/></div>
}
export default function App(){
 const [active,setActive]=useState(0),[fading,setFading]=useState(false);const timer=useRef();const tabs=useRef([]);
 const choose=i=>{if(i===active||fading)return;setFading(true);clearTimeout(timer.current);timer.current=setTimeout(()=>{setActive(i);setFading(false)},100)};
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const plan=plans[active];
 return <main><section className="plans-section" aria-labelledby="section-title"><Starfield/><div className="container"><Planet/><h1 id="section-title">Whether you’re a team of 1 or 1,000, Fathom’s got your back</h1><div className="glass"><div className="tab-menu" role="tablist" aria-label="Fathom plans">{plans.map((p,i)=><button key={p.name} ref={e=>tabs.current[i]=e} className={active===i?'tab active':'tab'} role="tab" id={'tab-'+p.name} aria-controls="plan-panel" aria-selected={active===i} tabIndex={active===i?0:-1} onClick={()=>choose(i)} onKeyDown={e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?1:1-active;choose(next);tabs.current[next].focus()}}}>Fathom for {p.name}</button>)}</div><div key={active} id="plan-panel" className={'panel '+(fading?'leaving':'entering')} role="tabpanel" aria-labelledby={'tab-'+plan.name}><div className="copy">{active===0?<h2>{plan.title}</h2>:<div className="individual-title"><p>Fully present.</p><p>Always prepared.</p></div>}<div className="description">{plan.paragraphs.map(t=><p key={t}>{t}</p>)}</div><a className="pricing" href={active===0?'https://www.fathom.ai/pricing?plan=teams':'https://www.fathom.ai/pricing?plan=individuals'}><span>See our pricing</span><i/></a></div><div className="features">{plan.features.map((t,i)=><div className="feature" key={t}><img src={plan.icons[i]} alt=""/><p>{t}</p></div>)}</div></div></div></div></section></main>
}
