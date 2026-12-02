const urlApi = "/api/v1/movimentacoes";
const urlItem = "/api/v1/movimentacao";

const elementos = {
  campoId: document.getElementById("campoId"),
  campoProduto: document.getElementById("campoProduto"),
  campoTipoMovimentacao: document.getElementById("campoTipoMovimentacao"),
  campoQuantidade: document.getElementById("campoQuantidade"),
  campoResponsavel: document.getElementById("campoResponsavel"),
  botaoCriar: document.getElementById("botaoCriar"),
  botaoBuscar: document.getElementById("botaoBuscar"),
  botaoAlterar: document.getElementById("botaoAlterar"),
  botaoDeletar: document.getElementById("botaoDeletar"),
  botaoLimpar: document.getElementById("botaoLimpar"),
  corpoTabela: document.getElementById("corpoTabela"),
  corpoTabelaEstoque: document.getElementById("corpoTabelaEstoque"),
  totalRegistros: document.getElementById("totalRegistros"),
  estadoVazio: document.getElementById("estadoVazio"),
  estadoEstoqueVazio: document.getElementById("estadoEstoqueVazio"),
  feedback: document.getElementById("feedbackMovimentacao")
};

function mostrarMensagem(texto, tipo) {
  const classeTipo = tipo === "sucesso" ? "mensagemSucesso" : "mensagemErro";
  elementos.feedback.textContent = texto;
  elementos.feedback.className = `mensagemFeedback ${classeTipo}`;
}

function ocultarMensagem() {
  elementos.feedback.textContent = "";
  elementos.feedback.className = "mensagemFeedback oculto";
}

function limparFormulario() {
  elementos.campoId.value = "";
  elementos.campoProduto.value = "";
  elementos.campoTipoMovimentacao.value = "";
  elementos.campoQuantidade.value = "";
  elementos.campoResponsavel.value = "";
}

function obterDadosFormulario() {
  return {
    produto: elementos.campoProduto.value.trim(),
    tipoMovimentacao: elementos.campoTipoMovimentacao.value,
    quantidade: elementos.campoQuantidade.value ? Number(elementos.campoQuantidade.value) : "",
    responsavel: elementos.campoResponsavel.value.trim()
  };
}

async function requisitarApi(url, opcoes) {
  const resposta = await fetch(url, opcoes);
  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Não foi possível concluir a operação.");
  }

  return dados;
}

function adicionarCelula(linha, texto) {
  const celula = document.createElement("td");
  celula.textContent = texto;
  linha.appendChild(celula);
  return celula;
}

function criarBotaoAcao(texto, acao, id, classe) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = `botao ${classe} botaoPequeno`;
  botao.textContent = texto;
  botao.dataset.acao = acao;
  botao.dataset.id = id;
  return botao;
}

function renderizarTabela(movimentacoes) {
  elementos.corpoTabela.replaceChildren();
  elementos.totalRegistros.textContent =
    `${movimentacoes.length} ${movimentacoes.length === 1 ? "registro" : "registros"}`;
  elementos.estadoVazio.classList.toggle("oculto", movimentacoes.length !== 0);

  movimentacoes.forEach((movimentacao) => {
    const linha = document.createElement("tr");
    adicionarCelula(linha, String(movimentacao.id));
    adicionarCelula(linha, movimentacao.produto);

    const celulaTipo = document.createElement("td");
    const seloTipo = document.createElement("span");
    seloTipo.className = `selo ${
      movimentacao.tipoMovimentacao === "entrada" ? "seloEntrada" : "seloSaida"
    }`;
    seloTipo.textContent = movimentacao.tipoMovimentacao === "entrada" ? "Entrada" : "Saída";
    celulaTipo.appendChild(seloTipo);
    linha.appendChild(celulaTipo);

    adicionarCelula(linha, `${movimentacao.quantidade} un.`);
    adicionarCelula(linha, movimentacao.responsavel);

    const celulaAcoes = document.createElement("td");
    celulaAcoes.className = "acoesLinha";
    celulaAcoes.append(
      criarBotaoAcao("Editar", "editar", movimentacao.id, "botaoSecundario"),
      criarBotaoAcao("Excluir", "excluir", movimentacao.id, "botaoPerigo")
    );
    linha.appendChild(celulaAcoes);
    elementos.corpoTabela.appendChild(linha);
  });
}

