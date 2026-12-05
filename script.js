// Finanças da Casa
// Dados e nome ficam salvos no navegador (localStorage) - para sempre, neste aparelho.
const CHAVE_DADOS = 'financasCasa.v1';
const CHAVE_NOME = 'financasCasa.usuario';
let transacoes = JSON.parse(localStorage.getItem(CHAVE_DADOS) || '[]');
let modoGrafico = 'saida'; // 'saida' ou 'entrada'
let categoriaSelecionada = null;
let segmentos = []; // fatias do gráfico, para clique / hover

const $ = (id) => document.getElementById(id);
const formatar = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const formatarData = (iso) => { const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`; };
const CORES = ['#b91c1c','#ea580c','#d97706','#15803d','#0e7490','#1d4ed8','#7c3aed','#db2777','#65a30d','#475569'];
const corDaCategoria = (cat, i) => CORES[i % CORES.length];

// ---------- NOME: pedido só no primeiro acesso de cada aparelho ----------
function nomeSalvo() { return (localStorage.getItem(CHAVE_NOME) || '').trim(); }
function mostrarNome() {
  const nome = nomeSalvo() || 'você';
  $('nomeUsuario').textContent = nome;
  $('quemEntrada').textContent = nome;
  $('quemSaida').textContent = nome;
}
function abrirModalNome() {
  $('inputNome').value = nomeSalvo();
  $('modalNome').hidden = false;
  setTimeout(() => $('inputNome').focus(), 50);
}
function fecharModalNome() { $('modalNome').hidden = true; }

$('formNome').addEventListener('submit', (e) => {
  e.preventDefault();
  const nome = $('inputNome').value.trim();
  if (!nome) return;
  localStorage.setItem(CHAVE_NOME, nome); // salvo para sempre neste navegador
  fecharModalNome();
  mostrarNome();
  renderizar();
});
$('btnTrocarNome').addEventListener('click', abrirModalNome);

// ---------- ABAS ----------
document.querySelectorAll('.aba').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.aba').forEach(b => b.classList.remove('ativa'));
    btn.classList.add('ativa');
    const aba = btn.dataset.aba;
    $('aba-resumo').hidden = aba !== 'resumo';
    $('aba-entradas').hidden = aba !== 'entradas';
    $('aba-saidas').hidden = aba !== 'saidas';
    if (aba === 'resumo') renderizar();
  });
});

// ---------- DADOS ----------
function salvar() { localStorage.setItem(CHAVE_DADOS, JSON.stringify(transacoes)); renderizar(); }
function doMes() {
  const mes = $('filtroMes').value;
  return transacoes.filter(t => !mes || t.data.startsWith(mes)).sort((a, b) => b.data.localeCompare(a.data));
}
function adicionar(tipo, descricao, valor, data, categoria) {
  const quem = nomeSalvo() || 'Sem nome';
  transacoes.push({ id: Date.now() + Math.random(), descricao, tipo, valor, data, categoria, quem });
  salvar();
}
$('formEntrada').addEventListener('submit', (e) => {
  e.preventDefault();
  adicionar('entrada', $('descEntrada').value.trim(), parseFloat($('valorEntrada').value), $('dataEntrada').value, $('catEntrada').value);
  e.target.reset(); $('dataEntrada').value = new Date().toISOString().slice(0, 10);
  alert('Entrada salva! ✅');
});
$('formSaida').addEventListener('submit', (e) => {
  e.preventDefault();
  adicionar('saida', $('descSaida').value.trim(), parseFloat($('valorSaida').value), $('dataSaida').value, $('catSaida').value);
  e.target.reset(); $('dataSaida').value = new Date().toISOString().slice(0, 10);
  alert('Saída salva! ✅');
});

// ---------- GRÁFICO INTERATIVO (pizza/donut em canvas) ----------
function dadosGrafico() {
  const lista = doMes().filter(t => t.tipo === modoGrafico);
  const porCat = {};
  lista.forEach(t => porCat[t.categoria] = (porCat[t.categoria] || 0) + t.valor);
  return Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([categoria, valor], i) => ({ categoria, valor, cor: corDaCategoria(categoria, i) }));
}
function desenharGrafico() {
  const canvas = $('graficoPizza');
  const ctx = canvas.getContext('2d');
  const dados = dadosGrafico();
  const total = dados.reduce((s, d) => s + d.valor, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  segmentos = [];
  $('centroGrafico').textContent = total ? `${modoGrafico === 'saida' ? 'Total gasto' : 'Total que entrou'}\n${formatar(total)}` : 'Sem dados\nneste mês';
  $('legendaGrafico').innerHTML = '';
  $('detalheGrafico').innerHTML = total ? '<p>Clique em uma fatia ou em uma categoria abaixo para ver os detalhes.</p>' : '<p>Adicione registros na aba Entradas ou Saídas para ver o gráfico.</p>';
  if (!total) return;

  const cx = 160, cy = 160, r = 130, r2 = 70;
  let angulo = -Math.PI / 2;
  dados.forEach(d => {
    const fatia = (d.valor / total) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, angulo, angulo + fatia); ctx.closePath();
    ctx.fillStyle = d.cor; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    segmentos.push({ ...d, inicio: angulo, fim: angulo + fatia });
    angulo += fatia;

    const pct = Math.round(d.valor / total * 100);
    const b = document.createElement('button');
    b.innerHTML = `<span><span class="cor" style="background:${d.cor}"></span>${d.categoria} — ${pct}%</span><strong>${formatar(d.valor)}</strong>`;
    b.addEventListener('click', () => selecionarCategoria(d.categoria));
    $('legendaGrafico').appendChild(b);
  });
  // furo do donut
  ctx.beginPath(); ctx.arc(cx, cy, r2, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
}
function categoriaDoPonto(e) {
  const canvas = $('graficoPizza');
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width) - 160;
  const y = (e.clientY - rect.top) * (canvas.height / rect.height) - 160;
  const dist = Math.sqrt(x * x + y * y);
  if (dist < 70 || dist > 130) return null;
  let ang = Math.atan2(y, x);
  if (ang < -Math.PI / 2) ang += Math.PI * 2;
  return segmentos.find(s => ang >= s.inicio && ang < s.fim) || null;
}
$('graficoPizza').addEventListener('mousemove', (e) => {
  const seg = categoriaDoPonto(e);
  const tip = $('tooltipGrafico');
  if (!seg) { tip.hidden = true; return; }
  const total = segmentos.reduce((s, d) => s + d.valor, 0);
  tip.textContent = `${seg.categoria}: ${formatar(seg.valor)} (${Math.round(seg.valor / total * 100)}%)`;
  tip.hidden = false;
  tip.style.left = (e.offsetX + 12) + 'px';
  tip.style.top = (e.offsetY - 10) + 'px';
});
$('graficoPizza').addEventListener('mouseleave', () => $('tooltipGrafico').hidden = true);
$('graficoPizza').addEventListener('click', (e) => {
  const seg = categoriaDoPonto(e);
  if (seg) selecionarCategoria(seg.categoria);
});
function selecionarCategoria(cat) {
  categoriaSelecionada = cat;
  const lista = doMes().filter(t => t.tipo === modoGrafico && t.categoria === cat);
  const total = lista.reduce((s, t) => s + t.valor, 0);
  const totalGeral = doMes().filter(t => t.tipo === modoGrafico).reduce((s, t) => s + t.valor, 0);
  document.querySelectorAll('#legendaGrafico button').forEach(b => b.classList.toggle('selecionada', b.textContent.includes(cat)));
  $('detalheGrafico').innerHTML = `
    <h3>${cat} — ${formatar(total)} (${Math.round(total / totalGeral * 100)}% ${modoGrafico === 'saida' ? 'do que foi gasto' : 'do que entrou'})</h3>
    <p>${lista.length} registro(s) neste mês:</p>
    <ul>${lista.map(t => `<li>${formatarData(t.data)} — ${t.descricao} — <strong>${formatar(t.valor)}</strong> (por ${t.quem})</li>`).join('')}</ul>`;
}
$('btnGrafSaidas').addEventListener('click', () => { modoGrafico = 'saida'; categoriaSelecionada = null; $('btnGrafSaidas').classList.add('ativo'); $('btnGrafEntradas').classList.remove('ativo'); desenharGrafico(); });
$('btnGrafEntradas').addEventListener('click', () => { modoGrafico = 'entrada'; categoriaSelecionada = null; $('btnGrafEntradas').classList.add('ativo'); $('btnGrafSaidas').classList.remove('ativo'); desenharGrafico(); });

// ---------- RENDER ----------
function linhaTabela(t, comTipo) {
  return `<tr><td>${formatarData(t.data)}</td><td>${t.descricao}</td><td>${t.categoria}</td><td>${t.quem}</td>${comTipo ? `<td>${t.tipo === 'entrada' ? '🟢 Entrada' : '🔴 Saída'}</td>` : ''}<td class="${t.tipo === 'entrada' ? 'valor-entrada' : 'valor-saida'}">${t.tipo === 'entrada' ? '+' : '−'} ${formatar(t.valor)}</td><td><button class="excluir" data-id="${t.id}">Excluir</button></td></tr>`;
}
function ligarExcluir(corpo) {
  corpo.querySelectorAll('.excluir').forEach(btn => btn.addEventListener('click', () => {
    if (confirm('Excluir este registro?')) { transacoes = transacoes.filter(t => String(t.id) !== btn.dataset.id); salvar(); }
  }));
}
function renderizar() {
  const lista = doMes();
  const entradas = lista.filter(t => t.tipo === 'entrada');
  const saidas = lista.filter(t => t.tipo === 'saida');
  const totE = entradas.reduce((s, t) => s + t.valor, 0);
  const totS = saidas.reduce((s, t) => s + t.valor, 0);
  $('saldoTotal').textContent = formatar(totE - totS);
  $('totalEntradas').textContent = formatar(totE);
  $('totalSaidas').textContent = formatar(totS);
  $('qtdEntradas').textContent = entradas.length + ' registros';
  $('qtdSaidas').textContent = saidas.length + ' registros';
  $('totalEntradasAba').textContent = formatar(totE);
  $('totalSaidasAba').textContent = formatar(totS);

  $('listaTodos').innerHTML = lista.map(t => linhaTabela(t, true)).join('');
  $('vazioTodos').style.display = lista.length ? 'none' : 'block';
  $('listaEntradas').innerHTML = entradas.map(t => linhaTabela(t, false)).join('');
  $('vazioEntradas').style.display = entradas.length ? 'none' : 'block';
  $('listaSaidas').innerHTML = saidas.map(t => linhaTabela(t, false)).join('');
  $('vazioSaidas').style.display = saidas.length ? 'none' : 'block';
  ligarExcluir($('listaTodos')); ligarExcluir($('listaEntradas')); ligarExcluir($('listaSaidas'));
  desenharGrafico();
  if (categoriaSelecionada) selecionarCategoria(categoriaSelecionada);
}

$('btnExemplo').addEventListener('click', () => {
  if (transacoes.length && !confirm('Adicionar registros de exemplo?')) return;
  const mes = new Date().toISOString().slice(0, 7);
  const nome = nomeSalvo() || 'Bruno';
  [
    { descricao: 'Salário', tipo: 'entrada', valor: 5000, categoria: 'Salário', quem: nome, data: mes + '-05' },
    { descricao: 'Salário esposa', tipo: 'entrada', valor: 3500, categoria: 'Salário', quem: 'Esposa', data: mes + '-05' },
    { descricao: 'Aluguel', tipo: 'saida', valor: 1800, categoria: 'Moradia', quem: nome, data: mes + '-10' },
    { descricao: 'Conta de luz', tipo: 'saida', valor: 220, categoria: 'Contas fixas', quem: nome, data: mes + '-12' },
    { descricao: 'Mercado', tipo: 'saida', valor: 950, categoria: 'Alimentação', quem: 'Esposa', data: mes + '-14' },
    { descricao: 'Combustível', tipo: 'saida', valor: 300, categoria: 'Transporte', quem: nome, data: mes + '-15' },
  ].forEach(ex => transacoes.push({ id: Date.now() + Math.random(), ...ex }));
  salvar();
});
$('btnLimpar').addEventListener('click', () => {
  if (confirm('Apagar TODOS os registros? Isso não tem volta.')) { transacoes = []; salvar(); }
});
$('btnExportar').addEventListener('click', () => {
  const linhas = ['Data;Descrição;Categoria;Quem;Tipo;Valor'];
  doMes().forEach(t => linhas.push(`${formatarData(t.data)};${t.descricao};${t.categoria};${t.quem};${t.tipo};${t.valor.toFixed(2)}`));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([linhas.join('\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'financas-da-casa.csv'; a.click();
});
$('filtroMes').addEventListener('change', () => { categoriaSelecionada = null; renderizar(); });

// Início
const hoje = new Date().toISOString().slice(0, 10);
$('dataEntrada').value = hoje; $('dataSaida').value = hoje;
$('filtroMes').value = hoje.slice(0, 7);
mostrarNome();
if (!nomeSalvo()) abrirModalNome(); // só aparece no primeiro acesso deste aparelho
renderizar();
