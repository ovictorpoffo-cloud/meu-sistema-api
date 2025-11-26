// ==========================================================
// 1. IMPORTS (SÓ UMA VEZ)
// ==========================================================
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt'); 
const { Pool } = require('pg');

// ==========================================================
// 2. CONFIGURAÇÃO (SÓ UMA VEZ)
// ==========================================================
const app = express();
app.use(cors());
app.use(express.json()); 

const port = 3000; // Defina sua porta

// ==========================================================
// CÓDIGO NOVO - CONEXÃO COM O RENDER (A NUVEM)
// ==========================================================
const connectionString = 'postgresql://meu_sistema_api_db_user:NxXelbGEJW1v2c1Fgg0KTGE0cvgkCOHF@dpg-d4jmfu6mcj7s73bld3ig-a.ohio-postgres.render.com/meu_sistema_api_db';

const pool = new Pool({
  connectionString: connectionString,
  // O Render exige SSL para conexões externas
  ssl: {
    rejectUnauthorized: false
  }
});
// ==========================================================


// ==========================================================
// 3. ROTAS (app.post, app.get, etc)
// ==========================================================

// ROTA 1: CRIAR USUÁRIO (REGISTRAR)
app.post('/usuarios', async (req, res) => {
    const { nome, email, senha } = req.body;

    if (!nome || !email || !senha) {
        return res.status(400).send('Nome, email e senha são obrigatórios.');
    }

    try {
        const saltRounds = 10; 
        const senhaHash = await bcrypt.hash(senha, saltRounds);

        const novoUsuario = await pool.query(
            'INSERT INTO public.usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id, nome, email',
            [nome, email, senhaHash]
        );
        res.status(201).json(novoUsuario.rows[0]);

    } catch (err) {
        if (err.code === '23505') { 
            return res.status(400).send('Este email já está cadastrado.');
        }
        console.error('Erro ao criar usuário', err);
        res.status(500).send('Erro no servidor');
    }
});

// ROTA 2: PESQUISAR E VALIDAR (LOGIN)
app.post('/login', async (req, res) => {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).send('Email e senha são obrigatórios.');
    }

    try {
        const resultado = await pool.query(
            'SELECT * FROM public.usuarios WHERE email = $1',
            [email]
        );

        if (resultado.rows.length === 0) {
            return res.status(401).send('Email ou senha inválidos.');
        }
        const usuario = resultado.rows[0];

        const senhaCorreta = await bcrypt.compare(senha, usuario.senha_hash);

        if (senhaCorreta) {
            res.status(200).json({
                message: 'Login bem-sucedido!',
                usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }
            });
        } else {
            res.status(401).send('Email ou senha inválidos.');
        }

    } catch (err) {
        console.error('Erro ao fazer login', err);
        res.status(500).send('Erro no servidor');
    }
});

// (Qualquer outra rota, como GET /usuarios, pode ir aqui)


// ==========================================================
// 4. LIGAR O SERVIDOR (SEMPRE POR ÚLTIMO)
// ==========================================================// ==========================================================
// ROTA 3: ROTA PARA VER TODOS OS USUÁRIOS (A TABELA)
// ==========================================================
// 🔒 ATENÇÃO: No mundo real, esta rota deveria ser protegida!
// Mas, para este exemplo, vamos deixá-la pública para seu pai ver.
app.get('/usuarios', async (req, res) => {
    try {
        // 1. Busca todos os usuários do banco
        const { rows } = await pool.query('SELECT id, nome, email FROM public.usuarios');
        // (Note que NUNCA enviamos a 'senha_hash' para o frontend!)
        
        // 2. Envia a lista como resposta JSON
        res.status(200).json(rows);

    } catch (err) {
        console.error('Erro ao buscar usuários', err);
        res.status(500).send('Erro no servidor');
    }
});
app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
    console.log('Pressione Ctrl+C no terminal para parar.');
});