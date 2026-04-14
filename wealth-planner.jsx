import { useState, useRef, useEffect } from "react";

const fmt  = (n) => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(n);
const fmtPct = (n) => `${Number(n).toFixed(1)}%`;

function calcFedTax(taxable) {
  const b=[[11925,.1],[48475,.12],[103350,.22],[197300,.24],[250525,.32],[626350,.35],[Infinity,.37]];
  let tax=0,prev=0;
  for(const[top,rate]of b){if(taxable<=prev)break;tax+=(Math.min(taxable,top)-prev)*rate;prev=top;}
  return tax;
}
function calcTakeHome(gross,sp,lp){
  const taxable=Math.max(0,gross-16100);
  const fed=calcFedTax(taxable),ss=Math.min(gross,184500)*.062,med=gross*.0145,st=gross*(sp/100),loc=gross*(lp/100);
  const total=fed+ss+med+st+loc;
  return{takeHome:gross-total,fed,ss,med,st,loc,total};
}
function calcPayoff(bal,pmt,rate){
  const mr=rate/100/12;
  if(pmt<=bal*mr)return{months:Infinity,totalPaid:Infinity};
  let b=bal,m=0,tp=0;
  while(b>0&&m<600){const i=b*mr;const p=Math.min(pmt-i,b);b-=p;tp+=pmt;m++;}
  return{months:m,totalPaid:tp};
}
function grow(mo,yrs,r=.08){
  const mr=r/12;if(yrs<=0)return 0;
  return mo*((Math.pow(1+mr,yrs*12)-1)/mr)*(1+mr);
}

const CITIES=[
  {label:"Indianapolis, IN",state:3.0,local:1.62},
  {label:"Cincinnati, OH",state:2.5,local:1.8},
  {label:"Grand Rapids, MI",state:4.25,local:1.5},
  {label:"Columbus, OH",state:2.5,local:2.5},
  {label:"Chicago, IL",state:4.95,local:0},
  {label:"Nashville, TN",state:0,local:0},
  {label:"Dallas, TX",state:0,local:0},
  {label:"Atlanta, GA",state:5.39,local:0},
  {label:"Charlotte, NC",state:4.5,local:0},
  {label:"Custom",state:0,local:0},
];

const TABS=["Dashboard","Take-Home","Budget","Debt Payoff","House Hack","Wealth Builder","Afford It","AI Advisor"];
const ICONS={"Dashboard":"◈","Take-Home":"$","Budget":"⊞","Debt Payoff":"↓","House Hack":"⌂","Wealth Builder":"◎","Afford It":"◆","AI Advisor":"✦"};

const PRESETS=[
  {name:"Rolex Submariner",price:10500,icon:"⌚",category:"Luxury"},
  {name:"Tesla Model 3",price:42000,icon:"🚗",category:"Vehicle"},
  {name:"Europe Vacation",price:8000,icon:"✈️",category:"Travel"},
  {name:"Louis Vuitton Bag",price:3500,icon:"👜",category:"Luxury"},
  {name:"MacBook Pro M4",price:2500,icon:"💻",category:"Tech"},
  {name:"Golf Simulator Bay",price:50000,icon:"⛳",category:"Business"},
  {name:"PS5 + Setup",price:1200,icon:"🎮",category:"Entertainment"},
  {name:"Custom Item",price:0,icon:"✏️",category:"Custom"},
];

const AI_SUGGESTED=["What should I prioritize right now?","How do I reach financial freedom?","Should I pay off loans or invest?","When can I afford to buy a house?","How much will I have at retirement?","What side income should I start?","How do I improve my credit score?","Explain my tax situation"];

const C={bg:"#070b12",panel:"#0d1625",border:"#1a3050",gold:"#c9a84c",green:"#4db86a",red:"#e05a5a",blue:"#5a9aba",text:"#ddd0b8",muted:"#6a8aaa",dim:"#3a5070"};

function Panel({children,style={}}){return <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:12,padding:16,...style}}>{children}</div>;}
function SectionHeader({children}){return(<div style={{marginBottom:16}}><div style={{fontSize:15,color:C.gold,letterSpacing:2,fontWeight:"bold"}}>{String(children).toUpperCase()}</div><div style={{height:1,background:`linear-gradient(90deg,${C.gold},transparent)`,marginTop:5}}/></div>);}
function MetricCard({label,value,sub,color}){return(<div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:10,padding:"14px 12px"}}><div style={{fontSize:10,color:C.muted,letterSpacing:1.5,marginBottom:4}}>{String(label).toUpperCase()}</div><div style={{fontSize:22,color:color||C.text,fontWeight:"bold",lineHeight:1}}>{value}</div>{sub&&<div style={{fontSize:10,color:C.muted,marginTop:4}}>{sub}</div>}</div>);}
function InputField({label,value,onChange,prefix,suffix,step=1,disabled}){return(<div><label style={{fontSize:10,color:C.muted,letterSpacing:1.5,display:"block",marginBottom:4}}>{String(label).toUpperCase()}</label><div style={{display:"flex",alignItems:"center",background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,overflow:"hidden"}}>{prefix&&<span style={{padding:"0 8px",color:C.muted,fontSize:12}}>{prefix}</span>}<input type="number" value={value} step={step} disabled={disabled} onChange={e=>!disabled&&onChange(Number(e.target.value))} style={{flex:1,background:"none",border:"none",outline:"none",color:disabled?C.dim:C.text,fontSize:14,padding:"8px 4px",fontFamily:"Georgia,serif",cursor:disabled?"not-allowed":"text"}}/>{suffix&&<span style={{padding:"0 8px",color:C.muted,fontSize:12}}>{suffix}</span>}</div></div>);}
function Row({label,val,color,bold}){return(<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:`1px solid ${C.border}`}}><span style={{fontSize:13,color:bold?C.text:C.muted,fontWeight:bold?"bold":"normal"}}>{label}</span><span style={{fontSize:13,color:color||C.gold,fontWeight:bold?"bold":"normal"}}>{typeof val==="number"?(val<0?`-${fmt(Math.abs(val))}`:fmt(val)):val}</span></div>);}

