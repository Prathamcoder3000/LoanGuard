import { FormEvent, useEffect, useMemo, useState } from 'react'
import {
  BarChart3, Check, ChevronRight, CircleGauge, Clock3, FileText, History,
  LayoutDashboard, Menu, Moon, Plus, RotateCcw, Search, Settings, ShieldCheck,
  SlidersHorizontal, Sun, Trash2, UserRound, WalletCards, X,
} from 'lucide-react'

type Page = 'dashboard' | 'prediction' | 'history' | 'insights' | 'settings' | 'result'
type Outcome = 'Approved' | 'Not approved'
type Application = {
  id: string; date: string; amount: number; income: number; outcome: Outcome; risk: 'Low' | 'Moderate' | 'High'
  score: number; zone: string; education: string; credit: string; term: number
}
type FormData = {
  gender: string; married: string; dependents: string; education: string; selfEmployed: string
  income: string; coIncome: string; amount: string; term: string; credit: string; zone: string
}

const emptyForm: FormData = { gender: '', married: '', dependents: '', education: '', selfEmployed: '', income: '', coIncome: '', amount: '', term: '360', credit: '', zone: '' }
const STORAGE = 'loanguard-applications'

const nav = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'prediction', label: 'New prediction', icon: CircleGauge },
  { id: 'history', label: 'Application history', icon: History },
  { id: 'insights', label: 'Model insights', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const

function money(n: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n) }
function demoPredict(f: FormData): Omit<Application, 'id' | 'date'> {
  const income = Number(f.income) + Number(f.coIncome || 0)
  const amount = Number(f.amount)
  let score = 45
  if (f.credit === 'Good') score += 30
  if (f.credit === 'Poor') score -= 25
  if (income * 0.45 > amount * 100000 / Number(f.term)) score += 15
  if (amount <= 25) score += 8
  if (f.education === 'Graduate') score += 4
  score = Math.max(12, Math.min(92, score))
  const outcome: Outcome = score >= 60 ? 'Approved' : 'Not approved'
  const risk = score >= 75 ? 'Low' : score >= 50 ? 'Moderate' : 'High'
  return { amount, income, outcome, risk, score, zone: f.zone, education: f.education, credit: f.credit, term: Number(f.term) }
}

export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem('loanguard-theme') === 'dark')
  const [apps, setApps] = useState<Application[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE) || '[]') } catch { return [] }
  })
  const [last, setLast] = useState<Application | null>(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('loanguard-theme', dark ? 'dark' : 'light')
  }, [dark])
  useEffect(() => localStorage.setItem(STORAGE, JSON.stringify(apps)), [apps])

  const go = (next: Page) => { setPage(next); setMobileOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const content = page === 'dashboard' ? <Dashboard apps={apps} go={go} /> :
    page === 'prediction' ? <Prediction onResult={(a) => { setApps(v => [a, ...v]); setLast(a); go('result') }} /> :
    page === 'result' && last ? <Result app={last} go={go} /> :
    page === 'history' ? <HistoryPage apps={apps} /> :
    page === 'insights' ? <Insights apps={apps} /> :
    <SettingsPage dark={dark} setDark={setDark} clear={() => setApps([])} />

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark"><ShieldCheck size={22}/></div><span>LoanGuard</span><button className="icon mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X/></button></div>
      <nav>{nav.map(item => <button key={item.id} onClick={() => go(item.id)} className={page === item.id || (page === 'result' && item.id === 'prediction') ? 'active' : ''}><item.icon size={19}/><span>{item.label}</span></button>)}</nav>
      <div className="demo-note"><ShieldCheck size={19}/><div><strong>Demo mode</strong><span>Local prediction service</span></div></div>
      <div className="sidebar-user"><div className="avatar">AS</div><div><strong>Arjun Sharma</strong><span>Student project</span></div></div>
    </aside>
    {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)}/>}
    <main>
      <header className="topbar"><button className="icon menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu/></button><div className="top-title">{nav.find(n => n.id === (page === 'result' ? 'prediction' : page))?.label}</div><div className="top-actions"><button className="theme-button" onClick={() => setDark(!dark)}>{dark ? <Sun size={17}/> : <Moon size={17}/>}<span>{dark ? 'Light' : 'Dark'} mode</span></button><div className="avatar small">AS</div></div></header>
      <div className="content">{content}</div>
    </main>
  </div>
}

