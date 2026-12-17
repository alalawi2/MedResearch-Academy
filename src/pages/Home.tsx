import { Link } from 'react-router-dom';
import Layout from '../components/Layout';

import { useState } from 'react';

export default function Home() {
  const [playing, setPlaying] = useState(false);
  return <Layout>
    <div className="editorial-home container">
      <header className="editorial-intro">
        <p className="editorial-kicker">Research. Education. Innovation. · Oman</p>
        <h1>From clinical questions <br />to research and innovation.</h1>
        <div className="editorial-intro-bottom">
          <p>We help medical students, residents and clinicians turn clinical questions into rigorous research and practical solutions—through education, mentorship and collaboration.</p>
          <Link to="/programs" className="editorial-link">Find a learning opportunity ↗</Link>
        </div>
      </header>
      <div className="editorial-lead">
        <figure>
          <img src="/images/presentation.webp" srcSet="/images/presentation-small.webp 640w, /images/presentation.webp 1200w" sizes="(max-width: 800px) 100vw, 55vw" width="1600" height="1066" alt="A speaker addressing an audience during a medical teaching session" fetchPriority="high" />
          <figcaption>From the academy archive <span>Teaching & discussion</span></figcaption>
        </figure>
        <aside className="editorial-notices" aria-label="Learning and participant access">
          <p className="editorial-kicker">At the academy</p>
          <article><h2>Start with a question.</h2><p>Research methods, study design and scientific writing. Explore the teaching programme or work through recorded sessions at your own pace.</p><Link className="editorial-link" to="/programs">Programmes ↗</Link><Link className="editorial-link" to="/lectures">Lecture recordings ↗</Link></article>
          <article><p className="editorial-kicker">Already participating?</p><h2>Your study, one place.</h2><p>Access assessments and study tools through your participant or research-team portal.</p><Link className="editorial-link" to="/sign-in">Participant & team sign in ↗</Link><Link className="editorial-small-link" to="/contact?subject=Study%20participation%20or%20technical%20support">Need help accessing a study?</Link></article>
        </aside>
      </div>
      <section className="editorial-section" aria-labelledby="media-title">
        <div className="editorial-section-heading"><div><p className="editorial-kicker">On stage & in conversation</p><h2 id="media-title">Ideas beyond the academy</h2></div><Link className="editorial-link" to="/news">All news & media ↗</Link></div>
        <div className="editorial-desk">
          <article>
            <p className="editorial-kicker">Berlin · <time dateTime="2026-11-06">6 November 2026</time></p>
            <h3>Bayan: Medical Education Without Borders</h3>
            {playing ? (
  <iframe src="https://www.youtube.com/embed/yM4mUruCxCk?autoplay=1" title="Dr. Abdullah Al Alawi’s Bayan pitch at Falling Walls Berlin 2026"  style={{ width: '100%', aspectRatio: '16 / 9', border: 0 }} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
            ) : (
              <button type="button" onClick={() => setPlaying(true)} aria-label="Play the Berlin pitch" style={{display:'grid',placeItems:'center',width:'100%',aspectRatio:'16 / 9',background:'var(--primary)',border:0,cursor:'pointer'}}>
                <img src="https://i.ytimg.com/vi/yM4mUruCxCk/hqdefault.jpg" loading="lazy" alt="" style={{gridArea:'1 / 1',width:'100%',height:'100%',objectFit:'cover',minHeight:0}} />
                <span style={{gridArea:'1 / 1',background:'#102c42',color:'white',padding:'12px 20px',borderRadius:24}}>▶ Play video</span>
              </button>
            )}
            <p>After winning first place at Falling Walls Lab Oman, Dr. Abdullah Al Alawi took Bayan to the finals in Berlin—presenting his vision for widening access to medical education.</p>
            <a className="editorial-link" href="https://www.youtube.com/watch?v=yM4mUruCxCk" target="_blank" rel="noopener noreferrer">Watch the Berlin pitch ↗</a>
            <p className="editorial-footnote">Video hosted by MedResearch Academy. Event and original broadcast: Falling Walls Foundation.</p>
          </article>
          <div className="editorial-updates">
            <article><time dateTime="2026-11-24">24 November 2026 · Innovation Café</time><h3><a href="https://www.youtube.com/watch?v=gmp1uKbJ538" target="_blank" rel="noopener noreferrer">A conversation on healthcare innovation</a></h3><p>Dr. Abdullah Al Alawi discusses intelligent algorithms and healthcare innovation in this Arabic-language interview.</p><p className="editorial-footnote">Original publisher: Oman’s Research and Innovation Authority.</p></article>
            <article><time dateTime="2026-09-08">8 September 2026 · Oman FM</time><h3><a href="https://www.instagram.com/omanfm.om/p/DdBgqEGAwoL/" target="_blank" rel="noopener noreferrer">Rethinking clinical documentation</a></h3><p>A discussion with Tuqa Al Lawati about the time clinicians spend on notes and reports, and opportunities for automation.</p><p className="editorial-footnote">Original post: Oman FM, in collaboration with Bayan AI Technologies.</p></article>
            <article><time dateTime="2026-09-03">3 September 2026 · Al Wisal</time><h3><a href="https://www.youtube.com/watch?v=s7jy5L9Z7gw" target="_blank" rel="noopener noreferrer">Closing the gap in medical education</a></h3><p>The award-winning idea behind Bayan, discussed on ساعة الظهيرة.</p><p className="editorial-footnote">Programme: Al Wisal Radio. Recording published by Oman’s Research and Innovation Authority.</p></article>
          </div>
        </div>
      </section>
      <section className="editorial-section" aria-labelledby="innovation-title">
        <p className="editorial-kicker">Research into practice</p>
        <h2 id="innovation-title">Learn, investigate, build—and evaluate.</h2>
        <p>MedResearch Academy is our non-profit educational initiative. Bayan AI Technologies is the technology business founded by Dr. Abdullah Al Alawi. Explore its solutions and research projects, with each project's readiness and evidence considered separately.</p>
        <a className="editorial-link" href="https://bayanai.tech/" target="_blank" rel="noopener noreferrer">Explore technology solutions ↗</a>
        <p className="editorial-footnote">Product demonstrations are not independent evidence of effectiveness. Participation in academy research does not require purchasing a product.</p>
      </section>
      <section className="editorial-section" aria-labelledby="research-title">
        <div className="editorial-section-heading"><div><p className="editorial-kicker">Our work</p><h2 id="research-title">Questions we are studying</h2></div><Link className="editorial-link" to="/active-research">All studies ↗</Link></div>
        <Link className="editorial-study" to="/active-research/resident-burnout"><span className="editorial-kicker">Resident wellbeing</span><div><h3>Burnout during residency</h3><p>Following residents over time to understand wellbeing, sleep and the experience of training.</p></div><span aria-hidden="true">↗</span></Link>
        <Link className="editorial-study" to="/active-research/thalassemia-cardiac"><span className="editorial-kicker">Clinical research</span><div><h3>Cardiac health in thalassemia</h3><p>Study information for participants and clinical teams working on thalassemia and cardiac complications.</p></div><span aria-hidden="true">↗</span></Link>
        <p className="editorial-footnote">Eligibility and participation arrangements are specific to each study. Please consult the study team.</p>
      </section>
      <div className="editorial-desk editorial-section">
        <section aria-labelledby="reading-title"><p className="editorial-kicker">From the research desk</p><h2 id="reading-title">A paper to read</h2><article className="editorial-citation"><p className="editorial-citation-meta">Medical education · 2026</p><h3><a href="https://pubmed.ncbi.nlm.nih.gov/41873391/" target="_blank" rel="noopener noreferrer">Mixed-Methods Evaluation of Programmatic Interventions on Academic Performance and Resident Perspectives in Internal Medicine Residency</a></h3><p>Al Alawi AM, Al Busaidi S, Kashoub M, et al.</p><p><cite>Advances in Medical Education and Practice.</cite> 2026;17:583981.</p><a className="editorial-link" href="https://pubmed.ncbi.nlm.nih.gov/41873391/" target="_blank" rel="noopener noreferrer">Read on PubMed ↗</a></article><Link className="editorial-small-link" to="/resources">Browse publications and research resources</Link></section>
        <section className="editorial-updates" aria-labelledby="updates-title"><p className="editorial-kicker">Noticeboard</p><h2 id="updates-title">Around the academy</h2><article><time dateTime="2026-10">October 2026</time><h3><a href="https://www.instagram.com/im.omsb/p/DeHmkOqDBDq/" target="_blank" rel="noopener noreferrer">Internal Medicine Research Day 2026</a></h3><p>Research Day moments shared by the OMSB Internal Medicine programme.</p></article><article><time dateTime="2026-02-24">24 February 2026</time><h3><a href="https://www.youtube.com/watch?v=SnowxT9f9r4" target="_blank" rel="noopener noreferrer">A conversation on Oman TV</a></h3><p>Dr. Abdullah Al Alawi on the Nabt Jinan programme.</p></article><Link className="editorial-link" to="/news">News archive ↗</Link></section>
      </div>
      <section className="editorial-people editorial-section" aria-labelledby="people-title"><div><p className="editorial-kicker">The people behind the work</p><h2 id="people-title">Teaching. Mentoring.<br />Working alongside you.</h2><Link className="editorial-link" to="/about">About the academy ↗</Link></div><div>{[['/images/dr-alawi.jpg','Dr. Abdullah Al Alawi','Founder & Lead Mentor'],['/mohamed-alrawahi.png','Dr. Mohamed Al Rawahi','Co-Founder & Senior Mentor']].map(([image,name,role]) => <div className="editorial-person" key={name}><img src={image} alt={name} width="76" height="88" loading="lazy" /><div><h3>{name}</h3><p>{role}</p></div></div>)}</div></section>
      <section className="editorial-section" aria-labelledby="wardwise-title">
        <p className="editorial-kicker">Tools in development</p>
        <h2 id="wardwise-title">Wardwise: practise the words before the shift.</h2>
        <p>Short workplace English rehearsals for nurses. Explore a fictional handover, try a clearer response, and keep useful phrases for later practice.</p>
        <p className="editorial-footnote">Free beta. No subscription or in-app purchase required. Store release is being prepared.</p>
        <a className="editorial-link" href="/solutions/wardwise">Explore Wardwise & its practice notes ↗</a>
      </section>
      <section className="editorial-contact"><h2>Have a clinical question worth exploring?</h2><Link className="editorial-link" to="/contact?subject=Collaboration%20inquiry">Talk to us about it ↗</Link></section>
    </div>
  </Layout>;
}
