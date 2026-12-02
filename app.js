const SUPABASE_URL = 'https://dodzylmlntowozzbbqrz.supabase.co';

const SUPABASE_KEY = 'sb_publishable_ynVAJ0Ifz82DEsRlzjNV8g_fzJNtn_9';

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
const $=s=>document.querySelector(s),v=i=>document.getElementById(i).value.trim();
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const today=()=>new Date().toISOString().slice(0,10),inr=n=>'₹'+(Math.round(+n||0)).toLocaleString('en-IN');
const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const CATS={'Food':['Dry food','Chicken','Beef','Veggies'],'Vet & care':['Medicines','Doctor fees','Vaccine','Grooming','Transport','Accessories']};
const ALLC=Object.values(CATS).flat();
const SCAT=['Dog food','Puppy food','Medicines','Shampoo','Grooming products','Supplements'];
const K={dog:[['weight','Weight'],['vaccine','Vaccine records'],['deworm','Deworming records'],['vet','Vet visits & growth']],puppy:[['weight','Weekly weight & growth'],['feed','Feeding records'],['health','Health notes'],['vaccine','Vaccines'],['deworm','Deworming']]};
const KL={weight:'Weight',vaccine:'Vaccine',deworm:'Deworming',vet:'Vet visit',feed:'Feeding',health:'Health'};
let R=[],supabaseSession=null,supabaseChannel=null,isAuthed=false;
let PIC='',pending=false,em=today().slice(0,7),ry=today().slice(0,4),cm=today().slice(0,7);
try{R=JSON.parse(localStorage.getItem('dogdesk')||'[]')}catch(e){}
const A=t=>R.filter(r=>t?r.t===t:(r.t==='dog'||r.t==='puppy')),get=id=>R.find(r=>r.id===id),nm=id=>(get(id)||{}).name||'';
const sum=a=>a.reduce((s,x)=>s+(+x.amt||0),0),EX=()=>R.filter(r=>r.t==='exp');
const opt=(a,s)=>a.map(x=>`<option ${x===s?'selected':''}>${x}</option>`).join('');
const aopt=(s)=>A().map(a=>`<option value="${a.id}" ${a.id===s?'selected':''}>${esc(a.name)}${a.t==='puppy'?' (puppy)':''}</option>`).join('');
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2200)}
function cache(){try{localStorage.setItem('dogdesk',JSON.stringify(R))}catch(e){}}
async function save(r){
  const i=R.findIndex(x=>x.id===r.id);

  if(i<0) R.push(r);
  else R[i]=r;

  cache();
  render();

  if(supabaseSession){
    const {error}=await supabaseClient
      .from('records')
      .upsert({
        id:r.id,
        record_type:r.t,
        data:r,
        updated_at:new Date().toISOString()
      },{onConflict:'id'});

    if(error){
      console.error('Save error:',error);
      toast('Cloud save failed: '+error.message);
    }
  }
}

