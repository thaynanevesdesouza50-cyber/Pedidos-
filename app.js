const formPedido = document.getElementById('form-pedido');
const listaHTML = document.getElementById('lista-pedidos');
const API_URL = 'http://localhost:3000/pedidos';

let pedidos = [];
let abaAtual = 'novos';

// BUSCAR DADOS DO BANCO DEFINITIVO
async function carregarPedidosDoBanco() {
    try {
        const resposta = await fetch(API_URL);
        pedidos = await reply.json();
        filtrarEMostrar();
        gerarRelatorios();
    } catch (error) {
        console.error("Erro ao conectar com o servidor backend:", error);
    }
}

// Lógica de manipulação de Abas
function mudarAba(novaAba) {
    abaAtual = novaAba;
    document.querySelectorAll('.aba-btn').forEach(btn => btn.classList.remove('ativa'));
    event.target.classList.add('ativa');

    if (novaAba === 'relatorios') {
        document.getElementById('conteudo-pedidos').style.display = 'none';
        document.getElementById('conteudo-relatorios').style.display = 'block';
        gerarRelatorios();
    } else {
        document.getElementById('conteudo-pedidos').style.display = 'block';
        document.getElementById('conteudo-relatorios').style.display = 'none';
        filtrarEMostrar();
    }
}

// ENVIAR NOVO PEDIDO PARA O BANCO (Botão Criar)
formPedido.addEventListener('submit', async (e) => {
    e.preventDefault();

    const novoPedido = {
        vendedor: document.getElementById('vendedor').value,
        tipo: document.getElementById('tipo').value,
        dataPedido: document.getElementById('dataPedido').value,
        dataEntrega: document.getElementById('dataEntrega').value,
        gramatura: document.getElementById('gramatura').value ? parseFloat(document.getElementById('gramatura').value) : 'N/A',
        milimetragem: parseFloat(document.getElementById('milimetragem').value),
        status: document.getElementById('status').value,
        valorTotal: parseFloat(document.getElementById('valorTotal').value),
        visualizado: false
    };

    // Envia via POST para salvar no MongoDB
    await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(novoPedido)
    });

    formPedido.reset();
    carregarPedidosDoBanco(); // Recarrega a lista atualizada do banco
});

function diferencaDias(dataString) {
    const dataPed = new Date(dataString + 'T00:00:00');
    const hoje = new Date();
    hoje.setHours(0,0,0,0);
    const difTempo = Math.abs(hoje - dataPed);
    return Math.ceil(difTempo / (1000 * 60 * 60 * 24));
}

function filtrarEMostrar() {
    const termoBusca = document.getElementById('pesquisa').value.toLowerCase();
    const filtroTempo = document.getElementById('filtro-tempo').value;

    listaHTML.innerHTML = '';

    const pedidosFiltrados = pedidos.filter(p => {
        const pertenceAba = (abaAtual === 'novos' && !p.visualizado) || (abaAtual === 'visualizados' && p.visualizado);
        const correspondeBusca = p.vendedor.toLowerCase().includes(termoBusca) || p.tipo.toLowerCase().includes(termoBusca);
        
        const dias = diferencaDias(p.dataPedido);
        let correspondeTempo = true;
        if (filtroTempo === 'dias') correspondeTempo = dias <= 2;
        else if (filtroTempo === 'semanas') correspondeTempo = dias <= 7;
        else if (filtroTempo === 'meses') correspondeTempo = dias <= 30;
        else if (filtroTempo === 'anos') correspondeTempo = dias <= 365;

        return pertenceAba && correspondeBusca && correspondeTempo;
    });

    pedidosFiltrados.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${p.vendedor}</strong></td>
            <td>${p.dataPedido}<br><small style="color:gray">Entrega: ${p.dataEntrega}</small></td>
            <td>${p.tipo}</td>
            <td>${p.gramatura !== 'N/A' ? p.gramatura + 'g' : '-'} / ${p.milimetragem}mm</td>
            <td><span class="status ${p.status.replace(' ', '')}">${p.status}</span></td>
            <td>R$ ${p.valorTotal.toFixed(2)}</td>
            <td>
                <button class="aba-btn" style="padding:4px 8px; font-size:0.75rem;" onclick="alternarVisualizacao('${p._id}')">
                    ${p.visualizado ? '↩️ Reabrir' : '👁️ Arquivar'}
                </button>
            </td>
        `;
        listaHTML.appendChild(tr);
    });
}

// ATUALIZAR STATUS DE VISUALIZAÇÃO NO BANCO
async function alternarVisualizacao(id) {
    await fetch(`${API_URL}/${id}/visualizado`, { method: 'PUT' });
    carregarPedidosDoBanco();
}

function gerarRelatorios() {
    let faturamento = 0; let prata = 0; let ouro = 0;
    let porDias = 0, porSemanas = 0, porMeses = 0, porAnos = 0;

    pedidos.forEach(p => {
        faturamento += p.valorTotal;
        if (p.tipo === 'Prata') prata++;
        if (p.tipo === 'Ouro') ouro++;

        const dias = diferencaDias(p.dataPedido);
        if (dias <= 2) porDias++;
        if (dias <= 7) porSemanas++;
        if (dias <= 30) porMeses++;
        if (dias <= 365) porAnos++;
    });

    document.getElementById('rep-faturamento').innerText = `R$ ${faturamento.toFixed(2)}`;
    document.getElementById('rep-ouro').innerText = ouro;
    document.getElementById('rep-prata').innerText = prata;
    document.getElementById('qtd-dias').innerText = porDias;
    document.getElementById('qtd-semanas').innerText = porSemanas;
    document.getElementById('qtd-meses').innerText = porMeses;
    document.getElementById('qtd-anos').innerText = porAnos;
}

// Carrega os dados vindos do banco assim que abre a tela no Live Server
carregarPedidosDoBanco();