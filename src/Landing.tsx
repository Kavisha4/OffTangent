import {useEffect, useRef} from 'react';
import preview from './data/preview.json';
import './landing.css';

function Wordmark() {
  return <a className="ot-mark" href="/" aria-label="Off Tangent home"><i aria-hidden="true">↗</i> Off Tangent</a>;
}

function SpeakerPass() {
  return <div className="pass-scene" aria-hidden="true" onPointerMove={event=>{
    if(event.pointerType!=='mouse') return;
    const scene=event.currentTarget;
    const box=scene.getBoundingClientRect();
    scene.style.setProperty('--tilt', ((event.clientX-box.left)/box.width*20-10)+'deg');
    scene.style.setProperty('--lift', ((event.clientY-box.top)/box.height*10-5)+'deg');
  }} onPointerLeave={event=>{
    event.currentTarget.style.removeProperty('--tilt');
    event.currentTarget.style.removeProperty('--lift');
  }}>
    <div className="stage-light"/><div className="pass-rig">
    <div className="hanging-pass">
      <div className="ribbon"/><div className="clasp"/>
      <div className="pass-face">
        <div className="slot"/><div className="pass-brand">↗ OFF TANGENT</div>
        <div className="pass-photo"><strong>Speaker<br/><em>Pass.</em></strong></div>
        <div className="pass-end"><span>COMMUNITY ACCESS</span><i/></div>
      </div>
    </div></div>
  </div>;
}

export default function Landing() {
  const board=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!board.current || !("IntersectionObserver" in window)) return;
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    },{threshold:0.12});
    for(const card of board.current.children) observer.observe(card);
    return ()=>observer.disconnect();
  },[]);
  return <div className="landing">
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="ot-nav"><Wordmark/><nav aria-label="Main navigation"><a href="#calls">Featured CFPs</a><a className="ot-btn" href="/member">Join or sign in <span>↗</span></a></nav></header>
    <main id="main">
      <section className="ot-hero">
        <div className="ot-story"><p className="kicker"><i/> THE SPEAKER COMMUNITY</p>
          <h1>Your voice.<br/><em>Next stage.</em></h1>
          <p className="ot-intro">Find conferences looking for a talk like yours. Off Tangent helps tech speakers discover calls for proposals and keep every submission in one place.</p>
          <a className="ot-btn lime" href="#calls">Explore featured calls <span>↓</span></a>
        </div><SpeakerPass/>
      </section>
      <section id="calls" className="ot-calls">
        <p className="kicker"><i/> THE CFP BOARD</p><h2>Featured calls<span>.</span></h2>
        <div className="ot-grid" ref={board}>{preview.filter(call=>call.deadline>=new Date().toISOString().slice(0,10)).slice(0,6).map((call,index)=><article key={call.event}>
          <div className={'print print-'+index%3} aria-hidden="true"><div/><i/></div>
          <div className="ot-details"><p>{call.location.replace('Singapore, Singapore','Singapore')}</p>
          <h3><a href={call.url} target="_blank" rel="noreferrer">{call.event}<span className="sr-only"> (opens the CFP page in a new tab)</span></a></h3>
          <footer>Closes <time dateTime={call.deadline}>{new Date(call.deadline+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</time></footer></div>
        </article>)}</div>
        <p className="ot-more"><a className="ot-btn" href="/member">See all open calls <span aria-hidden="true">↗</span></a> Real calls from public lists. Always check the organiser’s page before you submit.</p>
      </section>
      <section className="ot-calls ot-steps" aria-labelledby="how">
        <p className="kicker"><i/> HOW IT WORKS</p><h2 id="how">From idea to stage<span>.</span></h2>
        <ol>
          <li><b>Find a call</b><p>Search open CFPs by topic, place, funding or deadline, and get suggestions that fit your profile.</p></li>
          <li><b>Write once, reuse</b><p>Keep your talks in a library, copy one into a proposal and tailor it for the event.</p></li>
          <li><b>Track every submission</b><p>See deadlines, status and follow-ups in your Speaker Desk. You submit on the organiser’s site yourself.</p></li>
        </ol>
      </section>
    </main><footer className="ot-footer"><Wordmark/><nav aria-label="Footer"><a href="#calls">Featured calls</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a></nav></footer>
  </div>;
}
