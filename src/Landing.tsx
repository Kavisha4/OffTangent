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
    <header className="ot-nav"><Wordmark/><nav aria-label="Main navigation"><a href="#calls">Featured CFPs</a><a className="ot-btn" href="/member">Join or sign in <span>↗</span></a></nav></header>
    <main>
      <section className="ot-hero">
        <div className="ot-story"><p className="kicker"><i/> THE SPEAKER COMMUNITY</p>
          <h1>Your voice.<br/><em>Next stage.</em></h1>
          <p className="ot-intro">Find conferences looking for a talk like yours. Off Tangent helps tech speakers discover calls for proposals and keep every submission in one place.</p>
          <a className="ot-btn lime" href="#calls">Explore featured calls <span>↓</span></a>
        </div><SpeakerPass/>
      </section>
      <section id="calls" className="ot-calls">
        <p className="kicker"><i/> THE CFP BOARD</p><h2>Featured calls<span>.</span></h2>
        <div className="ot-grid" ref={board}>{preview.filter(call=>call.deadline>=new Date().toISOString().slice(0,10)).slice(0,3).map((call,index)=><article key={call.event}>
          <div className={'print print-'+index} aria-hidden="true"><div/><i/></div>
          <div className="ot-details"><p>{call.location.replace('Singapore, Singapore','Singapore')}</p>
          <h3>{call.event}</h3>
          <footer>Closes <time dateTime={call.deadline}>{new Date(call.deadline+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</time></footer></div>
        </article>)}</div>
      </section>

    </main><footer className="ot-footer"><Wordmark/><a href="#calls">Browse featured calls ↑</a></footer>
  </div>;
}
