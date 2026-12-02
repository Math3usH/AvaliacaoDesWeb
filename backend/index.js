import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import arrayList from "./repository/index.js";

const app = express();
const caminhoBackend = path.dirname(fileURLToPath(import.meta.url));
const caminhoFrontend = path.resolve(caminhoBackend, "../frontend");

app.use(express.json());
app.use(cors());
app.use(express.static(caminhoFrontend));

function validarId(valor) {
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validarMovimentacao(dados) {
  const produto = typeof dados.produto === "string" ? dados.produto.trim() : "";
  const responsavel = typeof dados.responsavel === "string" ? dados.responsavel.trim() : "";
  const quantidade = Number(dados.quantidade);

  if (!produto) {
    return { erro: "Informe o nome do produto." };
  }

  if (!["entrada", "saida"].includes(dados.tipoMovimentacao)) {
    return { erro: "O tipo deve ser entrada ou saida." };
  }

  if (!Number.isSafeInteger(quantidade) || quantidade <= 0) {
    return { erro: "A quantidade deve ser um número inteiro maior que zero." };
  }

  if (!responsavel) {
    return { erro: "Informe o responsável pela movimentação." };
  }

  return {
    movimentacao: {
      produto,
      tipoMovimentacao: dados.tipoMovimentacao,
      quantidade,
      responsavel
    }
  };
}

function calcularEstoque(movimentacoes = arrayList) {
  const saldos = new Map();

  movimentacoes.forEach((movimentacao) => {
    const chaveProduto = movimentacao.produto.trim().toLowerCase();
    if (!saldos.has(chaveProduto)) {
      saldos.set(chaveProduto, { produto: movimentacao.produto, saldo: 0 });
    }

    const itemEstoque = saldos.get(chaveProduto);
    itemEstoque.saldo += movimentacao.tipoMovimentacao === "entrada"
      ? movimentacao.quantidade
      : -movimentacao.quantidade;
  });

  return Array.from(saldos.values())
    .sort((a, b) => a.produto.localeCompare(b.produto, "pt-BR"));
}

function obterErroSaldoNegativo(movimentacoes) {
  const itemEstoque = calcularEstoque(movimentacoes).find((item) => item.saldo < 0);
  if (!itemEstoque) {
    return null;
  }

  return `A operação deixaria o saldo de "${itemEstoque.produto}" negativo (${itemEstoque.saldo} un.).`;
}

// C
app.post("/api/v1/movimentacao", (req, res) => {
  const corpo = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : {};
  const dadosValidados = validarMovimentacao(corpo);

  if (dadosValidados.erro) {
    return res.status(400).send({ erro: dadosValidados.erro });
  }

  const id = validarId(corpo.id);
  if (!id) {
    return res.status(400).send({ erro: "Informe um ID inteiro positivo para a movimentação." });
  }

  if (arrayList.some((item) => Number(item.id) === id)) {
    return res.status(409).send({ erro: "Já existe uma movimentação com esse ID." });
  }

  const movimentacao = { id, ...dadosValidados.movimentacao };
  const erroSaldo = obterErroSaldoNegativo([...arrayList, movimentacao]);
  if (erroSaldo) {
    return res.status(409).send({ erro: erroSaldo });
  }

  arrayList.push(movimentacao);
  return res.status(201).send({
    mensagem: "Movimentação registrada com sucesso.",
    movimentacao
  });
});

// R
app.get("/api/v1/movimentacoes", (req, res) => {
  res.send({
    movimentacoes: arrayList,
    estoque: calcularEstoque()
  });
});

app.get("/api/v1/movimentacao/:id", (req, res) => {
  const id = validarId(req.params.id);
  if (!id) {
    return res.status(400).send({ erro: "O ID deve ser um número inteiro positivo." });
  }

  const movimentacao = arrayList.find((item) => Number(item.id) === id);
  if (!movimentacao) {
    return res.status(404).send({ erro: "Movimentação não encontrada." });
  }

  return res.send({ movimentacao });
});

// U
app.put("/api/v1/movimentacao/:id", (req, res) => {
  const id = validarId(req.params.id);
  if (!id) {
    return res.status(400).send({ erro: "O ID deve ser um número inteiro positivo." });
  }

  const indice = arrayList.findIndex((item) => Number(item.id) === id);
  if (indice === -1) {
    return res.status(404).send({ erro: "Movimentação não encontrada." });
  }

  const corpo = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : {};
  const dadosValidados = validarMovimentacao(corpo);
  if (dadosValidados.erro) {
    return res.status(400).send({ erro: dadosValidados.erro });
  }

  const movimentacao = { id, ...dadosValidados.movimentacao };
  const movimentacoesAtualizadas = arrayList.map((item, posicao) =>
    posicao === indice ? movimentacao : item
  );
  const erroSaldo = obterErroSaldoNegativo(movimentacoesAtualizadas);
  if (erroSaldo) {
    return res.status(409).send({ erro: erroSaldo });
  }

  arrayList[indice] = movimentacao;
  return res.send({
    mensagem: "Movimentação alterada com sucesso.",
    movimentacao
  });
});

// D
app.delete("/api/v1/movimentacao/:id", (req, res) => {
  const id = validarId(req.params.id);
  if (!id) {
    return res.status(400).send({ erro: "O ID deve ser um número inteiro positivo." });
  }

  const indice = arrayList.findIndex((item) => Number(item.id) === id);
  if (indice === -1) {
    return res.status(404).send({ erro: "Movimentação não encontrada." });
  }

  const movimentacoesAtualizadas = arrayList.filter((item, posicao) => posicao !== indice);
  const erroSaldo = obterErroSaldoNegativo(movimentacoesAtualizadas);
  if (erroSaldo) {
    return res.status(409).send({ erro: erroSaldo });
  }

  arrayList.splice(indice, 1);
  return res.send({ mensagem: "Movimentação removida com sucesso." });
});

app.use((erro, req, res, next) => {
  if (erro instanceof SyntaxError && erro.status === 400 && "body" in erro) {
    return res.status(400).send({ erro: "O corpo da requisição contém JSON inválido." });
  }

  return next(erro);
});

app.listen(3000, () => {
  console.log("servidor rodando na porta 3000");
});