async function rm(id){
  if(!confirm('Delete this entry?'))return;

  const old=R.find(x=>x.id===id);
  R=R.filter(x=>x.id!==id);
  cache();
  render();

  if(supabaseSession){
    const {error}=await supabaseClient
      .from('records')
      .delete()
      .eq('id',id);

    if(error){
      if(old)R.push(old);
      cache();
      render();
      toast('Delete failed: '+error.message);
    }
  }
}
function age(dob,t){if(!dob)return'—';const a=new Date(dob),b=new Date(),d=Math.floor((b-a)/864e5);if(d<0)return'—';if(t==='puppy'||d<120)return Math.floor(d/7)+' wk '+d%7+' d';let m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();if(b.getDate()<a.getDate())m--;return m>=12?Math.floor(m/12)+' yr '+m%12+' mo':m+' mo'}
const wts=d=>(d.logs||[]).filter(x=>x.k==='weight').sort((a,b)=>a.d.localeCompare(b.d)),lastW=d=>{const w=wts(d).pop();return w?w.v+' kg':'—'};
function pic(el){const f=el.files[0];if(!f)return;const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),s=Math.min(1,320/Math.max(im.width,im.height));c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);PIC=c.toDataURL('image/jpeg',.72);toast('Photo ready')};im.src=URL.createObjectURL(f)}
const NAV=[
  ['home','🏠','Dogs'],
  ['puppies','🐾','Puppies'],
  ['sales','🐕','Sales'],
  ['expenses','💰','Expenses'],
  ['medical','🩺','Medical'],
  ['stock','📦','Stock'],
  ['calendar','📅','Calendar'],
  ['reports','📊','Reports'],
  ['backup','🛡️','Backup']
];
/* ---------- calendar engine ---------- */
function base(){const o=[];R.forEach(r=>{if(r.t==='event')o.push({d:r.d,title:r.title,rep:r.rep,id:r.id});if(r.t==='med'&&r.fu)o.push({d:r.fu,title:'Follow-up: '+nm(r.dog)});(r.logs||[]).forEach(l=>{if(l.x)o.push({d:l.x,title:`${r.name}: ${KL[l.k]} due`})})});return o}
function occ(e,ds){if(ds<e.d)return false;const r=e.rep||'none';if(r==='none')return ds===e.d;const dd=Math.round((new Date(ds)-new Date(e.d))/864e5);return r==='daily'||(r==='weekly'&&dd%7===0)||(r==='monthly'&&ds.slice(8)===e.d.slice(8))}
function evOn(ds,b){return(b||base()).filter(e=>occ(e,ds))}
function upcoming(n){const b=base(),o=[];for(let i=0;i<n;i++){const d=new Date();d.setDate(d.getDate()+i);const ds=d.toISOString().slice(0,10);evOn(ds,b).forEach(e=>o.push({...e,d:ds}))}return o}
/* ---------- pages ---------- */
function addForm(t){return`<details class="card"><summary>＋ Add ${t==='dog'?'a dog':'a puppy'}</summary><div class="row"><label>Name<input id="a_name"></label><label>Date of birth<input type="date" id="a_dob"></label><label>Food<input id="a_food" placeholder="e.g. Dry food + chicken, 2×/day"></label><label>Photo<input type="file" accept="image/*" onchange="pic(this)"></label><button onclick="addAnimal('${t}')">Save</button></div></details>`}
function addAnimal(t){const n=v('a_name');if(!n)return toast('Enter a name');save({id:uid(),t,name:n,dob:v('a_dob'),food:v('a_food'),pic:PIC,logs:[]});PIC=''}
function card(a){const p=a.t==='puppy';return`<a class="card dog" href="#${p?'pup':'dog'}-${a.id}">${a.pic?`<img class="pic" src="${a.pic}" alt="">`:`<div class="pic">🐶</div>`}<b>${esc(a.name)}</b><p>Age: ${age(a.dob,a.t)}</p><p>Weight: ${lastW(a)}</p><p>${esc(a.food||'Food: not set')}</p></a>`}
function home(){const m=today().slice(0,7),low=R.filter(r=>r.t==='stock'&&+r.qty<=+r.low).length;
return`<h1>My Dogs</h1><div class="stats"><div class="stat"><b>${A('dog').length}</b><span>Dogs</span></div><div class="stat"><b>${A('puppy').length}</b><span>Puppies</span></div><div class="stat"><b>${inr(sum(EX().filter(e=>e.d.startsWith(m))))}</b><span>Spent this month</span></div><div class="stat"><b>${upcoming(7).length}</b><span>Reminders (7 days)</span></div><div class="stat"><b>${low}</b><span>Low-stock items</span></div></div>${addForm('dog')}<div class="grid">${A('dog').map(card).join('')||'<p class="mut">No dogs yet – add your first one above.</p>'}</div>`}
function puppies(){return`<h1>Puppies</h1><p class="mut">Newborns: track weight, weekly growth, feeding, health, vaccines and deworming.</p>${addForm('puppy')}<div class="grid">${A('puppy').map(card).join('')||'<p class="mut">No puppies yet.</p>'}</div>`}
function detail(id){const d=get(id);if(!d)return'<p>Not found. <a href="#home">Back</a></p>';const t=d.t,logs=d.logs||[];
const secs=K[t].map(([k,l])=>{const asc=logs.filter(x=>x.k===k).sort((a,b)=>a.d.localeCompare(b.d));let prev=null;const rows=asc.map(x=>{let ex='';if(k==='weight'){const df=prev!=null?(x.v-prev):null;ex=`<td>${df==null?'':`<span class="${df>=0?'dn':'up'}">${df>=0?'+':''}${df.toFixed(2)} kg</span>`}${t==='puppy'&&d.dob?` <span class="mut">wk ${Math.floor((new Date(x.d)-new Date(d.dob))/6048e5)+1}</span>`:''}</td>`;prev=+x.v}else ex='<td></td>';return`<tr><td>${x.d}</td><td>${esc(x.v)}${k==='weight'?' kg':''}</td><td>${esc(x.n)}</td>${ex}<td>${x.x?'Next: '+x.x:''}</td><td><button class="x" onclick="delLog('${id}','${x.id}')">✕</button></td></tr>`}).reverse().join('');
return`<section class="card"><h3>${l}</h3><div class="row"><label>Date<input type="date" id="${k}d" value="${today()}"></label><label>${k==='weight'?'Weight (kg)':'Name / details'}<input id="${k}v" ${k==='weight'?'type="number" step="0.01"':''}></label><label>Note<input id="${k}n"></label><label>Next due<input type="date" id="${k}x"></label><button onclick="addLog('${id}','${k}')">Add</button></div><div class="tw"><table>${rows||'<tr><td class="mut">No records yet</td></tr>'}</table></div></section>`}).join('');
const ex=EX().filter(e=>e.dog===id);
return`<a href="#${t==='dog'?'home':'puppies'}">← Back</a><div class="card hero" style="margin-top:12px">${d.pic?`<img class="pic" src="${d.pic}" alt="">`:`<div class="pic">🐶</div>`}<div><h1 style="margin:0">${esc(d.name)}</h1><p>Born: ${d.dob||'—'} · Age: <b>${age(d.dob,t)}</b> · Weight: <b>${lastW(d)}</b></p><p>Food: ${esc(d.food||'—')}</p><p class="mut">Spent on ${esc(d.name)}: ${inr(sum(ex))}</p></div></div>
<details class="card"><summary>✏️ Edit details</summary><div class="row"><label>Name<input id="e_name" value="${esc(d.name)}"></label><label>DOB<input type="date" id="e_dob" value="${d.dob||''}"></label><label>Food<input id="e_food" value="${esc(d.food)}"></label><label>New photo<input type="file" accept="image/*" onchange="pic(this)"></label><button onclick="saveEdit('${id}')">Save</button><button class="x" onclick="rm('${id}');location.hash='home'">Delete</button></div></details>${secs}`}
function saveEdit(id){const d=get(id);Object.assign(d,{name:v('e_name'),dob:v('e_dob'),food:v('e_food'),pic:PIC||d.pic});PIC='';save(d)}
function addLog(id,k){const d=get(id),val=v(k+'v'),n=v(k+'n');if(!val&&!n&&!v(k+'x'))return toast('Add a value or note');(d.logs=d.logs||[]).push({id:uid(),k,d:v(k+'d')||today(),v:val,n,x:v(k+'x')});save(d)}
function delLog(id,lid){const d=get(id);d.logs=d.logs.filter(x=>x.id!==lid);save(d)}
function expenses(){const L=EX().filter(e=>e.d.startsWith(em)).sort((a,b)=>b.d.localeCompare(a.d));
const chips=['Dry food','Chicken','Beef','Veggies'].map(c=>`<button class="g" onclick="document.getElementById('x_name').value='${c}';document.getElementById('x_cat').value='${c}';document.getElementById('x_amt').focus()">${c}</button>`).join('');
return`<h1>Expenses</h1><div class="card"><h3>Add expense</h3><div class="chips">${chips}</div><div class="row"><label>Expense name<input id="x_name"></label><label>Amount (₹)<input id="x_amt" type="number"></label><label>Date<input id="x_d" type="date" value="${today()}"></label><label>Category<select id="x_cat">${Object.entries(CATS).map(([g,a])=>`<optgroup label="${g}">${opt(a)}</optgroup>`).join('')}</select></label><label>Type<select id="x_sc" onchange="document.getElementById('x_dog').hidden=this.value!=='Individual'"><option>Shared</option><option>Individual</option></select></label><label>For<select id="x_dog" hidden>${aopt()}</select></label><button onclick="addExp()">Add</button></div></div>
<div class="card"><div class="row"><label>Month<input type="month" id="x_m" value="${em}" onchange="em=this.value;render()"></label><div><b style="font-size:22px">${inr(sum(L))}</b><div class="mut">total this month</div></div></div><div class="tw"><table><tr><th>Date</th><th>Name</th><th>Category</th><th>Type</th><th>Amount</th><th></th></tr>${L.map(e=>`<tr><td>${e.d}</td><td>${esc(e.name)}</td><td><span class="pill">${e.cat}</span></td><td>${e.sc==='Individual'?esc(nm(e.dog)):'Shared'}</td><td>${inr(e.amt)}</td><td><button class="x" onclick="rm('${e.id}')">✕</button></td></tr>`).join('')||'<tr><td class="mut">No expenses this month</td></tr>'}</table></div></div>`}
function addSale(){
  const animalId=v('sale_animal');
  const asking=v('sale_asking');
  const final=v('sale_final');
  const status=v('sale_status');

  if(!animalId)return toast('Add a dog or puppy first');

  if(R.some(r=>r.t==='sale'&&r.animalId===animalId)){
    return toast('This animal already has a sales listing');
  }

  if(asking!==''&&Number(asking)<0)return toast('Invalid asking price');

  if(final!==''&&Number(final)<0)return toast('Invalid agreed price');

  if(status==='Sold'&&(!final||Number(final)<=0)){
    return toast('Enter the agreed price for a sold animal');
  }

  save({
    id:uid(),
    t:'sale',
    animalId,
    buyer:v('sale_buyer'),
    phone:v('sale_phone'),
    saleDate:v('sale_date')||today(),
    askingPrice:Number(asking)||0,
    finalPrice:final===''?null:Number(final),
    status,
    notes:v('sale_notes')
  });
}
function addExp(){const a=+v('x_amt');if(!a)return toast('Enter an amount');const sc=v('x_sc');save({id:uid(),t:'exp',name:v('x_name')||v('x_cat'),amt:a,d:v('x_d')||today(),cat:v('x_cat'),sc,dog:sc==='Individual'?v('x_dog'):''})}
function sales(){
  const L=R.filter(r=>r.t==='sale')
    .sort((a,b)=>(b.saleDate||'').localeCompare(a.saleDate||''));

  return `
    <h1>Sales & Buyers</h1>
    <p class="mut">Manage dogs and puppies listed for sale, buyer details and sale prices.</p>

    <div class="card">
      <h3>＋ Register a sale listing</h3>

      <div class="row">
        <label>Dog / puppy
          <select id="sale_animal">${aopt()}</select>
        </label>

        <label>Buyer name
          <input id="sale_buyer" placeholder="Buyer name">
        </label>

        <label>Buyer phone
          <input id="sale_phone" type="tel" placeholder="Phone number">
        </label>

        <label>Sale date
          <input id="sale_date" type="date" value="${today()}">
        </label>
      </div>

      <div class="row">
        <label>Asking price (₹)
          <input id="sale_asking" type="number" min="0" placeholder="Expected price">
        </label>

        <label>Agreed price (₹)
          <input id="sale_final" type="number" min="0" placeholder="Final price">
        </label>

        <label>Status
          <select id="sale_status">
            <option>Available</option>
            <option>Reserved</option>
            <option>Sold</option>
          </select>
        </label>
      </div>

      <label>Notes
        <textarea id="sale_notes" rows="2" placeholder="Any additional details"></textarea>
      </label>

      <button onclick="addSale()">Save listing</button>
    </div>

    <h3>Sale listings (${L.length})</h3>

    ${L.map(s=>`
      <div class="card">
        <div class="row" style="justify-content:space-between">
          <div>
            <b>${esc(nm(s.animalId)||'Unknown animal')}</b>
            <span class="pill">${esc(s.status)}</span>
          </div>
          <button class="x" onclick="rm('${s.id}')">Delete</button>
        </div>

        <p class="mut">Buyer: ${esc(s.buyer||'Not assigned')}</p>
        <p class="mut">Phone: ${esc(s.phone||'—')}</p>
        <p class="mut">Date: ${esc(s.saleDate||'—')}</p>

        <div class="stats">
          <div class="stat">
            <b>${inr(s.askingPrice)}</b>
            <span>Asking price</span>
          </div>
          <div class="stat">
            <b>${s.finalPrice!=null?inr(s.finalPrice):'—'}</b>
            <span>Agreed price</span>
          </div>
        </div>

        ${s.notes?`<p class="mut">${esc(s.notes)}</p>`:''}
      </div>
    `).join('')||'<p class="mut">No sale listings yet. Add your first listing above.</p>'}
  `;
}
function medical(){const L=R.filter(r=>r.t==='med').sort((a,b)=>b.d.localeCompare(a.d));
return`<h1>Medical records</h1><details class="card" open><summary>＋ New medical record</summary><div class="row"><label>Dog / puppy<select id="m_dog">${aopt()}</select></label><label>Date<input type="date" id="m_d" value="${today()}"></label><label>Type<select id="m_type">${opt(['Vet consultation','Vaccination','Deworming','Medicine / prescription','Other'])}</select></label><label>Bill (₹)<input type="number" id="m_bill"></label></div><div class="row"><label>Symptoms<textarea id="m_sym" rows="2"></textarea></label><label>Observation<textarea id="m_obs" rows="2"></textarea></label><label>Medicines &amp; prescription<textarea id="m_rx" rows="2"></textarea></label><label>Follow-up appointment<input type="date" id="m_fu"></label></div><button onclick="addMed()">Save record</button></details>
${L.map(m=>`<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(nm(m.dog))} · ${m.type}</b><span>${m.d} <button class="x" onclick="rm('${m.id}')">✕</button></span></div><p><b>Symptoms:</b> ${esc(m.sym)||'—'}</p><p><b>Observation:</b> ${esc(m.obs)||'—'}</p><p><b>Prescription:</b> ${esc(m.rx)||'—'}</p><p class="mut">Bill: ${inr(m.bill)}${m.fu?' · Follow-up: '+m.fu:''}</p></div>`).join('')||'<p class="mut">No records yet.</p>'}`}
function addMed(){const b=+v('m_bill')||0,dog=v('m_dog');if(!dog)return toast('Add a dog first');save({id:uid(),t:'med',dog,d:v('m_d')||today(),type:v('m_type'),sym:v('m_sym'),obs:v('m_obs'),rx:v('m_rx'),bill:b,fu:v('m_fu')});
if(b&&confirm('Also add the bill ₹'+b+' to Expenses?'))save({id:uid(),t:'exp',name:v('m_type')||'Vet bill',amt:b,d:today(),cat:'Doctor fees',sc:'Individual',dog})}
function stock(){const L=R.filter(r=>r.t==='stock');
return`<h1>Supplies &amp; stock</h1><div class="card"><div class="row"><label>Item<input id="s_name"></label><label>Category<select id="s_cat">${opt(SCAT)}</select></label><label>Quantity<input type="number" id="s_qty"></label><label>Unit<input id="s_unit" placeholder="kg, bottles…"></label><label>Alert at or below<input type="number" id="s_low" value="1"></label><button onclick="addStock()">Add</button></div></div><div class="tw card"><table><tr><th>Item</th><th>Category</th><th>Quantity</th><th></th><th></th></tr>${L.map(s=>`<tr><td>${esc(s.name)}</td><td>${s.cat}</td><td><b>${s.qty}</b> ${esc(s.unit)} ${+s.qty<=+s.low?'<span class="pill warn">Low</span>':''}</td><td><button class="g" onclick="adj('${s.id}',-1)">−</button> <button class="g" onclick="adj('${s.id}',1)">+</button></td><td><button class="x" onclick="rm('${s.id}')">✕</button></td></tr>`).join('')||'<tr><td class="mut">No items yet</td></tr>'}</table></div>`}
function addStock(){if(!v('s_name'))return toast('Enter item name');save({id:uid(),t:'stock',name:v('s_name'),cat:v('s_cat'),qty:+v('s_qty')||0,unit:v('s_unit'),low:+v('s_low')||0})}
function adj(id,n){const s=get(id);s.qty=Math.max(0,+s.qty+n);save(s)}
function calendar(){const[y,m]=cm.split('-').map(Number),first=new Date(y,m-1,1).getDay(),dim=new Date(y,m,0).getDate(),b=base(),td=today();let cells=['S','M','T','W','T','F','S'].map(x=>`<div class="h">${x}</div>`).join('')+'<div></div>'.repeat(first),ag='';
for(let i=1;i<=dim;i++){const ds=`${cm}-${String(i).padStart(2,'0')}`,e=evOn(ds,b);cells+=`<div class="${ds===td?'t':''}"><b>${i}</b>${e.slice(0,2).map(x=>`<em>${esc(x.title)}</em>`).join('')}${e.length>2?`<em>+${e.length-2}</em>`:''}</div>`;if(e.length)ag+=`<tr><td>${ds}</td><td>${e.map(x=>esc(x.title)+(x.id?` <button class="x" onclick="rm('${x.id}')">✕</button>`:'')).join('<br>')}</td></tr>`}
return`<h1>Calendar</h1><div class="card"><h3>Add reminder</h3><div class="row"><label>What<input id="c_t" placeholder="Vaccination, grooming, buy chicken…"></label><label>Date<input type="date" id="c_d" value="${td}"></label><label>Repeat<select id="c_r"><option value="none">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label><button onclick="addEv()">Add</button></div><p class="mut">Vet follow-ups and “next due” dates from dog records appear here automatically.</p></div>
<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><button class="g" onclick="mv(-1)">‹</button><b>${MN[m-1]} ${y}</b><button class="g" onclick="mv(1)">›</button></div><div class="cal">${cells}</div></div><div class="card tw"><h3>This month’s agenda</h3><table>${ag||'<tr><td class="mut">Nothing scheduled</td></tr>'}</table></div>`}
function mv(n){const[y,m]=cm.split('-').map(Number),d=new Date(y,m-1+n,1);cm=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');render()}
function addEv(){if(!v('c_t'))return toast('Enter a title');save({id:uid(),t:'event',title:v('c_t'),d:v('c_d')||today(),rep:v('c_r')})}
function bars(o,fmt=inr){const mx=Math.max(1,...o.map(x=>x[1]));return o.map(([l,n])=>`<div class="bar"><span>${esc(l)}</span><i style="width:${n/mx*60}%"></i><span>${fmt(n)}</span></div>`).join('')||'<p class="mut">No data</p>'}
function reports(){const E=EX(),M=E.filter(e=>e.d.startsWith(em)),pm=(()=>{const[y,m]=em.split('-').map(Number),d=new Date(y,m-2,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')})(),P=sum(E.filter(e=>e.d.startsWith(pm))),T=sum(M),df=T-P;
const bc={};M.forEach(e=>bc[e.cat]=(bc[e.cat]||0)+ +e.amt);
const per=A().map(a=>[a.name+(a.t==='puppy'?' 🐾':''),sum(M.filter(e=>e.dog===a.id))]).filter(x=>x[1]);
const sh=sum(M.filter(e=>e.sc==='Shared')),pup=sum(M.filter(e=>get(e.dog)&&get(e.dog).t==='puppy'));
const Y=E.filter(e=>e.d.startsWith(ry)),mo=MN.map((n,i)=>sum(Y.filter(e=>+e.d.slice(5,7)===i+1))),mx=Math.max(1,...mo);
return`<h1>Reports</h1><div class="card"><div class="row"><label>Month<input type="month" id="r_m" value="${em}" onchange="em=this.value;render()"></label></div><div class="stats"><div class="stat"><b>${inr(T)}</b><span>Total this month</span></div><div class="stat"><b>${inr(P)}</b><span>Previous month</span></div><div class="stat"><b class="${df>0?'up':'dn'}">${df>=0?'+':'−'}${inr(Math.abs(df))}</b><span>Change${P?` (${(df/P*100).toFixed(0)}%)`:''}</span></div><div class="stat"><b>${inr(pup)}</b><span>Puppy care</span></div><div class="stat"><b>${inr(sh)}</b><span>Shared expenses</span></div></div></div>
<div class="card"><h3>By category</h3>${bars(Object.entries(bc).sort((a,b)=>b[1]-a[1]))}</div><div class="card"><h3>Individual dog expense</h3>${bars(per)}</div>
<div class="card"><div class="row"><label>Year<input type="number" id="r_y" value="${ry}" onchange="ry=this.value;render()"></label><div><b style="font-size:22px">${inr(sum(Y))}</b><div class="mut">yearly total</div></div></div><div class="yr">${mo.map((n,i)=>`<div><i style="height:${n/mx*100}%" title="${inr(n)}"></i>${MN[i]}</div>`).join('')}</div><div class="tw"><table><tr>${MN.map(n=>`<th>${n}</th>`).join('')}</tr><tr>${mo.map(n=>`<td>${inr(n)}</td>`).join('')}</tr></table></div></div>`}
function backup(){return`<h1>Backup &amp; protection</h1><div class="card"><h3>Download a backup</h3><p>Saves every dog, puppy, expense, record, stock item and reminder in one file. Do this weekly and keep a copy on Google Drive or your phone.</p><button onclick="exportAll()">⬇ Download backup (.json)</button></div><div class="card"><h3>Restore from a backup</h3><p class="mut">Adds/overwrites records from a backup file. Nothing else is deleted.</p><input type="file" accept=".json" onchange="importAll(this)"></div><div class="card"><h3>Records stored</h3><p>${R.length} records · ${supabaseSession?'Shared online with family':'This device only (not shared)'}</p></div>`}
async function exportAll(){const data=JSON.stringify(R,null,1),fn=`dogdesk-backup-${today()}.json`;try{const d=await claude.use('downloads');if(d){await d.save({filename:fn,data});return}}catch(e){if(e&&e.code==='declined')return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=fn;a.click()}
function importAll(el){const f=el.files[0];if(!f)return;f.text().then(t=>{try{const a=JSON.parse(t);if(!Array.isArray(a))throw 0;a.forEach(r=>{if(r&&r.id&&r.t){const i=R.findIndex(x=>x.id===r.id);i<0?R.push(r):R[i]=r;if(col)col.doc(r.id).set(r).catch(()=>{})}});cache();render();toast('Restored '+a.length+' records')}catch(e){toast('Not a valid backup file')}})}
/* ---------- family authentication ---------- */

function showAuth(){
  $('#nav').innerHTML='';
  $('#bn').hidden=true;

  $('#app').innerHTML=`
    <div class="card" style="max-width:430px;margin:50px auto;padding:28px">
      <div style="text-align:center">
        <div style="font-size:42px">🐕</div>
        <h1>Welcome to PawPrints</h1>
        <p class="mut">Family kennel management</p>
      </div>

      <form onsubmit="event.preventDefault();loginFamily()">
        <label>Email address
          <input id="loginEmail" type="email" required
          placeholder="Enter your family email">
        </label>

        <label>Password
          <input id="loginPassword" type="password" required
          placeholder="Enter your password">
        </label>

        <button type="submit" style="width:100%;margin-top:16px">
          Sign in
        </button>

        <p id="loginError" class="mut"></p>
      </form>
    </div>`;
}

async function loginFamily(){
  const email=$('#loginEmail').value.trim();
  const password=$('#loginPassword').value;
  const errorBox=$('#loginError');

  errorBox.textContent='Signing in...';

  const {data,error}=await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if(error){
    errorBox.textContent=error.message;
    return;
  }

  supabaseSession=data.session;
  await startPawprints();
}

async function logoutFamily(){
  if(!confirm('Sign out of Pawprints?'))return;

  if(supabaseChannel){
    await supabaseClient.removeChannel(supabaseChannel);
    supabaseChannel=null;
  }

  await supabaseClient.auth.signOut();
  supabaseSession=null;
  R=[];
  showAuth();
}
/* ---------- router ---------- */
const PG={home,puppies,sales,expenses,medical,stock,calendar,reports,backup};
function render(){const h=location.hash.slice(1)||'home',k=h.startsWith('dog-')||h.startsWith('pup-');$('#nav').innerHTML=NAV.map(([p,i,l])=>`<a href="#${p}" class="${p===h||(k&&p===(h[0]==='d'?'home':'puppies'))?'on':''}">${i} ${l}</a>`).join('');$('#app').innerHTML=k?detail(h.slice(4)):(PG[h]||home)();
$('#nav').innerHTML+=`
  <button class="g" onclick="logoutFamily()">Sign out</button>
`;
pending=false}
addEventListener('hashchange',()=>{scrollTo(0,0);render()});
addEventListener('focusout',()=>setTimeout(()=>{if(pending&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))render()},250));
/* ---------- Supabase cloud connection ---------- */

async function loadCloudRecords(){
  const localRecords=[...R];

  const {data,error}=await supabaseClient
    .from('records')
    .select('id,data');

  if(error){
    console.error(error);
    toast('Could not load cloud records');
    return false;
  }

  const cloudRecords=(data||[])
    .map(row=>row.data)
    .filter(Boolean);

  const cloudIds=new Set(cloudRecords.map(r=>r.id));

  // Preserve local records that are not already in the cloud.
  const localOnly=localRecords.filter(r=>!cloudIds.has(r.id));

  for(const r of localOnly){
    const {error:saveError}=await supabaseClient
      .from('records')
      .upsert({
        id:r.id,
        record_type:r.t,
        data:r,
        updated_at:new Date().toISOString()
      });

    if(saveError){
      console.error(saveError);
      toast('Some local records could not be uploaded');
    }
  }

  R=[...cloudRecords,...localOnly];
  cache();

  return true;
}

function listenForChanges(){
  if(supabaseChannel){
    supabaseClient.removeChannel(supabaseChannel);
  }

  supabaseChannel=supabaseClient
    .channel('pawprints-family-records')
    .on(
      'postgres_changes',
      {
        event:'*',
        schema:'public',
        table:'records'
      },
      payload=>{
        if(payload.eventType==='DELETE'){
          R=R.filter(r=>r.id!==payload.old.id);
        }else{
          const record=payload.new.data;
          if(!record)return;

          const i=R.findIndex(r=>r.id===record.id);

          if(i<0)R.push(record);
          else R[i]=record;
        }

        cache();

        if(/INPUT|SELECT|TEXTAREA/.test(
          document.activeElement.tagName
        )){
          pending=true;
        }else{
          render();
        }
      }
    )
    .subscribe();
}

async function startPawprints(){
  isAuthed=true;

  $('#app').innerHTML=`
    <div class="card" style="text-align:center;margin:40px">
      Connecting to Pawprints...
    </div>`;

  const loaded=await loadCloudRecords();

  if(!loaded)return;

  listenForChanges();
  render();
}

async function initPawprints(){
  const {data,error}=await supabaseClient.auth.getSession();

  if(error){
    console.error(error);
    showAuth();
    return;
  }

  supabaseSession=data.session;

  if(supabaseSession){
    await startPawprints();
  }else{
    showAuth();
  }

  supabaseClient.auth.onAuthStateChange((event,session)=>{
    supabaseSession=session;

    if(event==='SIGNED_OUT'){
      R=[];
      showAuth();
    }
  });
}
initPawprints();

