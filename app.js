// 1) Preencha com as credenciais do seu projeto Supabase (Settings > API).
const SUPABASE_URL = "COLE_A_URL_DO_SUPABASE";
const SUPABASE_ANON_KEY = "COLE_A_CHAVE_ANON_PUBLICA";
// Contas internas fixas. Os códigos (senhas) são cadastrados no Supabase,
// nunca escritos neste arquivo.
const ACCESS_ACCOUNTS = [
  { email: "bruno@exemplo.com", person: "Bruno" },
  { email: "lilian@exemplo.com", person: "Lilian" }
];

const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("COLE_") && !SUPABASE_ANON_KEY.includes("COLE_");
const db = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = (id) => document.getElementById(id);
const money = (n) => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(Number(n)||0);
const today = () => new Date().toISOString().slice(0,10);
let currentMonth = new Date(new Date().getFullYear(),new Date().getMonth(),1);
let entries = [], goals = [], recurring = [], user = null, householdId = null, currentPerson = null;

function monthKey(date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;}
function monthLabel(date){return date.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});}
function inMonth(date){return String(date).slice(0,7)===monthKey(currentMonth);}
function toast(message){$("toast").textContent=message;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2400);}
function setStatus(id,message){$(id).textContent=message;}
function escapeHTML(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showApp(isIn){$("auth-screen").hidden=isIn;$("app-screen").hidden=!isIn;}

async function authSubmit(event){
  event.preventDefault();
  if(!db){setStatus("auth-status","Configure a URL e a chave pública do Supabase no app.js. Veja o README.");return;}
  const code=$("auth-code").value.trim();
  $("auth-submit").disabled=true;setStatus("auth-status","Verificando código...");
  let success=null;
  for(const account of ACCESS_ACCOUNTS){
    const result=await db.auth.signInWithPassword({email:account.email,password:code});
    if(!result.error){success={...result.data,person:account.person};break;}
  }
  $("auth-submit").disabled=false;
  if(!success){setStatus("auth-status","Código inválido. Confira e tente novamente.");return;}
  $("auth-code").value="";setStatus("auth-status","");
  currentPerson=success.person;
  await loadSession();
}
$("auth-form").addEventListener("submit",authSubmit);
$("logout-btn").addEventListener("click",async()=>{if(db)await db.auth.signOut();user=null;showApp(false);});
async function loadSession(){
  if(!db){showApp(false);return;}
  const {data}=await db.auth.getSession();user=data.session?.user||null;
  if(user){showApp(true);await refreshData();}else showApp(false);
}
async function refreshData(){
  if(!user)return;
  const {data:membership,error:membershipError}=await db.from("household_members").select("household_id,person").eq("user_id",user.id).single();
  if(membershipError||!membership){toast("Este acesso ainda não foi vinculado ao grupo familiar. Confira o README.");return;}
  householdId=membership.household_id;currentPerson=membership.person;
  const [e,g]=await Promise.all([
    db.from("entries").select("*").eq("household_id",householdId).order("entry_date",{ascending:false}),
    db.from("goals").select("*").eq("household_id",householdId).order("created_at",{ascending:false})
  ]);
  if(e.error||g.error){toast("Não foi possível carregar os dados. Confira o SQL e as políticas RLS.");console.error(e.error,g.error);return;}
  entries=e.data||[];goals=g.data||[];recurring=entries.filter(x=>x.recurring);renderAll();
}
async function insertEntry(type,form,statusId){
  const fd=new FormData(form),payload={user_id:user.id,household_id:householdId,type,description:fd.get("description").trim(),amount:Number(fd.get("amount")),entry_date:fd.get("entry_date"),category:fd.get("category"),person:currentPerson,recurring:fd.get("recurring")==="on"};
  const {error}=await db.from("entries").insert(payload);
  if(error){setStatus(statusId,error.message);return;}
  form.reset();form.elements.entry_date.value=today();setStatus(statusId,"Salvo com sucesso.");await refreshData();toast("Lançamento salvo!");
}
["income","expense"].forEach(kind=>{const form=$(kind+"-form");form.elements.entry_date.value=today();form.addEventListener("submit",e=>{e.preventDefault();insertEntry(kind==="income"?"income":"expense",form,kind+"-status");});});
$("goal-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,fd=new FormData(f);const {error}=await db.from("goals").insert({user_id:user.id,household_id:householdId,name:fd.get("name").trim(),target_amount:Number(fd.get("target_amount")),due_date:fd.get("due_date")||null});if(error){setStatus("goal-status",error.message);return;}f.reset();setStatus("goal-status","Meta criada.");await refreshData();});
async function deleteEntry(id){if(!confirm("Excluir este lançamento?"))return;const {error}=await db.from("entries").delete().eq("id",id);if(error){toast(error.message);return;}await refreshData();toast("Lançamento excluído.");}
async function deleteGoal(id){if(!confirm("Excluir esta meta?"))return;const {error}=await db.from("goals").delete().eq("id",id);if(error){toast(error.message);return;}await refreshData();}
function entryHTML(x){const inc=x.type==="income";return `<div class="entry"><div class="entry-icon">${inc?"↙":"↗"}</div><div class="entry-main"><strong>${escapeHTML(x.description)}</strong><small>${escapeHTML(x.category)} · ${escapeHTML(x.person)} · ${new Date(x.entry_date+"T12:00:00").toLocaleDateString("pt-BR")}${x.recurring?" · ↻ mensal":""}</small></div><span class="entry-amount ${inc?"positive":"negative"}">${inc?"+":"−"} ${money(x.amount)}</span><button class="small-link" aria-label="Excluir" onclick="deleteEntry('${x.id}')">×</button></div>`;}
function renderEntries(){
  const monthEntries=entries.filter(x=>inMonth(x.entry_date)),income=monthEntries.filter(x=>x.type==="income"),expense=monthEntries.filter(x=>x.type==="expense");
  const sum=a=>a.reduce((t,x)=>t+Number(x.amount),0),inc=sum(income),exp=sum(expense);
  $("income-total").textContent=money(inc);$("expense-total").textContent=money(exp);$("balance-total").textContent=money(inc-exp);
  $("income-count").textContent=`${income.length} lançamento(s)`;$("expense-count").textContent=`${expense.length} lançamento(s)`;$("balance-caption").textContent=inc?`${Math.round((inc-exp)/inc*100)}% das entradas`:"Sem entradas";
  $("income-list-total").textContent=money(inc);$("expense-list-total").textContent=money(exp);
  $("income-list").innerHTML=income.length?income.map(entryHTML).join(""):'<p class="muted tiny">Nenhum ganho neste mês.</p>';
  $("expense-list").innerHTML=expense.length?expense.map(entryHTML).join(""):'<p class="muted tiny">Nenhum gasto neste mês.</p>';
  $("recent-list").innerHTML=monthEntries.length?monthEntries.slice(0,5).map(entryHTML).join(""):'<p class="muted tiny">Nenhum lançamento neste mês.</p>';
  const cats={};expense.forEach(x=>cats[x.category]=(cats[x.category]||0)+Number(x.amount));
  const sorted=Object.entries(cats).sort((a,b)=>b[1]-a[1]),max=sorted[0]?.[1]||1;
  $("category-chart").innerHTML=sorted.length?sorted.map(([name,value])=>`<div class="chart-row"><span>${escapeHTML(name)}</span><div class="bar-track"><div class="bar-fill" style="width:${value/max*100}%"></div></div><span class="chart-value">${money(value)}</span></div>`).join(""):'<p class="muted tiny">Adicione gastos para ver o gráfico.</p>';
}
function renderGoals(){
  $("goals-list").innerHTML=goals.length?goals.map(g=>{const pct=Math.min(100,Math.round(Number(g.current_amount||0)/Number(g.target_amount)*100));return `<article class="goal-card"><div class="goal-head"><div><strong>${escapeHTML(g.name)}</strong><br><small>${g.due_date?"Prazo: "+new Date(g.due_date+"T12:00:00").toLocaleDateString("pt-BR"):"Sem prazo definido"}</small></div><button class="small-link" onclick="deleteGoal('${g.id}')">Excluir</button></div><div class="goal-amounts"><span>Progresso</span><strong>${pct}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><div class="goal-amounts"><span>${money(g.current_amount||0)} guardados</span><span>Meta: ${money(g.target_amount)}</span></div></article>`;}).join(""):'<p class="muted tiny">Nenhuma meta criada ainda.</p>';
  const first=goals[0];$("goal-summary").innerHTML=first?`<strong>${escapeHTML(first.name)}</strong><div class="goal-amounts"><span>${money(first.current_amount||0)} de ${money(first.target_amount)}</span><strong>${Math.round(Number(first.current_amount||0)/Number(first.target_amount)*100)}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100,Number(first.current_amount||0)/Number(first.target_amount)*100)}%"></div></div>`:'<p class="muted tiny">Crie uma meta para acompanhar o progresso.</p>';
}
function renderRecurring(){$("recurring-list").innerHTML=recurring.length?recurring.map(entryHTML).join(""):'<p class="muted tiny">Nenhum lançamento recorrente ainda.</p>';}
function renderAll(){$("month-label").textContent=monthLabel(currentMonth);renderEntries();renderGoals();renderRecurring();}
function switchView(view){document.querySelectorAll(".view").forEach(x=>x.classList.toggle("active",x.id==="view-"+view));document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("selected",x.dataset.view===view));window.scrollTo({top:0,behavior:"smooth"});}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.go)));
$("prev-month").addEventListener("click",()=>{currentMonth=new Date(currentMonth.getFullYear(),currentMonth.getMonth()-1,1);renderAll();});
$("next-month").addEventListener("click",()=>{currentMonth=new Date(currentMonth.getFullYear(),currentMonth.getMonth()+1,1);renderAll();});
window.deleteEntry=deleteEntry;window.deleteGoal=deleteGoal;
if(db){db.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;if(user){showApp(true);setTimeout(refreshData,0);}else showApp(false);});}
loadSession();
