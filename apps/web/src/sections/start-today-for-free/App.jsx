'use client';
import {useEffect,useRef,useState} from 'react';

const caption='Never miss what matters';
function ScrambleCaption(){
  const element=useRef(null);
  const [words,setWords]=useState(caption.split(' '));
  useEffect(()=>{
    let timer;let played=false;
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting||played)return;
      played=true;
      const start=performance.now();let last=0;
      timer=setInterval(()=>{
        const elapsed=performance.now()-start;
        if(elapsed>=1060){setWords(caption.split(' '));clearInterval(timer);return;}
        if(elapsed-last<65)return;last=elapsed;
        setWords(caption.split(' ').map((word,index)=>{
          const progress=Math.max(0,Math.min(1,(elapsed-index*15)/1000));
          const settled=Math.ceil(word.length*progress);
          return word.slice(0,settled)+Array.from({length:word.length-settled},()=>String.fromCharCode(65+Math.floor(Math.random()*26))).join('');
        }));
      },25);
    });
    observer.observe(element.current);
    return()=>{observer.disconnect();clearInterval(timer);};
  },[]);
  return <p ref={element} aria-label={caption} className="caption"><span aria-hidden="true">{words.map((word,i)=><span className="word" key={i}>{word}{i<3?' ':''}</span>)}</span></p>;
}

export default function App(){
 return <main><section className="start-section" aria-labelledby="start-title">
   <img className="rings" src="https://assets.21st.dev/42nd/studio/148d1acfee8476aa41e3c00fde339a8eaabc9252c3f9d753c958dc5bb68d2f2a/assets/rings.png" alt="" />
   <div className="section-padding"><div className="content">
     <div className="eyebrow"><svg aria-hidden="true" viewBox="0 0 11 11"><path d="M5.45455.6313a.45455.45455 0 0 0-.9091 0A4.091 4.091 0 0 1 .45455 4.7222a.45455.45455 0 0 0 0 .9091 4.091 4.091 0 0 1 4.0909 4.0909.45455.45455 0 0 0 .9091 0 4.091 4.091 0 0 1 4.0909-4.0909.45455.45455 0 0 0 0-.9091A4.091 4.091 0 0 1 5.45455.6313Z" fill="currentColor"/></svg><ScrambleCaption/></div>
     <h1 id="start-title">Stop guessing. Ask Fathom.<br/><span>Start today, for free.</span></h1>
     <a className="start-button" href="https://fathom.video/users/sign_up"><span className="button-text">Get Started. It’s Free.</span><span className="button-gradient" aria-hidden="true"/></a>
   </div></div>
 </section></main>;
}