function Dashboard({ apps, go }: { apps: Application[]; go: (p: Page) => void }) {
  const approved = apps.filter(a => a.outcome === 'Approved').length
  const rate = apps.length ? Math.round(approved / apps.length * 100) : 0
  return <>
    <section className="welcome"><div><span className="eyebrow">LOAN INTELLIGENCE PLATFORM</span><h1>Good morning, Arjun.</h1><p>Review your prediction activity and assess a new loan application.</p></div><button className="primary" onClick={() => go('prediction')}><Plus size={18}/>New prediction</button></section>
    <section className="stats">
      <Stat icon={<FileText/>} label="Applications analyzed" value={String(apps.length)} note="Stored securely on this device"/>
      <Stat icon={<Check/>} label="Approved" value={String(approved)} note={`${rate}% of applications`} tone="green"/>
      <Stat icon={<X/>} label="Not approved" value={String(apps.length - approved)} note={`${apps.length ? 100-rate : 0}% of applications`} tone="red"/>
      <div className="stat-card rate-card"><div className="ring" style={{'--rate': `${rate * 3.6}deg`} as React.CSSProperties}><span>{rate}%</span></div><div><span className="stat-label">Approval rate</span><strong>{apps.length ? 'Current portfolio' : 'No data yet'}</strong></div></div>
    </section>
    <section className="grid-main">
      <div className="card recent"><CardHead title="Recent applications" subtitle="Your latest demo predictions" action={apps.length ? <button className="text-btn" onClick={() => go('history')}>View all <ChevronRight size={15}/></button> : null}/>
        {apps.length ? <div className="recent-list">{apps.slice(0,5).map(a => <div className="recent-row" key={a.id}><div className="file-icon"><FileText/></div><div className="recent-info"><strong>{a.id}</strong><span>{new Date(a.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })} · {a.zone}</span></div><strong>{money(a.amount * 100000)}</strong><Badge outcome={a.outcome}/></div>)}</div>
        : <Empty icon={<History/>} title="No predictions yet" text="Assess your first application to see portfolio activity here." action={<button className="secondary" onClick={() => go('prediction')}>Create prediction</button>}/>}</div>
      <div className="card quick-card"><CardHead title="Quick assessment" subtitle="Evaluate an application in minutes"/><div className="steps"><Step n="01" title="Enter applicant details" text="Profile, income and requested loan"/><Step n="02" title="Review credit context" text="History and property zone"/><Step n="03" title="Get a demo assessment" text="Transparent, deterministic result"/></div><button className="primary wide" onClick={() => go('prediction')}>Start assessment <ChevronRight size={17}/></button></div>
    </section>
  </>
}

