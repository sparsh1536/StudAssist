'use client';

import { useState } from 'react';
import { GraduationCap, Plus, Search, Zap, ShieldCheck, Headphones, FileText, X, CheckCircle2, ArrowRight, Clock3 } from 'lucide-react';

const services = [
  { id: 'ppt', name: 'PPT', price: 250, icon: '📊', cls: 's1', desc: 'Presentation only' },
  { id: 'ppt-script', name: 'PPT + Script', price: 300, icon: '📝', cls: 's2', desc: 'Slides with speaking script' },
  { id: 'project', name: 'Project', price: 350, icon: '📄', cls: 's3', desc: 'Complete project document' },
  { id: 'project-synopsis', name: 'Project + Synopsis', price: 400, icon: '📚', cls: 's4', desc: 'Project with synopsis' },
];
const subjects = ['Biotechnology', 'Data Structures & Algorithms (DSA)', 'LTPS', 'Mathematics', 'Computer Organization & Architecture (COA)', 'Design Thinking', 'Engineering Physics', 'Other'];

export default function Home() {
  const [modal, setModal] = useState<'order' | 'track' | null>(null);
  const [service, setService] = useState('ppt');
  const [submitted, setSubmitted] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [trackId, setTrackId] = useState('');
  const [tracked, setTracked] = useState(false);
  const chosen = services.find(s => s.id === service)!;
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setOrderId('SA-' + Math.random().toString(36).slice(2, 8).toUpperCase());
    setSubmitted(true);
  }
  function close() { setModal(null); setSubmitted(false); setTracked(false); }

  return (
    <main>
      <header className="nav"><div className="container navinner">
        <a className="brand" href="#home"><span className="brandmark"><GraduationCap size={25} /></span>Stud<span>Assist</span></a>
        <nav className="links"><a href="#home">Home</a><a href="#services">Services</a><a href="#how">How It Works</a><a href="#" onClick={e => { e.preventDefault(); setModal('track'); }}>Track Order</a></nav>
        <div className="navright"><div className="slots"><i className="dot" />Slots: 5 / 5 Available</div><button className="btn" onClick={() => setModal('order')}>Order Now</button></div>
      </div></header>

      <section className="hero" id="home"><div className="container heroGrid">
        <div><div className="eyebrow">✦ &nbsp; Project &amp; PPT Support for Students</div>
          <h1>Projects, PPTs &amp; Academic Documents <em>Made Easy</em></h1>
          <p className="sub">Quality, customized, and on-time academic support for your college and university needs.</p>
          <div className="actions"><button className="btn" onClick={() => setModal('order')}><Plus size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />Place an Order</button><button className="btn secondary" onClick={() => setModal('track')}><Search size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Track Your Order</button></div>
          <div className="benefits"><span><i><Zap size={17} /></i>On-Time Delivery</span><span><i><ShieldCheck size={17} /></i>Original &amp; Customized</span><span><i><Headphones size={17} /></i>Student Friendly</span></div>
        </div>
        <div className="heroVisual" aria-hidden="true"><div className="visualOrb orb1" /><div className="visualOrb orb2" /><div className="visualCard">
          <div className="visualTop"><span>✦ StudAssist Workspace</span><span>•••</span></div><div className="visualScreen"><div className="screenTag">YOUR IDEAS, PRESENTED BETTER</div><div className="screenTitle">Make your<br/><b>next submission</b><br/>your best one.</div><div className="screenBars"><i/><i/><i/></div><div className="screenFoot"><span>PROJECTS</span><span>PRESENTATIONS</span><span>DOCUMENTS</span></div></div>
          <div className="floatNote"><span>✓</span><div><b>Ready when you are</b><small>Student-friendly support</small></div></div>
        </div></div>
      </div></section>

      <section className="section" id="services"><div className="container"><h2 className="sectionTitle">Our Services</h2><div className="underline" />
        <div className="services">{services.map(s => <button className={'service ' + s.cls} key={s.id} onClick={() => { setService(s.id); setModal('order'); }}><div className="ico">{s.icon}</div><div><h3>{s.name}</h3><div className="price">₹{s.price}</div><small className="muted">{s.desc}</small></div></button>)}</div>
      </div></section>

      <section className="section how" id="how"><div className="container"><h2 className="sectionTitle">How It Works</h2><div className="underline" /><div className="steps">
        <div className="step"><div className="stepIcon"><FileText /></div><b>1. Place your order</b><p>Choose a service, subject and share your requirements. Pay a ₹100 booking advance to confirm your slot.</p></div>
        <div className="step"><div className="stepIcon"><Clock3 /></div><b>2. We prepare your work</b><p>Track your order while your customized presentation or document is being prepared.</p></div>
        <div className="step"><div className="stepIcon"><CheckCircle2 /></div><b>3. Pay &amp; receive files</b><p>Once your work is ready, pay the remaining balance and receive your download link.</p></div>
      </div></div></section>

      <section className="section"><div className="container"><div className="cta"><div><h2>Ready to get your college work sorted?</h2><p>Choose your service and reserve one of the available order slots.</p></div><button className="btn" onClick={() => setModal('order')}>Place an Order <ArrowRight size={17} style={{ verticalAlign: 'middle', marginLeft: 6 }} /></button></div></div></section>
      <footer className="footer"><div className="container">© 2026 StudAssist. Your College Work, Sorted.</div></footer>

      {modal && <div className="modalBack" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}><div className="modal">
        <div className="modalHead"><div><h2 style={{ margin: '0 0 4px' }}>{modal === 'order' ? 'Place an Order' : 'Track Your Order'}</h2><small className="muted">{modal === 'order' ? 'Tell us what you need.' : 'Check the latest status of your order.'}</small></div><button className="close" onClick={close}><X size={19} /></button></div>
        {modal === 'order' && !submitted && <form onSubmit={submit}><div className="formgrid">
          <div className="field full"><label>Choose your service</label><select value={service} onChange={e => setService(e.target.value)}>{services.map(s => <option value={s.id} key={s.id}>{s.name} — ₹{s.price}</option>)}</select></div>
          <div className="field"><label>Full name</label><input required placeholder="Your name" /></div><div className="field"><label>Phone number</label><input required type="tel" pattern="[0-9]{10}" placeholder="10-digit mobile number" /></div>
          <div className="field"><label>UID / Student ID</label><input required placeholder="Your university ID" /></div><div className="field"><label>Subject</label><select required defaultValue=""><option value="" disabled>Select subject</option>{subjects.map(s => <option key={s}>{s}</option>)}</select></div>
          <div className="field full"><label>Topic / Project title</label><input required placeholder="What should we prepare?" /></div><div className="field"><label>Deadline</label><input required type="date" min={new Date().toISOString().split('T')[0]} /></div><div className="field"><label>Additional instructions</label><input placeholder="Any specific requirements?" /></div>
        </div><div className="notice">₹100 booking advance is included in the total price, not extra. Remaining balance for this service: ₹{chosen.price - 100}. Payment integration will be enabled before accepting live orders.</div><button className="btn" style={{ width: '100%' }} type="submit">Continue — ₹{chosen.price} total</button></form>}
        {modal === 'order' && submitted && <div className="success"><div className="successIcon">🎉</div><h2>Request captured!</h2><p className="muted">Your demo order reference is</p><h2 style={{ color: '#5928c9' }}>{orderId}</h2><div className="notice">This is a frontend demo. No order has been saved and no payment has been collected yet. Database and payment gateway will be connected before launch.</div><button className="btn" onClick={close}>Done</button></div>}
        {modal === 'track' && <><p className="muted">Enter the order ID shared when you placed your order.</p><div className="trackingBox"><input value={trackId} onChange={e => { setTrackId(e.target.value); setTracked(false); }} placeholder="e.g. SA-A1B2C3" /><button className="btn" onClick={() => setTracked(true)}>Track</button></div>{tracked && <div className="notice">Tracking will be available after the order database is connected. This preview does not look up real orders yet.</div>}</>}
      </div></div>}
    </main>
  );
}