export default function App(){
  const[tab,setTab]=useState("Dashboard");
  const[salary,setSalary]=useState(92000);
  const[bonus,setBonus]=useState(8000);
  const[cityIdx,setCityIdx]=useState(2);
  const[customState,setCustomState]=useState(4);
  const[customLocal,setCustomLocal]=useState(1);
  const[age,setAge]=useState(22);
  const[creditScore,setCreditScore]=useState(760);
  const[profitSharing,setProfitSharing]=useState(15);
  const[loans,setLoans]=useState(200000);
  const[loanRate,setLoanRate]=useState(6.5);
  const[employerLoan,setEmployerLoan]=useState(100);
  const[extraLoanPmt,setExtraLoanPmt]=useState(0);
  const baseLoanPmt=1500;
  const[rent,setRent]=useState(1500);
  const[utilities,setUtilities]=useState(150);
  const[car,setCar]=useState(400);
  const[groceries,setGroceries]=useState(300);
  const[gas,setGas]=useState(150);
  const[entertainment,setEntertainment]=useState(300);
  const[misc,setMisc]=useState(200);
  const[rothContrib,setRothContrib]=useState(583);
  const[duplexPrice,setDuplexPrice]=useState(250000);
  const[rentalIncome,setRentalIncome]=useState(1100);
  const[mortgageRate,setMortgageRate]=useState(7.0);
  const[presetIdx,setPresetIdx]=useState(0);
  const[customItemName,setCustomItemName]=useState("");
  const[customItemPrice,setCustomItemPrice]=useState(5000);
  const[affordPlan,setAffordPlan]=useState(null);
  const[affordLoading,setAffordLoading]=useState(false);
  const[messages,setMessages]=useState([]);
  const[input,setInput]=useState("");
  const[aiLoading,setAiLoading]=useState(false);
  const chatEndRef=useRef(null);

  const city=CITIES[cityIdx];
  const sp=cityIdx===CITIES.length-1?customState:city.state;
  const lp=cityIdx===CITIES.length-1?customLocal:city.local;
  const gross=salary+bonus;
  const taxes=calcTakeHome(gross,sp,lp);
  const monthly=taxes.takeHome/12;
  const totalLoanPmt=baseLoanPmt+employerLoan+extraLoanPmt;
  const fixedExp=rent+utilities+car+totalLoanPmt+rothContrib;
  const varExp=groceries+gas+entertainment+misc;
  const totalExp=fixedExp+varExp;
  const leftover=monthly-totalExp;
  const payoffCur=calcPayoff(loans,totalLoanPmt,loanRate);
  const payoffAggr=calcPayoff(loans,totalLoanPmt+Math.max(0,leftover),loanRate);
  const profitAmt=(salary*profitSharing)/100;
  const downPct=creditScore>=740?.05:.035;
  const downPmt=duplexPrice*downPct;
  const closing=duplexPrice*.03;
  const cashNeeded=downPmt+closing;
  const loanA=duplexPrice-downPmt;
  const mRate=mortgageRate/100/12;
  const mtg=(loanA*mRate*Math.pow(1+mRate,360))/(Math.pow(1+mRate,360)-1);
  const netHousing=mtg-rentalIncome;
  const houseSave=rent-netHousing;
  const rothAt65=grow(rothContrib,65-age);
  const psAt65=grow(profitAmt/12,65-age);

  const scoreItems=[
    {label:"Emergency Fund",done:leftover>500},
    {label:"Roth IRA Contributing",done:rothContrib>=583},
    {label:"Student Loan Plan",done:totalLoanPmt>=1500},
    {label:"Housing Optimized",done:rent<=1800},
    {label:"Budget Balanced",done:leftover>=0},
  ];
  const score=scoreItems.filter(s=>s.done).length;

  const isCustom=presetIdx===PRESETS.length-1;
  const itemName=isCustom?(customItemName||"Custom Item"):PRESETS[presetIdx].name;
  const itemPrice=isCustom?customItemPrice:PRESETS[presetIdx].price;
  const itemIcon=PRESETS[presetIdx].icon;

  const buildCtx=()=>`
USER PROFILE: Age ${age}, ${city.label}, Salary ${fmt(salary)}, Bonus ${fmt(bonus)}, Take-home ${fmt(monthly)}/mo, Leftover ${fmt(leftover)}/mo
LOANS: ${fmt(loans)} at ${loanRate}% | Payoff ${payoffCur.months===Infinity?"never":Math.ceil(payoffCur.months/12)+" yrs"} | Monthly interest ${fmt(loans*(loanRate/100/12))}
RETIREMENT at 65: ${fmt(Math.round(rothAt65+psAt65))} | Credit: ${creditScore} | Freedom #: ${fmt(totalExp*12*25)}
`.trim();

  // ── Afford It Plan ────────────────────────────────────────────────────────
  const generatePlan=async()=>{
    setAffordLoading(true);
    setAffordPlan(null);
    const prompt=`You are a financial coach. The user wants to buy: ${itemName} (costs ${fmt(itemPrice)}).

Their finances:
- Monthly take-home: ${fmt(monthly)}
- Monthly leftover after all expenses: ${fmt(leftover)}
- Annual bonus (after tax ~75%): ${fmt(Math.round(bonus*.75))}
- Student loan balance: ${fmt(loans)} at ${loanRate}%
- Credit score: ${creditScore}
- Age: ${age}

IMPORTANT RULE: Do NOT say they can't afford it. ALWAYS give a positive, actionable plan to make it happen.

Create a personalized step-by-step plan. Return ONLY valid JSON (no markdown, no backticks):
{
  "headline": "motivating 8-word headline showing they CAN do this",
  "timeframe": "X months" or "X weeks" for realistic fastest timeline,
  "totalSaved": number showing how much they'll have saved,
  "steps": [
    {"num":1,"title":"step title","action":"2-3 sentences of specific actionable advice using their real dollar amounts","timeline":"Week 1" or "Month 1" etc,"amount": dollar amount relevant to this step},
    {"num":2,...},
    {"num":3,...},
    {"num":4,...},
    {"num":5,...},
    {"num":6,...}
  ],
  "fastestPath": "the single fastest way to get this item based on their situation",
  "proTip": "one smart insider tip about this specific purchase (warranty, timing, pre-owned, financing, etc)",
  "funFact": "one motivating fact: e.g. at your income this is only X% of your monthly pay",
  "motivation": "one punchy closing sentence of encouragement"
}`;

    try{
      const res=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1200,messages:[{role:"user",content:prompt}]}),
      });
      const data=await res.json();
      const text=data.content?.find(b=>b.type==="text")?.text||"{}";
      const clean=text.replace(/```json|```/g,"").trim();
      setAffordPlan(JSON.parse(clean));
    }catch{
      const mo=leftover>0?Math.ceil(itemPrice/(leftover*.25)):24;
      setAffordPlan({
        headline:`Here's exactly how you afford the ${itemName}`,
        timeframe:`${mo} months`,
        totalSaved:itemPrice,
        steps:[
          {num:1,title:"Set your savings target today",action:`The ${itemName} costs ${fmt(itemPrice)}. With ${fmt(leftover)}/mo leftover, allocate 25% (${fmt(Math.round(leftover*.25))}) specifically to this goal starting this month.`,timeline:"This week",amount:Math.round(leftover*.25)},
          {num:2,title:"Open a dedicated high-yield savings account",action:"Create a separate savings account just for this purchase at a bank offering 4-5% APY. Keeping it separate makes the goal feel real and stops accidental spending.",timeline:"Week 1",amount:0},
          {num:3,title:"Automate your monthly contribution",action:`Set up an automatic transfer of ${fmt(Math.round(leftover*.25))} on your payday. Automation removes willpower from the equation entirely.`,timeline:"Week 1",amount:Math.round(leftover*.25)},
          {num:4,title:"Deploy your annual bonus strategically",action:`When your ${fmt(bonus)} bonus arrives, put 25% after tax (~${fmt(Math.round(bonus*.75*.25))}) directly into this goal. One bonus payment cuts your timeline significantly.`,timeline:"Bonus month",amount:Math.round(bonus*.75*.25)},
          {num:5,title:"Find one expense to cut temporarily",action:`Trim ${fmt(100)} from entertainment or dining for a few months. Even small cuts accelerate your timeline meaningfully when stacked with your other savings.`,timeline:"Month 2",amount:100},
          {num:6,title:"Make the purchase — guilt free",action:`At your savings pace you'll hit ${fmt(itemPrice)} in about ${mo} months. When you get there, buy it without guilt. You planned for it, you earned it.`,timeline:`Month ${mo}`,amount:itemPrice},
        ],
        fastestPath:`Put your entire ${fmt(Math.round(bonus*.75))} after-tax bonus toward it plus save aggressively for a few months.`,
        proTip:"Consider buying certified pre-owned — you can often get 20-30% off with the same quality, then sell later at a similar price.",
        funFact:`At your income, ${fmt(itemPrice)} is only ${fmtPct((itemPrice/(monthly*12))*100)} of your annual take-home pay.`,
        motivation:"Every goal you plan for is one you'll actually reach — you've got this.",
      });
    }
    setAffordLoading(false);
  };

  // ── AI Chat ────────────────────────────────────────────────────────────────
  useEffect(()=>{chatEndRef.current?.scrollIntoView({behavior:"smooth"});},[messages]);

  const sendMessage=async(text)=>{
    const userText=(text||input).trim();
    if(!userText||aiLoading)return;
    setInput("");
    const newMsgs=[...messages,{role:"user",content:userText}];
    setMessages(newMsgs);
    setAiLoading(true);
    const sys=`You are a personal financial advisor and wealth coach inside the Wealth Architect app for college students and young professionals. You have complete real-time access to this user's financial profile. Give specific, personalized, actionable advice using their actual numbers. Be encouraging but honest. Be direct. Simple language. Under 300 words. Reference their real numbers. End with one clear action they can take today.

When discussing financial freedom, use 4% rule: freedom = 25x annual expenses = ${fmt(totalExp*12*25)} for this user.

${buildCtx()}`;
    try{
      const res=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:sys,messages:newMsgs.map(m=>({role:m.role,content:m.content}))}),
      });
      const data=await res.json();
      const reply=data.content?.find(b=>b.type==="text")?.text||"Sorry, try again.";
      setMessages(prev=>[...prev,{role:"assistant",content:reply}]);
    }catch{
      setMessages(prev=>[...prev,{role:"assistant",content:"Connection error. Please try again."}]);
    }
    setAiLoading(false);
  };

  const handleKey=(e)=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}};
  const sel={width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,color:C.text,padding:"8px 10px",fontSize:13,fontFamily:"Georgia,serif",marginTop:4,outline:"none"};

  return(
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:"Georgia,serif",color:C.text}}>

      {/* Header */}
      <div style={{background:"linear-gradient(90deg,#0d1a2e,#0a1525)",borderBottom:`1px solid ${C.border}`,padding:"18px 20px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <div style={{fontSize:20,fontWeight:"bold",letterSpacing:2,color:C.gold}}>WEALTH ARCHITECT</div>
          <div style={{fontSize:10,color:C.muted,letterSpacing:3,marginTop:2}}>FINANCIAL FREEDOM PLANNER</div>
        </div>
        <div style={{background:"#0a1f10",border:"1px solid #2a6a3a",borderRadius:8,padding:"8px 14px",textAlign:"center"}}>
          <div style={{fontSize:10,color:"#4a9a5a",letterSpacing:2}}>WEALTH SCORE</div>
          <div style={{fontSize:26,fontWeight:"bold",color:C.green,lineHeight:1}}>{score}/5</div>
        </div>
      </div>

      {/* Nav */}
      <div style={{display:"flex",overflowX:"auto",background:"#050a10",borderBottom:`1px solid ${C.border}`,padding:"0 6px"}}>
        {TABS.map(t=>(
          <button key={t} onClick={()=>setTab(t)} style={{background:"none",border:"none",borderBottom:tab===t?`2px solid ${C.gold}`:"2px solid transparent",color:tab===t?C.gold:C.muted,padding:"11px 13px",fontSize:11,letterSpacing:1.5,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"Georgia,serif",transition:"color 0.2s"}}>
            {ICONS[t]} {t.toUpperCase()}
          </button>
        ))}
      </div>

      <div style={{padding:"18px 14px",maxWidth:820,margin:"0 auto"}}>

        {/* ══ DASHBOARD ══ */}
        {tab==="Dashboard"&&(
          <div>
            <SectionHeader>Your Financial Snapshot</SectionHeader>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
              <MetricCard label="Monthly Take-Home" value={fmt(monthly)} sub="after all taxes" color={C.gold}/>
              <MetricCard label="Monthly Leftover" value={fmt(leftover)} sub="after expenses" color={leftover>=0?C.green:C.red}/>
              <MetricCard label="Total Compensation" value={fmt(gross+profitAmt+employerLoan*12)} sub="salary+bonus+perks" color={C.blue}/>
              <MetricCard label="Loan Payoff" value={payoffCur.months===Infinity?"∞":`${Math.ceil(payoffCur.months/12)} yrs`} sub="at current payment" color="#ba7a5a"/>
            </div>
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>WEALTH SCORE CHECKLIST</div>
              {scoreItems.map(item=>(
                <div key={item.label} style={{display:"flex",alignItems:"center",gap:10,marginBottom:7}}>
                  <div style={{width:20,height:20,borderRadius:"50%",background:item.done?"#1a4a2a":"#2a1212",border:`1px solid ${item.done?"#5aba6a":"#7a2a2a"}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:item.done?C.green:C.red,flexShrink:0}}>{item.done?"✓":"×"}</div>
                  <span style={{fontSize:13,color:item.done?"#c8d8c8":"#6a7a6a"}}>{item.label}</span>
                </div>
              ))}
            </Panel>
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>QUICK SETUP</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <InputField label="Salary" value={salary} onChange={setSalary} prefix="$"/>
                <InputField label="Bonus" value={bonus} onChange={setBonus} prefix="$"/>
                <InputField label="Age" value={age} onChange={setAge}/>
                <InputField label="Credit Score" value={creditScore} onChange={setCreditScore}/>
              </div>
              <div style={{marginTop:10}}>
                <label style={{fontSize:10,color:C.muted,letterSpacing:1}}>CITY</label>
                <select value={cityIdx} onChange={e=>setCityIdx(Number(e.target.value))} style={sel}>
                  {CITIES.map((c,i)=><option key={i} value={i}>{c.label}</option>)}
                </select>
              </div>
            </Panel>
            <Panel style={{background:"#070f09",border:`1px solid #1a4a2a`}}>
              <div style={{fontSize:11,color:"#4a9a5a",letterSpacing:2,marginBottom:8}}>✦ YOUR FINANCIAL FREEDOM NUMBER</div>
              <div style={{fontSize:12,color:"#6a9a7a",marginBottom:10}}>Financial freedom = 25× annual expenses. When your investments hit this, you never have to work again.</div>
              <Row label="Annual expenses" val={totalExp*12} color={C.muted}/>
              <Row label="Freedom number (25×)" val={totalExp*12*25} color={C.green} bold/>
              <Row label="Projected wealth at 65" val={Math.round(rothAt65+psAt65)} color={C.blue}/>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:12}}>
                <button onClick={()=>setTab("AI Advisor")} style={{background:"#142a1c",border:`1px solid #3a7a4a`,borderRadius:8,color:C.green,padding:10,fontSize:11,letterSpacing:1.5,cursor:"pointer",fontFamily:"Georgia,serif"}}>✦ ASK AI ADVISOR</button>
                <button onClick={()=>setTab("Afford It")} style={{background:"#1a1a0a",border:`1px solid #6a6a1a`,borderRadius:8,color:C.gold,padding:10,fontSize:11,letterSpacing:1.5,cursor:"pointer",fontFamily:"Georgia,serif"}}>◆ AFFORD ANYTHING</button>
              </div>
            </Panel>
          </div>
        )}

        {/* ══ TAKE-HOME ══ */}
        {tab==="Take-Home"&&(
          <div>
            <SectionHeader>Take-Home Pay Calculator</SectionHeader>
            <Panel style={{marginBottom:14}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
                <InputField label="Base Salary" value={salary} onChange={setSalary} prefix="$"/>
                <InputField label="Annual Bonus" value={bonus} onChange={setBonus} prefix="$"/>
              </div>
              <label style={{fontSize:10,color:C.muted,letterSpacing:1}}>CITY / STATE</label>
              <select value={cityIdx} onChange={e=>setCityIdx(Number(e.target.value))} style={sel}>
                {CITIES.map((c,i)=><option key={i} value={i}>{c.label}</option>)}
              </select>
              {cityIdx===CITIES.length-1&&(
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:10}}>
                  <InputField label="State Tax %" value={customState} onChange={setCustomState} suffix="%" step={0.1}/>
                  <InputField label="Local Tax %" value={customLocal} onChange={setCustomLocal} suffix="%" step={0.1}/>
                </div>
              )}
            </Panel>
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>ANNUAL TAX BREAKDOWN</div>
              <Row label="Gross Income" val={gross} color={C.gold} bold/>
              <Row label="Federal Income Tax" val={-taxes.fed} color={C.red}/>
              <Row label="Social Security (6.2%)" val={-taxes.ss} color="#e07a5a"/>
              <Row label="Medicare (1.45%)" val={-taxes.med} color="#e09a5a"/>
              <Row label={`State Tax (${sp}%)`} val={-taxes.st} color="#e0ba5a"/>
              <Row label={`Local Tax (${lp}%)`} val={-taxes.loc} color="#c0ba5a"/>
              <Row label="Total Taxes" val={-taxes.total} color={C.red} bold/>
              <Row label="Annual Take-Home" val={taxes.takeHome} color={C.green} bold/>
            </Panel>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:14}}>
              <MetricCard label="Monthly" value={fmt(monthly)} color={C.green}/>
              <MetricCard label="Bi-Weekly" value={fmt(taxes.takeHome/26)} color={C.blue}/>
              <MetricCard label="Effective Rate" value={fmtPct((taxes.total/gross)*100)} color={C.gold}/>
            </div>
            <Panel style={{background:"#070f07",border:`1px solid #1a3a1a`}}>
              <div style={{fontSize:11,color:"#4a8a3a",letterSpacing:2,marginBottom:8}}>💡 TAX REDUCTION OPPORTUNITIES</div>
              {[{label:"Max 401(k) ($23,500)",amt:23500},{label:"Max HSA ($4,300)",amt:4300},{label:"Max IRA ($7,000)",amt:7000}].map(item=>{
                const base=calcFedTax(Math.max(0,gross-16100));
                const after=calcFedTax(Math.max(0,gross-16100-item.amt));
                return(<div key={item.label} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid #1a2a1a`}}><span style={{fontSize:12,color:"#8aaa8a"}}>{item.label}</span><span style={{fontSize:12,color:C.green}}>Save ~{fmt(Math.round(base-after))}/yr</span></div>);
              })}
            </Panel>
          </div>
        )}

        {/* ══ BUDGET ══ */}
        {tab==="Budget"&&(
          <div>
            <SectionHeader>Monthly Budget Planner</SectionHeader>
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>FIXED EXPENSES</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <InputField label="Rent" value={rent} onChange={setRent} prefix="$"/>
                <InputField label="Utilities/Internet" value={utilities} onChange={setUtilities} prefix="$"/>
                <InputField label="Car/Insurance" value={car} onChange={setCar} prefix="$"/>
                <InputField label="Student Loan Base" value={baseLoanPmt} onChange={()=>{}} prefix="$" disabled/>
                <InputField label="Employer Loan Help" value={employerLoan} onChange={setEmployerLoan} prefix="$"/>
                <InputField label="Roth IRA/mo" value={rothContrib} onChange={setRothContrib} prefix="$"/>
              </div>
            </Panel>
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>VARIABLE EXPENSES</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <InputField label="Groceries" value={groceries} onChange={setGroceries} prefix="$"/>
                <InputField label="Gas/Transport" value={gas} onChange={setGas} prefix="$"/>
                <InputField label="Entertainment" value={entertainment} onChange={setEntertainment} prefix="$"/>
                <InputField label="Miscellaneous" value={misc} onChange={setMisc} prefix="$"/>
              </div>
            </Panel>
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>MONTHLY SUMMARY</div>
              <Row label="Monthly Take-Home" val={monthly} color={C.gold} bold/>
              <Row label="Fixed Expenses" val={-fixedExp} color={C.red}/>
              <Row label="Variable Expenses" val={-varExp} color="#e09a5a"/>
              <Row label="Leftover" val={leftover} color={leftover>=0?C.green:C.red} bold/>
            </Panel>
            <Panel>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>SPENDING BREAKDOWN</div>
              {[{l:"Housing",v:rent,c:C.blue},{l:"Student Loans",v:totalLoanPmt,c:C.red},{l:"Roth IRA",v:rothContrib,c:C.green},{l:"Food",v:groceries,c:C.gold},{l:"Transportation",v:car+gas,c:"#ba7a5a"},{l:"Lifestyle",v:entertainment+misc,c:"#9a7aba"}].map(item=>(
                <div key={item.l} style={{marginBottom:9}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                    <span style={{fontSize:11,color:C.muted}}>{item.l}</span>
                    <span style={{fontSize:11,color:item.c}}>{fmt(item.v)}</span>
                  </div>
                  <div style={{background:"#1a2a3a",borderRadius:4,height:6,overflow:"hidden"}}>
                    <div style={{width:`${Math.min(100,(item.v/monthly)*100)}%`,height:"100%",background:item.c,borderRadius:4,transition:"width 0.4s"}}/>
                  </div>
                </div>
              ))}
            </Panel>
          </div>
        )}

        {/* ══ DEBT PAYOFF ══ */}
        {tab==="Debt Payoff"&&(
          <div>
            <SectionHeader>Student Loan Payoff Planner</SectionHeader>
            <Panel style={{marginBottom:14}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <InputField label="Loan Balance" value={loans} onChange={setLoans} prefix="$"/>
                <InputField label="Interest Rate" value={loanRate} onChange={setLoanRate} suffix="%" step={0.1}/>
                <InputField label="Base Payment" value={baseLoanPmt} onChange={()=>{}} prefix="$" disabled/>
                <InputField label="Employer Help" value={employerLoan} onChange={setEmployerLoan} prefix="$"/>
                <InputField label="Extra Payment" value={extraLoanPmt} onChange={setExtraLoanPmt} prefix="$"/>
              </div>
            </Panel>
            <div style={{background:"#180808",border:`1px solid #4a1a1a`,borderRadius:10,padding:14,marginBottom:14}}>
              <div style={{fontSize:11,color:"#9a4a4a",letterSpacing:2,marginBottom:5}}>⚠ MONTHLY INTEREST ACCRUING</div>
              <div style={{fontSize:30,color:C.red,fontWeight:"bold"}}>{fmt(loans*(loanRate/100/12))}</div>
              <div style={{fontSize:12,color:"#8a5a5a",marginTop:3}}>every single month — fight this aggressively</div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
              <Panel>
                <div style={{fontSize:11,color:C.muted,letterSpacing:1,marginBottom:5}}>CURRENT PLAN</div>
                <div style={{fontSize:11,color:C.dim}}>{fmt(totalLoanPmt)}/mo</div>
                <div style={{fontSize:26,color:C.gold,fontWeight:"bold"}}>{payoffCur.months===Infinity?"∞":`${Math.ceil(payoffCur.months/12)} yrs`}</div>
                <div style={{fontSize:11,color:C.muted,marginTop:3}}>{payoffCur.totalPaid===Infinity?"Underpaying — balance growing!":fmt(payoffCur.totalPaid-loans)+" interest"}</div>
              </Panel>
              <Panel style={{border:`1px solid #2a5a1a`}}>
                <div style={{fontSize:11,color:"#4a8a3a",letterSpacing:1,marginBottom:5}}>ALL-IN AGGRESSIVE</div>
                <div style={{fontSize:11,color:C.dim}}>{fmt(totalLoanPmt+Math.max(0,leftover))}/mo</div>
                <div style={{fontSize:26,color:C.green,fontWeight:"bold"}}>{payoffAggr.months===Infinity?"∞":`${Math.ceil(payoffAggr.months/12)} yrs`}</div>
                <div style={{fontSize:11,color:C.muted,marginTop:3}}>{payoffAggr.totalPaid===Infinity?"—":fmt(payoffAggr.totalPaid-loans)+" interest"}</div>
              </Panel>
            </div>
            <Panel>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>PLAN COMPARISON</div>
              {[{plan:"IDR Minimum",pmt:700},{plan:"Your Plan",pmt:totalLoanPmt},{plan:"Aggressive",pmt:totalLoanPmt+Math.max(0,leftover)},{plan:"Standard 10yr",pmt:2271}].map(row=>{
                const r=calcPayoff(loans,row.pmt,loanRate);
                return(<div key={row.plan} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:`1px solid ${C.border}`}}><div><div style={{fontSize:13,color:C.text}}>{row.plan}</div><div style={{fontSize:11,color:C.muted}}>{fmt(row.pmt)}/mo</div></div><div style={{textAlign:"right"}}><div style={{fontSize:13,color:C.gold}}>{r.months===Infinity?"Never":`${Math.ceil(r.months/12)} yrs`}</div><div style={{fontSize:11,color:C.muted}}>{r.totalPaid===Infinity?"∞ interest":fmt(r.totalPaid-loans)+" interest"}</div></div></div>);
              })}
            </Panel>
          </div>
        )}

        {/* ══ HOUSE HACK ══ */}
        {tab==="House Hack"&&(
          <div>
            <SectionHeader>House Hacking Planner</SectionHeader>
            <Panel style={{marginBottom:14}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <InputField label="Property Price" value={duplexPrice} onChange={setDuplexPrice} prefix="$"/>
                <InputField label="Rental Income" value={rentalIncome} onChange={setRentalIncome} prefix="$"/>
                <InputField label="Mortgage Rate" value={mortgageRate} onChange={setMortgageRate} suffix="%" step={0.1}/>
                <InputField label="Credit Score" value={creditScore} onChange={setCreditScore}/>
              </div>
            </Panel>
            <Panel style={{background:"#070f09",border:`1px solid #1a4a1a`,marginBottom:14}}>
              <div style={{fontSize:11,color:"#4a8a3a",letterSpacing:2,marginBottom:10}}>PURCHASE BREAKDOWN</div>
              <Row label={`Down Payment (${(downPct*100).toFixed(1)}% — ${creditScore>=740?"Conventional":"FHA"})`} val={downPmt} color={C.gold}/>
              <Row label="Closing Costs (~3%)" val={closing} color="#e09a5a"/>
              <Row label="Total Cash Needed" val={cashNeeded} color={C.green} bold/>
            </Panel>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
              <MetricCard label="Monthly Mortgage" value={fmt(mtg)} color={C.red}/>
              <MetricCard label="Rental Income" value={fmt(rentalIncome)} color={C.green}/>
              <MetricCard label="Your Net Cost" value={fmt(Math.max(0,netHousing))} sub="vs renting" color={C.gold}/>
              <MetricCard label="Monthly Savings" value={fmt(houseSave)} color={houseSave>0?C.green:C.red}/>
            </div>
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>HOUSE HACK LOAN IMPACT</div>
              {[{label:"Current loan payment",val:totalLoanPmt},{label:"Extra from housing savings",val:Math.max(0,houseSave)},{label:"Total toward loans",val:totalLoanPmt+Math.max(0,houseSave),bold:true,color:C.green}].map(row=>{
                const r=row.bold?calcPayoff(loans,row.val,loanRate):null;
                return(<div key={row.label} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:`1px solid ${C.border}`}}><span style={{fontSize:12,color:row.bold?C.text:C.muted,fontWeight:row.bold?"bold":"normal"}}>{row.label}</span><div style={{textAlign:"right"}}><span style={{fontSize:13,color:row.color||C.gold,fontWeight:row.bold?"bold":"normal"}}>{fmt(row.val)}/mo</span>{r&&r.months!==Infinity&&<div style={{fontSize:11,color:C.green}}>Payoff in {Math.ceil(r.months/12)} yrs</div>}</div></div>);
              })}
            </Panel>
            <Panel>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:8}}>SAVINGS TIMELINE</div>
              <div style={{fontSize:12,color:C.muted,marginBottom:6}}>Saving {fmt(Math.max(0,leftover))}/mo → {fmt(cashNeeded)} needed</div>
              <div style={{background:"#1a2a3a",borderRadius:6,height:10,overflow:"hidden",marginBottom:6}}>
                <div style={{width:`${Math.min(100,(Math.max(0,leftover)*18/cashNeeded)*100)}%`,height:"100%",background:`linear-gradient(90deg,#2a6a3a,${C.green})`,borderRadius:6}}/>
              </div>
              <div style={{fontSize:12,color:C.green}}>Est. {leftover>0?`${Math.ceil(cashNeeded/leftover)} months`:"—"} to save enough</div>
            </Panel>
          </div>
        )}

        {/* ══ WEALTH BUILDER ══ */}
        {tab==="Wealth Builder"&&(
          <div>
            <SectionHeader>Long-Term Wealth Projections</SectionHeader>
            <Panel style={{marginBottom:14}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <InputField label="Your Age" value={age} onChange={setAge}/>
                <InputField label="Roth IRA Monthly" value={rothContrib} onChange={setRothContrib} prefix="$"/>
                <InputField label="Profit Sharing %" value={profitSharing} onChange={setProfitSharing} suffix="%" step={1}/>
              </div>
            </Panel>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
              <MetricCard label="Profit Sharing/yr" value={fmt(profitAmt)} sub={`${profitSharing}% of salary`} color={C.blue}/>
              <MetricCard label="True Total Comp" value={fmt(gross+profitAmt+employerLoan*12)} sub="all-in value" color={C.gold}/>
            </div>
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>PROJECTED RETIREMENT WEALTH (AT 65)</div>
              {[{label:"Roth IRA (tax-free)",val:Math.round(rothAt65),color:C.green,desc:`${fmt(rothContrib)}/mo at 8%`},{label:"Profit Sharing",val:Math.round(psAt65),color:C.blue,desc:`${fmt(profitAmt/12)}/mo at 8%`},{label:"Combined Total",val:Math.round(rothAt65+psAt65),color:C.gold,desc:"Total retirement projection",bold:true}].map(row=>(
                <div key={row.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:`1px solid ${C.border}`}}><div><div style={{fontSize:13,color:row.bold?C.text:"#c8d8e8",fontWeight:row.bold?"bold":"normal"}}>{row.label}</div><div style={{fontSize:11,color:C.muted}}>{row.desc}</div></div><div style={{fontSize:row.bold?20:16,color:row.color,fontWeight:row.bold?"bold":"normal"}}>{fmt(row.val)}</div></div>
              ))}
            </Panel>
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>ROTH IRA GROWTH MILESTONES</div>
              {[5,10,20,30,65-age].filter((v,i,a)=>a.indexOf(v)===i&&v>0).map(yrs=>(
                <div key={yrs} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${C.border}`}}><span style={{fontSize:12,color:C.muted}}>In {yrs} years (age {age+yrs})</span><span style={{fontSize:12,color:C.green}}>{fmt(Math.round(grow(rothContrib,yrs)))}</span></div>
              ))}
            </Panel>
            <Panel style={{background:"#070f09",border:`1px solid #1a4a1a`}}>
              <div style={{fontSize:11,color:"#4a8a3a",letterSpacing:2,marginBottom:10}}>💡 PRIORITY ORDER TO FINANCIAL FREEDOM</div>
              {[{s:"1",a:"Build $9,000 emergency fund",t:"Months 1–6"},{s:"2",a:"Attack student loans aggressively",t:"Years 1–7"},{s:"3",a:"Roth IRA ($7,000/yr max)",t:"Start now"},{s:"4",a:"House hack — buy duplex",t:"Year 1–2"},{s:"5",a:"Revisit 401k contributions",t:"After loans"},{s:"6",a:"Build side income / business",t:"Year 3+"}].map(item=>(
                <div key={item.s} style={{display:"flex",gap:10,alignItems:"flex-start",marginBottom:8}}><div style={{width:22,height:22,borderRadius:"50%",background:"#1a4a2a",border:`1px solid #3a8a4a`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:C.green,flexShrink:0}}>{item.s}</div><div><div style={{fontSize:13,color:"#c8d8c8"}}>{item.a}</div><div style={{fontSize:11,color:"#4a7a4a"}}>{item.t}</div></div></div>
              ))}
            </Panel>
          </div>
        )}

        {/* ══ AFFORD IT ══ */}
        {tab==="Afford It"&&(
          <div>
            <SectionHeader>Afford Anything Planner</SectionHeader>

            {/* Philosophy banner */}
            <div style={{background:"linear-gradient(135deg,#1a1a08,#12120a)",border:`1px solid #5a5a1a`,borderRadius:12,padding:16,marginBottom:14}}>
              <div style={{fontSize:11,color:"#aaaa4a",letterSpacing:2,marginBottom:6}}>◆ THE WEALTH ARCHITECT PHILOSOPHY</div>
              <div style={{fontSize:13,color:"#c8c878",lineHeight:1.7}}>We don't say <span style={{color:C.red,fontStyle:"italic"}}>"you can't afford it."</span> We build you a <span style={{color:C.green,fontWeight:"bold"}}>step-by-step plan to make it happen.</span> Every purchase is achievable with the right strategy and timeline.</div>
            </div>

            {/* Item selector */}
            <Panel style={{marginBottom:14}}>
              <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:10}}>WHAT DO YOU WANT TO AFFORD?</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12}}>
                {PRESETS.map((p,i)=>(
                  <button key={i} onClick={()=>setPresetIdx(i)} style={{background:presetIdx===i?"#1a2a3a":"#0a1020",border:`1px solid ${presetIdx===i?C.gold:C.border}`,borderRadius:10,padding:"10px 12px",cursor:"pointer",textAlign:"left",fontFamily:"Georgia,serif",transition:"all 0.2s"}}>
                    <div style={{fontSize:18,marginBottom:3}}>{p.icon}</div>
                    <div style={{fontSize:12,color:presetIdx===i?C.gold:C.text,fontWeight:presetIdx===i?"bold":"normal"}}>{p.name}</div>
                    {p.price>0&&<div style={{fontSize:10,color:C.muted,marginTop:2}}>{fmt(p.price)}</div>}
                    {p.price===0&&<div style={{fontSize:10,color:C.muted,marginTop:2}}>Enter price below</div>}
                  </button>
                ))}
              </div>

              {isCustom&&(
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
                  <div>
                    <label style={{fontSize:10,color:C.muted,letterSpacing:1.5,display:"block",marginBottom:4}}>ITEM NAME</label>
                    <input value={customItemName} onChange={e=>setCustomItemName(e.target.value)} placeholder="e.g. Rolex Datejust" style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,color:C.text,padding:"8px 10px",fontSize:13,fontFamily:"Georgia,serif",outline:"none",boxSizing:"border-box"}}/>
                  </div>
                  <InputField label="Item Price" value={customItemPrice} onChange={setCustomItemPrice} prefix="$"/>
                </div>
              )}

              {/* Quick stats */}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:12}}>
                <div style={{background:"#0a1020",borderRadius:8,padding:10,textAlign:"center"}}>
                  <div style={{fontSize:10,color:C.muted,letterSpacing:1}}>ITEM COST</div>
                  <div style={{fontSize:16,color:C.gold,fontWeight:"bold"}}>{fmt(itemPrice)}</div>
                </div>
                <div style={{background:"#0a1020",borderRadius:8,padding:10,textAlign:"center"}}>
                  <div style={{fontSize:10,color:C.muted,letterSpacing:1}}>% OF MONTHLY PAY</div>
                  <div style={{fontSize:16,color:C.blue,fontWeight:"bold"}}>{fmtPct((itemPrice/monthly)*100)}</div>
                </div>
                <div style={{background:"#0a1020",borderRadius:8,padding:10,textAlign:"center"}}>
                  <div style={{fontSize:10,color:C.muted,letterSpacing:1}}>DAYS OF WORK</div>
                  <div style={{fontSize:16,color:C.green,fontWeight:"bold"}}>{Math.round(itemPrice/(gross/260))}</div>
                </div>
              </div>

              <button onClick={generatePlan} disabled={affordLoading||itemPrice<=0} style={{width:"100%",background:affordLoading||itemPrice<=0?"#1a2a1a":`linear-gradient(135deg,#1a3a1a,#2a6a2a)`,border:`1px solid ${affordLoading||itemPrice<=0?"#2a4a2a":"#4a9a4a"}`,borderRadius:10,color:affordLoading||itemPrice<=0?C.dim:C.green,padding:14,fontSize:13,letterSpacing:2,cursor:affordLoading||itemPrice<=0?"not-allowed":"pointer",fontFamily:"Georgia,serif",fontWeight:"bold",transition:"all 0.2s"}}>
                {affordLoading?"◆ BUILDING YOUR PLAN...":"◆ BUILD MY AFFORD-IT PLAN"}
              </button>
            </Panel>

            {/* The Plan */}
            {affordLoading&&(
              <Panel style={{textAlign:"center",padding:32}}>
                <div style={{fontSize:24,marginBottom:12}}>◆</div>
                <div style={{fontSize:14,color:C.muted}}>Building your personalized plan for the {itemName}...</div>
                <div style={{fontSize:12,color:C.dim,marginTop:6}}>Analyzing your income, expenses, and fastest path to ownership</div>
              </Panel>
            )}

            {affordPlan&&!affordLoading&&(
              <div>
                {/* Headline */}
                <div style={{background:"linear-gradient(135deg,#0a1f0a,#0f2a0f)",border:`1px solid #2a6a2a`,borderRadius:12,padding:18,marginBottom:14,textAlign:"center"}}>
                  <div style={{fontSize:11,color:"#4a9a4a",letterSpacing:2,marginBottom:8}}>{itemIcon} YOUR PLAN FOR THE {itemName.toUpperCase()}</div>
                  <div style={{fontSize:18,color:C.green,fontWeight:"bold",lineHeight:1.4,marginBottom:10}}>{affordPlan.headline}</div>
                  <div style={{display:"inline-flex",gap:20,background:"#0a150a",borderRadius:8,padding:"10px 20px",border:`1px solid #1a4a1a`}}>
                    <div style={{textAlign:"center"}}>
                      <div style={{fontSize:10,color:"#4a7a4a",letterSpacing:1}}>TIMELINE</div>
                      <div style={{fontSize:20,color:C.gold,fontWeight:"bold"}}>{affordPlan.timeframe}</div>
                    </div>
                    <div style={{width:1,background:"#1a4a1a"}}/>
                    <div style={{textAlign:"center"}}>
                      <div style={{fontSize:10,color:"#4a7a4a",letterSpacing:1}}>TARGET</div>
                      <div style={{fontSize:20,color:C.green,fontWeight:"bold"}}>{fmt(itemPrice)}</div>
                    </div>
                  </div>
                </div>

                {/* Fun fact */}
                {affordPlan.funFact&&(
                  <div style={{background:"#0d1a2e",border:`1px solid ${C.border}`,borderRadius:10,padding:12,marginBottom:14,fontSize:12,color:C.blue,lineHeight:1.6}}>
                    💡 {affordPlan.funFact}
                  </div>
                )}

                {/* Steps */}
                <Panel style={{marginBottom:14}}>
                  <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:16}}>YOUR STEP-BY-STEP PLAN</div>
                  {(affordPlan.steps||[]).map((step,i)=>{
                    const stepColors=[C.gold,"#e09a5a",C.green,C.blue,"#9a7aba","#7aba9a"];
                    const sc=stepColors[i%stepColors.length];
                    return(
                      <div key={i} style={{display:"flex",gap:14,marginBottom:i<(affordPlan.steps.length-1)?20:0}}>
                        <div style={{flexShrink:0,display:"flex",flexDirection:"column",alignItems:"center"}}>
                          <div style={{width:38,height:38,borderRadius:"50%",background:"#0a1020",border:`2px solid ${sc}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,color:sc,fontWeight:"bold"}}>{step.num||i+1}</div>
                          {i<(affordPlan.steps.length-1)&&<div style={{width:2,flex:1,minHeight:20,background:`linear-gradient(${sc},transparent)`,marginTop:4}}/>}
                        </div>
                        <div style={{paddingTop:6,flex:1,paddingBottom:i<(affordPlan.steps.length-1)?8:0}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:4}}>
                            <div style={{fontSize:14,color:C.text,fontWeight:"bold"}}>{step.title}</div>
                            {step.timeline&&<div style={{fontSize:10,color:sc,background:"#0a1020",border:`1px solid ${sc}33`,borderRadius:10,padding:"2px 8px",flexShrink:0,marginLeft:8}}>{step.timeline}</div>}
                          </div>
                          <div style={{fontSize:12,color:C.muted,lineHeight:1.75}}>{step.action||step.detail}</div>
                          {step.amount>0&&<div style={{fontSize:11,color:sc,marginTop:6,fontWeight:"bold"}}>→ {fmt(step.amount)}</div>}
                        </div>
                      </div>
                    );
                  })}
                </Panel>

                {/* Fastest path */}
                {affordPlan.fastestPath&&(
                  <Panel style={{background:"#0a1a0a",border:`1px solid #1a4a1a`,marginBottom:14}}>
                    <div style={{fontSize:11,color:"#4a9a4a",letterSpacing:2,marginBottom:6}}>⚡ FASTEST PATH TO OWNERSHIP</div>
                    <div style={{fontSize:13,color:"#c8d8c8",lineHeight:1.7}}>{affordPlan.fastestPath}</div>
                  </Panel>
                )}

                {/* Pro tip */}
                {affordPlan.proTip&&(
                  <Panel style={{background:"#0a100a",border:`1px solid #2a4a1a`,marginBottom:14}}>
                    <div style={{fontSize:11,color:C.gold,letterSpacing:2,marginBottom:6}}>◆ INSIDER PRO TIP</div>
                    <div style={{fontSize:13,color:C.muted,lineHeight:1.7}}>{affordPlan.proTip}</div>
                  </Panel>
                )}

                {/* Motivation */}
                {affordPlan.motivation&&(
                  <div style={{background:"linear-gradient(135deg,#0f1a0f,#0a1a1a)",border:`1px solid #2a5a3a`,borderRadius:12,padding:16,textAlign:"center"}}>
                    <div style={{fontSize:15,color:C.green,fontStyle:"italic",lineHeight:1.6}}>"{affordPlan.motivation}"</div>
                  </div>
                )}

                {/* Try another */}
                <button onClick={()=>setAffordPlan(null)} style={{width:"100%",marginTop:14,background:"none",border:`1px solid ${C.border}`,borderRadius:8,color:C.muted,padding:10,fontSize:12,letterSpacing:1.5,cursor:"pointer",fontFamily:"Georgia,serif"}}>
                  ← PLAN A DIFFERENT PURCHASE
                </button>
              </div>
            )}
          </div>
        )}

        {/* ══ AI ADVISOR ══ */}
        {tab==="AI Advisor"&&(
          <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 145px)"}}>
            <SectionHeader>AI Financial Advisor</SectionHeader>
            {messages.length===0&&(
              <Panel style={{marginBottom:14,background:"#080f18",border:`1px solid #1a3a5f`,flexShrink:0}}>
                <div style={{fontSize:11,color:C.blue,letterSpacing:2,marginBottom:6}}>✦ YOUR PERSONAL WEALTH COACH</div>
                <div style={{fontSize:13,color:C.muted,lineHeight:1.7,marginBottom:12}}>Your AI advisor knows your complete financial situation in real time. Ask anything about your path to financial freedom — it'll use your actual numbers.</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  {AI_SUGGESTED.map(s=>(
                    <button key={s} onClick={()=>sendMessage(s)} style={{background:"#0d1a2e",border:`1px solid ${C.border}`,borderRadius:8,color:C.muted,padding:"9px 10px",fontSize:11,cursor:"pointer",textAlign:"left",fontFamily:"Georgia,serif",lineHeight:1.5}}
                      onMouseEnter={e=>{e.currentTarget.style.borderColor=C.gold;e.currentTarget.style.color=C.text;}}
                      onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.color=C.muted;}}>
                      {s}
                    </button>
                  ))}
                </div>
              </Panel>
            )}
            <div style={{flex:1,overflowY:"auto",marginBottom:10,display:"flex",flexDirection:"column",gap:12}}>
              {messages.map((msg,i)=>(
                <div key={i} style={{display:"flex",justifyContent:msg.role==="user"?"flex-end":"flex-start",alignItems:"flex-start",gap:8}}>
                  {msg.role==="assistant"&&<div style={{width:28,height:28,borderRadius:"50%",background:"#1a3a5f",border:`1px solid ${C.blue}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:C.blue,flexShrink:0,marginTop:2}}>✦</div>}
                  <div style={{maxWidth:"78%",background:msg.role==="user"?"#1a2f4a":C.panel,border:`1px solid ${msg.role==="user"?"#2a4a7a":C.border}`,borderRadius:msg.role==="user"?"14px 14px 4px 14px":"14px 14px 14px 4px",padding:"11px 14px",fontSize:13,color:C.text,lineHeight:1.75,whiteSpace:"pre-wrap"}}>{msg.content}</div>
                  {msg.role==="user"&&<div style={{width:28,height:28,borderRadius:"50%",background:"#1a3020",border:`1px solid #3a7a4a`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:C.green,flexShrink:0,marginTop:2}}>YOU</div>}
                </div>
              ))}
              {aiLoading&&(
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:28,height:28,borderRadius:"50%",background:"#1a3a5f",border:`1px solid ${C.blue}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:C.blue}}>✦</div>
                  <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:"14px 14px 14px 4px",padding:"12px 16px"}}>
                    <div style={{display:"flex",gap:5,alignItems:"center"}}>
                      {[0,1,2].map(j=><div key={j} style={{width:7,height:7,borderRadius:"50%",background:C.blue,opacity:.4,animation:`dp 1.2s ease-in-out ${j*.2}s infinite`}}/>)}
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef}/>
            </div>
            {messages.length>0&&messages.length<8&&!aiLoading&&(
              <div style={{display:"flex",gap:6,overflowX:"auto",marginBottom:8,paddingBottom:2,flexShrink:0}}>
                {AI_SUGGESTED.slice(0,4).map(s=>(
                  <button key={s} onClick={()=>sendMessage(s)} style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:20,color:C.muted,padding:"6px 12px",fontSize:11,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"Georgia,serif",flexShrink:0}}>{s}</button>
                ))}
              </div>
            )}
            <div style={{display:"flex",gap:8,alignItems:"flex-end",flexShrink:0}}>
              <textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={handleKey} placeholder="Ask anything about your path to financial freedom..." rows={2}
                style={{flex:1,background:C.panel,border:`1px solid ${C.border}`,borderRadius:12,color:C.text,padding:"10px 14px",fontSize:13,fontFamily:"Georgia,serif",outline:"none",resize:"none",lineHeight:1.5}}/>
              <button onClick={()=>sendMessage()} disabled={aiLoading||!input.trim()} style={{background:aiLoading||!input.trim()?C.panel:`linear-gradient(135deg,#1a3a5f,#2a5a8f)`,border:`1px solid ${aiLoading||!input.trim()?C.border:C.blue}`,borderRadius:10,color:aiLoading||!input.trim()?C.dim:C.blue,padding:"11px 16px",fontSize:20,cursor:aiLoading||!input.trim()?"not-allowed":"pointer",transition:"all 0.2s",fontFamily:"Georgia,serif"}}>✦</button>
            </div>
            <div style={{fontSize:10,color:C.dim,textAlign:"center",marginTop:5}}>Enter to send · Shift+Enter for new line · AI has full access to your financial profile</div>
            <style>{`@keyframes dp{0%,80%,100%{opacity:.3;transform:scale(.8);}40%{opacity:1;transform:scale(1.2);}}`}</style>
          </div>
        )}

      </div>
    </div>
  );
}
