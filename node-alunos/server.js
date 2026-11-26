require("dotenv").config();

const express = require("express");
const path = require("path");
const mysql = require("mysql2/promise");

const app = express();
const porta = Number(process.env.PORT || 3000);

const banco = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "atividade_sql_alunos",
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true
});

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", async (req, res) => {
  try {
    const [linhas] = await banco.execute("SELECT DATABASE() AS banco");

    res.json({
      conectado: true,
      banco: linhas[0].banco
    });
  } catch (erro) {
    console.error(erro);

    res.status(500).json({
      conectado: false,
      erro: "Não foi possível conectar ao banco."
    });
  }
});

app.get("/api/alunos", async (req, res) => {
  try {
    const [alunos] = await banco.execute(
      "SELECT id, nome, sobrenome, idade, genero, curso, nota_media, data_matricula, cidade, estado, bolsista, horas_estudo_semana FROM Alunos ORDER BY id DESC"
    );

    res.json(alunos);
  } catch (erro) {
    console.error(erro);

    res.status(500).json({
      erro: "Erro ao buscar os alunos. Confira o servidor e o banco."
    });
  }
});

app.post("/api/alunos", async (req, res) => {
  const dados = req.body || {};

  const camposTexto = [
    "nome",
    "sobrenome",
    "genero",
    "curso",
    "data_matricula",
    "cidade",
    "estado"
  ];

  const faltando = camposTexto.some(campo =>
    dados[campo] === undefined ||
    String(dados[campo]).trim() === ""
  );

  if (faltando) {
    return res.status(400).json({
      erro: "Preencha todos os campos."
    });
  }

  const idade = Number(dados.idade);
  const nota = Number(dados.nota_media);
  const horas = Number(dados.horas_estudo_semana);
  const bolsista = Number(dados.bolsista);

  if (!Number.isInteger(idade) || idade < 0 || idade > 255) {
    return res.status(400).json({
      erro: "A idade precisa ser um número inteiro válido."
    });
  }

  if (!Number.isFinite(nota) || nota < 0 || nota > 10) {
    return res.status(400).json({
      erro: "A nota deve ficar entre 0 e 10."
    });
  }

  if (!Number.isInteger(horas) || horas < 0 || horas > 255) {
    return res.status(400).json({
      erro: "Informe horas de estudo como número inteiro."
    });
  }

  if (![0, 1].includes(bolsista)) {
    return res.status(400).json({
      erro: "Selecione se o aluno é bolsista."
    });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dados.data_matricula))) {
    return res.status(400).json({
      erro: "A data deve estar no formato AAAA-MM-DD."
    });
  }

  if (String(dados.estado).trim().length !== 2) {
    return res.status(400).json({
      erro: "Informe a sigla do estado com duas letras."
    });
  }

  try {
    const sql = "INSERT INTO Alunos (nome, sobrenome, idade, genero, curso, nota_media, data_matricula, cidade, estado, bolsista, horas_estudo_semana) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    const valores = [
      String(dados.nome).trim(),
      String(dados.sobrenome).trim(),
      idade,
      String(dados.genero).trim(),
      String(dados.curso).trim(),
      nota,
      dados.data_matricula,
      String(dados.cidade).trim(),
      String(dados.estado).trim().toUpperCase(),
      bolsista,
      horas
    ];

    const [resultado] = await banco.execute(sql, valores);

    res.status(201).json({
      mensagem: "Aluno cadastrado com sucesso.",
      id: resultado.insertId
    });
  } catch (erro) {
    console.error(erro);

    res.status(500).json({
      erro: "Erro ao cadastrar. Confira os dados e a tabela Alunos."
    });
  }
});

app.delete("/api/alunos/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      erro: "Informe um ID válido."
    });
  }

  try {
    const [resultado] = await banco.execute(
      "DELETE FROM Alunos WHERE id = ?",
      [id]
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        erro: "Não existe aluno com esse ID."
      });
    }

    res.json({
      mensagem: "Aluno excluído com sucesso."
    });
  } catch (erro) {
    console.error(erro);

    res.status(500).json({
      erro: "Erro ao excluir o aluno."
    });
  }
});

app.listen(porta, "127.0.0.1", () => {
  console.log("Aplicação disponível em http://localhost:" + porta);
});