function Prediction({ onResult }: { onResult: (a: Application) => void }) {
  const [form, setForm] = useState<FormData>(emptyForm)
  const [errors, setErrors] = useState<Record<string,string>>({})
  const [loading, setLoading] = useState(false)
  const set = (key: keyof FormData, value: string) => { setForm(v => ({...v,[key]:value})); setErrors(v => ({...v,[key]:''})) }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const required: (keyof FormData)[] = ['gender','married','dependents','education','selfEmployed','income','amount','term','credit','zone']
    const next: Record<string,string> = {}
    required.forEach(k => { if (!form[k]) next[k] = 'This field is required.' })
    if (Number(form.income) <= 0) next.income = 'Enter a valid monthly income.'
    if (Number(form.amount) <= 0 || Number(form.amount) > 1000) next.amount = 'Enter an amount between 1 and 1,000 lakh.'
    if (Object.keys(next).length) { setErrors(next); return }
    setLoading(true)
    setTimeout(() => {
      const result = demoPredict(form)
      onResult({ ...result, id: `LG-${Date.now().toString().slice(-6)}`, date: new Date().toISOString() })
    }, 900)
  }
  return <>
    <PageIntro eyebrow="DEMO ASSESSMENT" title="New loan prediction" text="Enter the applicant’s details. Required fields are marked with an asterisk."/>
    <form onSubmit={submit} className="form-layout">
      <div className="form-main">
        <FormSection icon={<UserRound/>} title="Applicant profile" subtitle="Tell us about the primary applicant.">
          <Select label="Gender *" value={form.gender} onChange={v=>set('gender',v)} error={errors.gender} options={['Male','Female','Prefer not to say']}/>
          <Select label="Marital status *" value={form.married} onChange={v=>set('married',v)} error={errors.married} options={['Married','Single']}/>
          <Select label="Dependents *" value={form.dependents} onChange={v=>set('dependents',v)} error={errors.dependents} options={['0','1','2','3+']}/>
          <Select label="Education *" value={form.education} onChange={v=>set('education',v)} error={errors.education} options={['Graduate','Not graduate']}/>
          <Select label="Self-employed *" value={form.selfEmployed} onChange={v=>set('selfEmployed',v)} error={errors.selfEmployed} options={['Yes','No']}/>
        </FormSection>
        <FormSection icon={<WalletCards/>} title="Household financials" subtitle="All income fields use monthly values.">
          <Input label="Applicant income *" prefix="₹" value={form.income} onChange={v=>set('income',v)} error={errors.income} placeholder="50,000"/>
          <Input label="Co-applicant income" prefix="₹" value={form.coIncome} onChange={v=>set('coIncome',v)} placeholder="0"/>
          <Input label="Loan amount *" suffix="lakh" value={form.amount} onChange={v=>set('amount',v)} error={errors.amount} placeholder="25"/>
          <Select label="Loan term *" value={form.term} onChange={v=>set('term',v)} error={errors.term} options={['60','120','180','240','360']} display={v => `${Number(v)/12} years`}/>
          <div className="estimate"><span>Estimated monthly repayment</span><strong>{form.amount ? money(Number(form.amount)*100000/Number(form.term || 360)) : '—'}</strong><small>Principal-only estimate; excludes interest and fees.</small></div>
        </FormSection>
        <FormSection icon={<ShieldCheck/>} title="Credit history" subtitle="Choose the option that best represents the applicant.">
          <Segment label="Credit history *" value={form.credit} onChange={v=>set('credit',v)} options={['Good','Poor','Unknown']} error={errors.credit}/>
          <p className="helper">{form.credit === 'Good' ? 'Payments have generally been made on time.' : form.credit === 'Poor' ? 'Prior missed or delayed repayments are present.' : form.credit === 'Unknown' ? 'No reliable credit record is available.' : 'Select a status to see what it means.'}</p>
        </FormSection>
        <FormSection icon={<SlidersHorizontal/>} title="Property zone" subtitle="Select the area where the property is located.">
          <Segment label="Property area *" value={form.zone} onChange={v=>set('zone',v)} options={['Urban','Semi-Urban','Rural']} error={errors.zone}/>
        </FormSection>
      </div>
      <aside className="submit-card card"><div className="submit-icon"><CircleGauge/></div><h3>Ready to assess?</h3><p>This uses transparent demo rules—not a live or trained ML model.</p><div className="notice"><ShieldCheck/><span>No data leaves your browser. Results are stored locally.</span></div><button className="primary wide" disabled={loading}>{loading ? <><span className="spinner"/>Assessing…</> : <>Generate prediction <ChevronRight size={17}/></>}</button><button type="button" className="ghost wide" onClick={() => {setForm(emptyForm);setErrors({})}}><RotateCcw size={16}/>Clear form</button></aside>
    </form>
  </>
}

