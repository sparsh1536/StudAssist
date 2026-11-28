'use client';

import { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { GraduationCap, Plus, Search, Zap, ShieldCheck, Headphones, FileText, X, CheckCircle2, ArrowRight, Clock3, Copy, LockKeyhole } from 'lucide-react';

const services = [
  { id: 'ppt', name: 'PPT', price: 250, desc: 'Presentation only' },
  { id: 'ppt-script', name: 'PPT + Script', price: 300, desc: 'Slides with speaking script' },
  { id: 'project', name: 'Project', price: 350, desc: 'Complete project document' },
  { id: 'project-synopsis', name: 'Project + Synopsis', price: 400, desc: 'Project with synopsis' },
];
const subjects = ['Biotechnology','Data Structures & Algorithms (DSA)','LTPS','Mathematics','Computer Organization & Architecture (COA)','Design Thinking','Engineering Physics','Other'];

type OrderResult = { public_id:string; access_token:string; total_amount_paise:number; advance_amount_paise:number; balance_amount_paise:number };
type DownloadFile = {id:string;fileName:string;url:string;expiresIn:number};
type TrackedOrder = { public_id:string; service_code:string; subject:string; topic:string; deadline:string; status:string; last_status_note:string|null; total_amount_paise:number; advance_amount_paise:number; balance_amount_paise:number; paid_amount_paise:number };

export default function Home() {
  const [modal,setModal] = useState<'order'|'track'|null>(null);
  const [service,setService] = useState('ppt');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [order,setOrder] = useState<OrderResult|null>(null);
  const [copied,setCopied] = useState(false);
  const [otp,setOtp] = useState('');
  const [otpSent,setOtpSent] = useState(false);
  const [pendingOrder,setPendingOrder] = useState<Record<string,unknown>|null>(null);
  const [orderId,setOrderId] = useState('');
  const [trackPhone,setTrackPhone] = useState('');
  const [trackOtpSent,setTrackOtpSent] = useState(false);
  const [accessToken,setAccessToken] = useState('');
  const [tracked,setTracked] = useState<TrackedOrder|null>(null);
  const [downloads,setDownloads] = useState<DownloadFile[]>([]);
  const [trackBusy,setTrackBusy] = useState(false);
  const chosen = services.find(s=>s.id===service)!;

  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('');
    const fd = new FormData(e.currentTarget);
    const payload = {name:fd.get('name'),phone:fd.get('phone'),studentId:fd.get('studentId'),service,subject:fd.get('subject'),topic:fd.get('topic'),deadline:fd.get('deadline'),instructions:fd.get('instructions')};
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({ phone: '+91'+String(payload.phone), options: { shouldCreateUser: true } });
      if(error) throw error;
      setPendingOrder(payload); setOtpSent(true);
    } catch(err) { setError(err instanceof Error?err.message:'Could not send verification code.'); }
    finally { setBusy(false); }
  }
  async function verifyAndCreateOrder(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if(!pendingOrder) return; setBusy(true); setError('');
    try {
      const supabase=createClient();
      const {error:verifyError}=await supabase.auth.verifyOtp({phone:'+91'+String(pendingOrder.phone),token:otp,type:'sms'});
      if(verifyError) throw verifyError;
      const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pendingOrder)});
      const result=await response.json(); if(!response.ok) throw new Error(result.error||'Order could not be created.');
      setOrder(result.order);
    } catch(err) { setError(err instanceof Error?err.message:'Verification failed.'); }
    finally { setBusy(false); }
  }
  async function track(e:React.FormEvent) {
    e.preventDefault(); setTrackBusy(true); setError(''); setTracked(null); setDownloads([]);
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.signInWithOtp({phone:'+91'+trackPhone,options:{shouldCreateUser:false}});
      if(error) throw error;
      setTrackOtpSent(true);
    } catch(err) { setError(err instanceof Error?err.message:'Could not send verification code.'); }
    finally { setTrackBusy(false); }
  }
  async function verifyTrackPhone(e:React.FormEvent) {
    e.preventDefault(); setTrackBusy(true); setError('');
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.verifyOtp({phone:'+91'+trackPhone,token:otp,type:'sms'});
      if(error) throw error;
      const response=await fetch('/api/orders/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId})});
      const result=await response.json(); if(!response.ok) throw new Error(result.error||'Could not find order.');
      setTracked(result.order);
    } catch(err) { setError(err instanceof Error?err.message:'Phone verification or tracking failed.'); }
    finally { setTrackBusy(false); }
  }
  function open(kind:'order'|'track') { setError('');setOrder(null);setTracked(null);setModal(kind); }
  function close(){setModal(null);setOrder(null);setTracked(null);setDownloads([]);setError('');}
  async function copyTracking(){if(!order)return;await navigator.clipboard.writeText('Order ID: '+order.public_id+'\nPrivate tracking key: '+order.access_token);setCopied(true);}

  return <main>
    <header className="nav"><div className="container navinner">
      <a className="brand" href="#home"><span className="brandmark"><GraduationCap size={25}/></span>Stud<span>Assist</span></a>
      <nav className="links"><a href="#home">Home</a><a href="#services">Services</a><a href="#how">How It Works</a><a href="#" onClick={e=>{e.preventDefault();open('track')}}>Track Order</a></nav>
      <div className="navright"><button className="btn" onClick={()=>open('order')}>Order Now</button></div>
    </div></header>

    <section className="hero" id="home"><div className="container heroGrid">
      <div><div className="eyebrow">COLLEGE PROJECTS · PRESENTATIONS · DOCUMENTS</div>
        <h1>Your college work.<br/><em>Sorted.</em></h1>
        <p className="sub">Get customized presentations and academic documents prepared around your subject, topic, and deadline.</p>
        <div className="actions"><button className="btn" onClick={()=>open('order')}><Plus size={18} style={{verticalAlign:'middle',marginRight:8}}/>Place an Order</button><button className="btn secondary" onClick={()=>open('track')}><Search size={18} style={{verticalAlign:'middle',marginRight:8}}/>Track Your Order</button></div>
        <div className="benefits"><span><i><Clock3 size={17}/></i>Deadline focused</span><span><i><ShieldCheck size={17}/></i>Private order tracking</span><span><i><Headphones size={17}/></i>Direct support</span></div>
      </div>
      <div className="heroVisual" aria-hidden="true"><div className="visualOrb orb1"/><div className="visualOrb orb2"/><div className="visualCard">
        <div className="visualTop"><span>STUDASSIST / WORKSPACE</span><span>•••</span></div><div className="visualScreen"><div className="screenTag">FROM BRIEF TO SUBMISSION</div><div className="screenTitle">Your next<br/><b>submission,</b><br/>handled.</div><div className="screenBars"><i/><i/><i/></div><div className="screenFoot"><span>PROJECTS</span><span>PRESENTATIONS</span><span>DOCUMENTS</span></div></div>
      </div></div>
    </div></section>

    <section className="section" id="services"><div className="container"><h2 className="sectionTitle">Straightforward pricing</h2><div className="underline"/><div className="services">{services.map((s,i)=><button className={'service s'+(i+1)} key={s.id} onClick={()=>{setService(s.id);open('order')}}><div className="ico"><FileText size={30}/></div><div><h3>{s.name}</h3><div className="price">₹{s.price}</div><small className="muted">{s.desc}</small></div></button>)}</div><p className="priceFoot">₹100 booking advance is included in the listed price. Remaining balance is paid before delivery.</p></div></section>

    <section className="section how" id="how"><div className="container"><h2 className="sectionTitle">How it works</h2><div className="underline"/><div className="steps">
      <div className="step"><div className="stepIcon"><FileText/></div><b>01. Share your brief</b><p>Choose a service, add your subject, topic, and deadline. We’ll confirm the request.</p></div>
      <div className="step"><div className="stepIcon"><Clock3/></div><b>02. Work gets prepared</b><p>Use your private order key to check progress without creating a student account.</p></div>
      <div className="step"><div className="stepIcon"><CheckCircle2/></div><b>03. Review and receive</b><p>Pay the remaining amount when your work is ready, then receive your files.</p></div>
    </div></div></section>

    <section className="section"><div className="container"><div className="cta"><div><h2>Ready to get started?</h2><p>Tell us what you need and when you need it.</p></div><button className="btn" onClick={()=>open('order')}>Place an Order <ArrowRight size={17} style={{verticalAlign:'middle',marginLeft:6}}/></button></div></div></section>
    <footer className="footer"><div className="container">© 2026 StudAssist · Your College Work, Sorted.</div></footer>

    {modal&&<div className="modalBack" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="modal">
      <div className="modalHead"><div><h2 style={{margin:'0 0 4px'}}>{modal==='order'?'Place an Order':'Track Your Order'}</h2><small className="muted">{modal==='order'?'Share your requirements to create a request.':'Your order ID alone is not enough. Enter your private tracking key too.'}</small></div><button className="close" onClick={close}><X size={19}/></button></div>
      {modal==='order'&&!order&&!otpSent&&<form onSubmit={submit}><div className="formgrid">
        <div className="field full"><label>Choose your service</label><select value={service} onChange={e=>setService(e.target.value)}>{services.map(s=><option value={s.id} key={s.id}>{s.name} — ₹{s.price}</option>)}</select></div>
        <div className="field"><label>Full name</label><input name="name" required minLength={2} maxLength={100} placeholder="Your name"/></div>
        <div className="field"><label>Phone number</label><input name="phone" required type="tel" pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number"/></div>
        <div className="field"><label>UID / Student ID (optional)</label><input name="studentId" maxLength={80} placeholder="University ID"/></div>
        <div className="field"><label>Subject</label><select name="subject" required defaultValue=""><option value="" disabled>Select subject</option>{subjects.map(s=><option key={s}>{s}</option>)}</select></div>
        <div className="field full"><label>Topic / Project title</label><input name="topic" required minLength={3} maxLength={240} placeholder="What should we prepare?"/></div>
        <div className="field"><label>Deadline</label><input name="deadline" required type="date" min={new Date().toISOString().split('T')[0]}/></div>
        <div className="field"><label>Additional instructions</label><input name="instructions" maxLength={1500} placeholder="Requirements, format, etc."/></div>
      </div><div className="notice">Total: ₹{chosen.price} · Booking advance: ₹100 · Balance: ₹{chosen.price-100}. This creates an order request; online payment is not enabled yet.</div>
      {error&&<p className="formError" role="alert">{error}</p>}<button className="btn" style={{width:'100%'}} disabled={busy}>{busy?'Sending verification code…':'Verify phone & continue'}</button></form>}
      {modal==='order'&&!order&&otpSent&&<form onSubmit={verifyAndCreateOrder}><p className="notice">We sent a one-time code to +91 {String(pendingOrder?.phone||'')}. Verify your phone to create this order.</p><div className="field"><label>SMS verification code</label><input value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))} inputMode="numeric" autoComplete="one-time-code" minLength={6} maxLength={6} required placeholder="6-digit OTP"/></div>{error&&<p className="formError" role="alert">{error}</p>}<button className="btn" style={{width:'100%'}} disabled={busy||otp.length!==6}>{busy?'Verifying…':'Verify & create order'}</button></form>}
      {modal==='order'&&order&&<div className="success"><div className="successIcon"><LockKeyhole size={42}/></div><h2>Order created</h2><p className="muted">Save both details below. Your private tracking key is shown only once.</p><div className="trackingSecret"><small>ORDER REFERENCE</small><strong>{order.public_id}</strong><small>PRIVATE TRACKING KEY</small><code>{order.access_token}</code></div><div className="notice">Total ₹{order.total_amount_paise/100} · Advance ₹{order.advance_amount_paise/100} · Balance ₹{order.balance_amount_paise/100}. No payment has been collected.</div><button className="btn" onClick={copyTracking}><Copy size={16} style={{verticalAlign:'middle',marginRight:8}}/>{copied?'Copied tracking details':'Copy tracking details'}</button></div>}
      {modal==='track'&&<><form onSubmit={track}><div className="formgrid"><div className="field full"><label>Order reference</label><input value={orderId} onChange={e=>setOrderId(e.target.value)} placeholder="SA-XXXXXXXXXX" required/></div><div className="field full"><label>Phone number used for this order</label><input value={trackPhone} onChange={e=>setTrackPhone(e.target.value.replace(/\\D/g,'').slice(0,10))} type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number" required/></div></div>{error&&<p className="formError" role="alert">{error}</p>}<button className="btn" style={{width:'100%',marginTop:16}} disabled={trackBusy}>{trackBusy?'Sending code…':'Send verification code'}</button></form>
        {trackOtpSent&&!tracked&&<form onSubmit={verifyTrackPhone}><div className="field"><label>SMS verification code</label><input value={otp} onChange={e=>setOtp(e.target.value.replace(/\\D/g,'').slice(0,6))} inputMode="numeric" autoComplete="one-time-code" minLength={6} maxLength={6} required placeholder="6-digit OTP"/></div>{error&&<p className="formError" role="alert">{error}</p>}<button className="btn" style={{width:'100%',marginTop:12}} disabled={trackBusy||otp.length!==6}>{trackBusy?'Verifying…':'Verify & track order'}</button></form>}
        {tracked&&<div className="trackedResult"><div className="statusLine"><b>{tracked.public_id}</b><span>{tracked.status.replaceAll('_',' ')}</span></div><p>{tracked.service_code} · {tracked.subject}</p><p>{tracked.topic}</p><p>Deadline: {tracked.deadline}</p>{tracked.last_status_note&&<div className="notice">{tracked.last_status_note}</div>}{downloads.length>0&&<div className="studentDownloads"><b>Your files are ready</b>{downloads.map(file=><a key={file.id} href={file.url} target="_blank" rel="noreferrer">{file.fileName}<small>Secure link expires in 60 seconds</small></a>)}</div>}<p>Paid: ₹{tracked.paid_amount_paise/100} · Remaining: ₹{Math.max(0,tracked.total_amount_paise-tracked.paid_amount_paise)/100}</p></div>}
      </>}
    </div></div>}
  </main>;
}