function renderizarEstoque(estoque) {
  elementos.corpoTabelaEstoque.replaceChildren();
  elementos.estadoEstoqueVazio.classList.toggle("oculto", estoque.length !== 0);

  estoque.forEach((itemEstoque) => {
    const linha = document.createElement("tr");
    adicionarCelula(linha, itemEstoque.produto);
    adicionarCelula(linha, `${itemEstoque.saldo} un.`);
    elementos.corpoTabelaEstoque.appendChild(linha);
  });
}

async function buscarTodas(exibirAviso = false) {
  try {
    const dados = await requisitarApi(urlApi);
    renderizarTabela(dados.movimentacoes);
    renderizarEstoque(dados.estoque);
    if (exibirAviso) {
      mostrarMensagem("Lista de movimentações atualizada.", "sucesso");
    }
  } catch (erro) {
    mostrarMensagem(erro.message, "erro");
  }
}

async function criarMovimentacao() {
  const id = Number(elementos.campoId.value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    mostrarMensagem("Informe um ID inteiro positivo para cadastrar a movimentação.", "erro");
    return;
  }

  try {
    const dados = await requisitarApi(urlItem, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...obterDadosFormulario() })
    });
    limparFormulario();
    mostrarMensagem(dados.mensagem, "sucesso");
    await buscarTodas();
  } catch (erro) {
    mostrarMensagem(erro.message, "erro");
  }
}

async function alterarMovimentacao() {
  const id = Number(elementos.campoId.value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    mostrarMensagem("Informe o ID da movimentação que deseja alterar.", "erro");
    return;
  }

  try {
    const dadosAtuais = await requisitarApi(`${urlItem}/${id}`);
    const movimentacaoAtual = dadosAtuais.movimentacao;
    const dadosFormulario = obterDadosFormulario();
    const movimentacaoAtualizada = {
      produto: dadosFormulario.produto || movimentacaoAtual.produto,
      tipoMovimentacao: dadosFormulario.tipoMovimentacao || movimentacaoAtual.tipoMovimentacao,
      quantidade: dadosFormulario.quantidade === ""
        ? movimentacaoAtual.quantidade
        : dadosFormulario.quantidade,
      responsavel: dadosFormulario.responsavel || movimentacaoAtual.responsavel
    };

    const dados = await requisitarApi(`${urlItem}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(movimentacaoAtualizada)
    });
    limparFormulario();
    mostrarMensagem(dados.mensagem, "sucesso");
    await buscarTodas();
  } catch (erro) {
    mostrarMensagem(erro.message, "erro");
  }
}

async function deletarMovimentacao(id) {
  if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
    mostrarMensagem("Informe um ID válido para remover a movimentação.", "erro");
    return;
  }

  try {
    const dados = await requisitarApi(`${urlItem}/${id}`, { method: "DELETE" });
    if (Number(elementos.campoId.value) === Number(id)) {
      limparFormulario();
    }
    mostrarMensagem(dados.mensagem, "sucesso");
    await buscarTodas();
  } catch (erro) {
    mostrarMensagem(erro.message, "erro");
  }
}

async function selecionarParaEdicao(id) {
  try {
    const dados = await requisitarApi(`${urlItem}/${id}`);
    const movimentacao = dados.movimentacao;
    elementos.campoId.value = movimentacao.id;
    elementos.campoProduto.value = movimentacao.produto;
    elementos.campoTipoMovimentacao.value = movimentacao.tipoMovimentacao;
    elementos.campoQuantidade.value = movimentacao.quantidade;
    elementos.campoResponsavel.value = movimentacao.responsavel;
    mostrarMensagem(`Editando movimentação #${movimentacao.id}.`, "sucesso");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (erro) {
    mostrarMensagem(erro.message, "erro");
  }
}

elementos.botaoCriar.addEventListener("click", criarMovimentacao);
elementos.botaoBuscar.addEventListener("click", () => buscarTodas(true));
elementos.botaoAlterar.addEventListener("click", alterarMovimentacao);
elementos.botaoDeletar.addEventListener("click", () => deletarMovimentacao(elementos.campoId.value));
elementos.botaoLimpar.addEventListener("click", () => {
  limparFormulario();
  ocultarMensagem();
});

elementos.corpoTabela.addEventListener("click", (evento) => {
  const botao = evento.target.closest("button[data-acao]");
  if (!botao) {
    return;
  }

  if (botao.dataset.acao === "editar") {
    selecionarParaEdicao(botao.dataset.id);
  } else if (botao.dataset.acao === "excluir") {
    deletarMovimentacao(botao.dataset.id);
  }
});

buscarTodas();