function Result({ app, go }: { app: Application; go:(p:Page)=>void }) {
  const approved = app.outcome === 'Approved'
  return <div className="result-wrap"><div className={`result-hero ${approved?'approved':'declined'}`}><div className="result-symbol">{approved?<Check/>:<X/>}</div><span className="eyebrow">DEMO PREDICTION RESULT</span><h1>{app.outcome}</h1><p>{approved ? 'The application meets the current demo assessment criteria.' : 'The application does not meet the current demo assessment criteria.'}</p><div className="score-line"><span style={{width:`${app.score}%`}}/></div><div className="score-meta"><strong>Demo score: {app.score}/100</strong><Badge text={`${app.risk} risk`} tone={app.risk==='Low'?'green':app.risk==='High'?'red':'amber'}/></div></div>
    <div className="result-grid"><div className="card"><CardHead title="What influenced this result" subtitle="Rule-based demo factors, not SHAP values"/><div className="factors"><Factor good={app.credit==='Good'} title="Credit context" text={`${app.credit} credit history selected`}/><Factor good={app.income > 50000} title="Household income" text={`${money(app.income)} per month`}/><Factor good={app.amount <= 25} title="Requested amount" text={`${money(app.amount*100000)} over ${app.term/12} years`}/><Factor good={app.zone !== 'Rural'} title="Property zone" text={`${app.zone} property area`}/></div></div><div className="card summary"><CardHead title="Application summary"/><Summary label="Reference" value={app.id}/><Summary label="Loan amount" value={money(app.amount*100000)}/><Summary label="Term" value={`${app.term/12} years`}/><Summary label="Property zone" value={app.zone}/></div></div>
    <div className="result-actions"><button className="secondary" onClick={()=>go('dashboard')}>Back to dashboard</button><button className="primary" onClick={()=>go('prediction')}><Plus size={17}/>Another prediction</button></div></div>
}

