import Link from "next/link";

export default function Home() {
  return (
    <main>
      <section className="shell hero">
        <div className="hero-copy">
          <p className="eyebrow"><span aria-hidden="true">&#10035;</span> YOUR NEXT ADVENTURE STARTS HERE</p>
          <h1>Good games.<br /><span>Better friends.</span></h1>
          <p className="hero-description">Create a board, share it with your friends, and discover games handpicked just for you.</p>
          <Link className="button button-primary" href="/boards/new">Create a board <span aria-hidden="true">&#8599;</span></Link>
          <p className="small-copy">No accounts. No hassle. Just games.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-sticker">MADE FOR<br />GAME NIGHTS &#10035;</div>
          <div className="art-board">
            <div className="art-top"><span>THE COLLECTION</span><span>01 / 12</span></div>
            <div className="art-grid">
              <div className="art-card"><span className="art-star">&#10035;</span><small>YOUR NEXT<br />FAVORITE</small></div>
              {[2, 3, 4, 5, 6].map((slot) => <div className="art-empty" key={slot}><span>0{slot}</span><b>&#43;</b></div>)}
            </div>
            <div className="art-bottom"><span>GOOD PICKS AHEAD</span><b>&#8599;</b></div>
          </div>
          <span className="art-sparkle">&#10022;</span>
        </div>
      </section>
      <section className="how-section">
        <div className="shell">
          <div className="section-heading"><div><p className="eyebrow">THE GAME PLAN</p><h2>Little effort. Big adventure.</h2></div><span className="section-star" aria-hidden="true">&#10035;</span></div>
          <div className="steps">
            <article><span className="step-number">01 / CREATE</span><h3>Make some space.</h3><p>Start your board with twelve empty slots and a little room for possibility.</p></article>
            <article><span className="step-number">02 / SHARE</span><h3>Invite your people.</h3><p>Send your link to friends. No accounts needed, just good taste.</p></article>
            <article><span className="step-number">03 / DISCOVER</span><h3>See what they pick.</h3><p>Collect their recommendations and find your next adventure.</p></article>
          </div>
        </div>
      </section>
      <section className="shell bottom-cta"><div><p className="eyebrow">READY, PLAYER ONE?</p><h2>Good picks are waiting.</h2></div><Link className="button button-primary" href="/boards/new">Create a board <span aria-hidden="true">&#8599;</span></Link></section>
    </main>
  );
}