function HistoryPage({ apps }: { apps: Application[] }) {
  const [query,setQuery]=useState(''); const [filter,setFilter]=useState('All'); const [sort,setSort]=useState<'new'|'amount'>('new'); const [selected,setSelected]=useState<Application|null>(null); const [limit,setLimit]=useState(8)
  const rows=useMemo(()=>apps.filter(a=>(filter==='All'||a.outcome===filter)&&(a.id.toLowerCase().includes(query.toLowerCase())||a.zone.toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>sort==='amount'?b.amount-a.amount:+new Date(b.date)-+new Date(a.date)),[apps,query,filter,sort])
  return <><PageIntro eyebrow="APPLICATION RECORDS" title="Prediction history" text="Search and review demo assessments stored on this device."/>
    <div className="card table-card"><div className="table-tools"><div className="search"><Search/><input aria-label="Search applications" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search reference or zone…"/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Approved</option><option>Not approved</option></select><select value={sort} onChange={e=>setSort(e.target.value as 'new'|'amount')}><option value="new">Newest first</option><option value="amount">Highest amount</option></select></div>
      {rows.length?<><div className="table-scroll"><table><thead><tr><th>Reference</th><th>Date</th><th>Loan amount</th><th>Property</th><th>Risk</th><th>Prediction</th><th></th></tr></thead><tbody>{rows.slice(0,limit).map(a=><tr key={a.id}><td><strong>{a.id}</strong></td><td>{new Date(a.date).toLocaleDateString()}</td><td>{money(a.amount*100000)}</td><td>{a.zone}</td><td>{a.risk}</td><td><Badge outcome={a.outcome}/></td><td><button className="icon" onClick={()=>setSelected(a)} aria-label={`Open ${a.id}`}><ChevronRight/></button></td></tr>)}</tbody></table></div>{limit<rows.length&&<button className="secondary load" onClick={()=>setLimit(v=>v+8)}>Load more</button>}</>:<Empty icon={<Search/>} title="No applications found" text={apps.length?'Try adjusting your search or filter.':'Your completed demo predictions will appear here.'}/>}</div>
    {selected&&<Modal title="Application details" close={()=>setSelected(null)}><Summary label="Reference" value={selected.id}/><Summary label="Date" value={new Date(selected.date).toLocaleString()}/><Summary label="Loan amount" value={money(selected.amount*100000)}/><Summary label="Income" value={money(selected.income)}/><Summary label="Credit history" value={selected.credit}/><Summary label="Result" value={selected.outcome}/></Modal>}</>
}

function Insights({ apps }: { apps: Application[] }) {
  const approved=apps.filter(a=>a.outcome==='Approved').length; const zones=['Urban','Semi-Urban','Rural']
  return <><PageIntro eyebrow="MODEL TRANSPARENCY" title="Model insights" text="Understand the demo service and your locally stored application mix."/><div className="model-banner card"><div className="model-icon"><CircleGauge/></div><div><div className="status-line"><h3>LoanGuard deterministic demo</h3><Badge text="Demo active" tone="green"/></div><p>Client-side rules engine · No trained ML model connected</p></div><div className="model-meta"><span>Service status</span><strong><i/>Operational</strong></div></div>
    <div className="insight-grid"><div className="card chart-card"><CardHead title="Application outcomes" subtitle="Based on your local demo data"/>{apps.length?<div className="bar-chart"><Bar label="Approved" value={approved} total={apps.length}/><Bar label="Not approved" value={apps.length-approved} total={apps.length} red/></div>:<Empty icon={<BarChart3/>} title="Not enough data" text="Complete predictions to populate this chart."/ >}</div>
    <div className="card chart-card"><CardHead title="Property distribution" subtitle="Area selected across applications"/>{apps.length?<div className="bar-chart">{zones.map(z=><Bar key={z} label={z} value={apps.filter(a=>a.zone===z).length} total={apps.length}/>)}</div>:<Empty icon={<BarChart3/>} title="No distribution yet" text="Property data will appear after a prediction."/ >}</div></div>
    <div className="card transparency"><ShieldCheck/><div><h3>Built for honest prototyping</h3><p>Scores and outcomes are simulated using deterministic sample rules. They are not financial advice, model confidence, accuracy metrics, or verified lending decisions. The service boundary is ready to be replaced by a FastAPI endpoint later.</p></div></div></>
}

function SettingsPage({dark,setDark,clear}:{dark:boolean;setDark:(v:boolean)=>void;clear:()=>void}) {
  const [confirm,setConfirm]=useState(false); const [name,setName]=useState(()=>localStorage.getItem('loanguard-name')||'Arjun Sharma'); const [saved,setSaved]=useState(false)
  return <><PageIntro eyebrow="PREFERENCES" title="Settings" text="Manage your appearance, profile, and local application data."/><div className="settings-grid">
    <div className="card setting-card"><CardHead title="Appearance" subtitle="Choose how LoanGuard looks on this device"/><div className="theme-options"><button className={!dark?'selected':''} onClick={()=>setDark(false)}><Sun/><span><strong>Light</strong><small>Bright and clear</small></span>{!dark&&<Check/>}</button><button className={dark?'selected':''} onClick={()=>setDark(true)}><Moon/><span><strong>Dark</strong><small>Easy on the eyes</small></span>{dark&&<Check/>}</button></div></div>
    <div className="card setting-card"><CardHead title="Profile preferences" subtitle="Used only for the local demo experience"/><label className="field"><span>Display name</span><input value={name} onChange={e=>setName(e.target.value)}/></label><label className="field"><span>Default currency</span><select><option>Indian Rupee (INR)</option></select></label><button className="primary" onClick={()=>{localStorage.setItem('loanguard-name',name);setSaved(true);setTimeout(()=>setSaved(false),1800)}}>{saved?<><Check size={17}/>Saved</>: 'Save preferences'}</button></div>
    <div className="card setting-card danger-zone"><CardHead title="Data management" subtitle="Control records stored in this browser"/><div className="danger-row"><div><strong>Clear prediction history</strong><p>Permanently remove all local demo applications.</p></div><button className="danger" onClick={()=>setConfirm(true)}><Trash2 size={16}/>Clear history</button></div></div></div>
    {confirm&&<Modal title="Clear prediction history?" close={()=>setConfirm(false)}><p className="modal-text">This removes every locally stored prediction. This action cannot be undone.</p><div className="modal-actions"><button className="secondary" onClick={()=>setConfirm(false)}>Cancel</button><button className="danger" onClick={()=>{clear();setConfirm(false)}}><Trash2 size={16}/>Clear all</button></div></Modal>}</>
}

function Stat({icon,label,value,note,tone='blue'}:{icon:React.ReactNode;label:string;value:string;note:string;tone?:string}){return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><small>{note}</small></div></div>}
function CardHead({title,subtitle,action}:{title:string;subtitle?:string;action?:React.ReactNode}){return <div className="card-head"><div><h3>{title}</h3>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>}
function Badge({outcome,text,tone}:{outcome?:Outcome;text?:string;tone?:string}){const t=tone||(outcome==='Approved'?'green':'red');return <span className={`badge ${t}`}><i/>{text||outcome}</span>}
function Empty({icon,title,text,action}:{icon:React.ReactNode;title:string;text:string;action?:React.ReactNode}){return <div className="empty"><div>{icon}</div><h3>{title}</h3><p>{text}</p>{action}</div>}
function Step({n,title,text}:{n:string;title:string;text:string}){return <div className="step"><span>{n}</span><div><strong>{title}</strong><p>{text}</p></div></div>}
function PageIntro({eyebrow,title,text}:{eyebrow:string;title:string;text:string}){return <div className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p></div>}
function FormSection({icon,title,subtitle,children}:{icon:React.ReactNode;title:string;subtitle:string;children:React.ReactNode}){return <section className="card form-section"><div className="section-title"><div>{icon}</div><span><h3>{title}</h3><p>{subtitle}</p></span></div><div className="fields">{children}</div></section>}
function Select({label,value,onChange,options,error,display}:{label:string;value:string;onChange:(v:string)=>void;options:string[];error?:string;display?:(v:string)=>string}){return <label className={`field ${error?'has-error':''}`}><span>{label}</span><select value={value} onChange={e=>onChange(e.target.value)}><option value="">Select an option</option>{options.map(o=><option key={o} value={o}>{display?display(o):o}</option>)}</select>{error&&<small>{error}</small>}</label>}
function Input({label,value,onChange,error,placeholder,prefix,suffix}:{label:string;value:string;onChange:(v:string)=>void;error?:string;placeholder:string;prefix?:string;suffix?:string}){return <label className={`field ${error?'has-error':''}`}><span>{label}</span><div className="input-affix">{prefix&&<b>{prefix}</b>}<input type="number" min="0" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/>{suffix&&<b>{suffix}</b>}</div>{error&&<small>{error}</small>}</label>}
function Segment({label,value,onChange,options,error}:{label:string;value:string;onChange:(v:string)=>void;options:string[];error?:string}){return <fieldset className={`field segment-wrap ${error?'has-error':''}`}><legend>{label}</legend><div className="segment">{options.map(o=><button type="button" className={value===o?'selected':''} onClick={()=>onChange(o)} key={o}>{o}</button>)}</div>{error&&<small>{error}</small>}</fieldset>}
function Factor({good,title,text}:{good:boolean;title:string;text:string}){return <div className="factor"><div className={good?'good':'neutral'}>{good?<Check/>:<Clock3/>}</div><div><strong>{title}</strong><span>{text}</span></div></div>}
function Summary({label,value}:{label:string;value:string}){return <div className="summary-row"><span>{label}</span><strong>{value}</strong></div>}
function Modal({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.currentTarget===e.target)close()}}><div className="modal" role="dialog" aria-modal="true"><div className="modal-head"><h3>{title}</h3><button className="icon" onClick={close}><X/></button></div>{children}</div></div>}
function Bar({label,value,total,red}:{label:string;value:number;total:number;red?:boolean}){return <div className="bar-row"><div><span>{label}</span><strong>{value}</strong></div><div className="track"><span className={red?'red':''} style={{width:`${total?value/total*100:0}%`}}/></div></div>}
