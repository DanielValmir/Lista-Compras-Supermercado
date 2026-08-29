# Lista de Compras Compartilhada

PWA para duas pessoas (um casal) compartilharem uma lista de supermercado com
sincronização em tempo real: um marca um item no celular, o outro vê a mudança na hora.
É um projeto de aprendizado de stack web, feito por alguém vindo de Delphi/Firebird/SQL —
o código evita "mágica" de framework e prefere ser explícito.

## Funcionalidades

- Lista de itens sincronizada em tempo real entre os aparelhos do grupo
- Grupo formado por **código de convite** (a outra pessoa entra digitando o código)
- Categorias customizáveis (o grupo já nasce com 7 categorias padrão)
- Dedup de itens: adicionar um nome que já existe reaproveita a linha em vez de duplicar
- Soft delete: itens e categorias nunca são apagados de verdade do banco
- Tema claro/escuro (segue o sistema quando não escolhido)
- Instalável como PWA (adicionar à tela inicial)

## Stack

- **React 19 + Vite 8** no frontend
- **Supabase** no backend: Postgres + Auth + Realtime
- **vite-plugin-pwa** para o manifest e service worker
- **oxlint** para lint
- Sem router e sem biblioteca de estado global — proposital, a navegação é um `useState`
  com o nome da tela em `src/App.jsx`

## Pré-requisitos

- Node.js **20.19+** ou **22.12+** (exigência do Vite 8)
- npm
- Conta gratuita no [Supabase](https://supabase.com)

## Instalação

1. Clone e instale as dependências:

   ```bash
   git clone https://github.com/DanielValmir/<repo>.git
   cd <repo>
   npm install
   ```

2. Crie um projeto novo no Supabase.

3. No **SQL Editor** do Supabase, rode os scripts de `sql/` **nesta ordem** (cada arquivo
   depende dos anteriores):

   ```
   setup.sql
   ajuste_grupo_nome.sql
   seguranca_limites_grupo.sql
   rls_categorias_update_delete.sql
   soft_delete_categorias.sql
   validacao_categoria_nome.sql
   adicionar_categoria_atomica.sql
   ```

   Os arquivos `teste_*.sql` são provas de RLS (opcionais) e `seed_lista_usuario.sql` é um
   semeador de dados de desenvolvimento (opcional). Ambos têm um UUID placeholder
   `00000000-...` para você trocar pelo seu (`select auth.uid()`).

4. Copie o exemplo de variáveis de ambiente e preencha:

   ```bash
   cp .env.example .env
   ```

   - `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` ficam em **Settings → API** no painel
     do Supabase.

5. Rode em desenvolvimento:

   ```bash
   npm run dev
   ```

## Guia rápido de uso

1. Crie sua conta na tela de login.
2. Crie um grupo — ele já vem com as 7 categorias padrão.
3. Copie o **código de convite** do grupo.
4. A outra pessoa cria a conta dela e entra no grupo com esse código.
5. Adicione itens, escolha a categoria, marque como comprado.
6. Abra o app nos dois aparelhos e veja a lista sincronizando em tempo real.

## Scripts npm

| Script            | O que faz                          |
|-------------------|------------------------------------|
| `npm run dev`     | Servidor de desenvolvimento (Vite) |
| `npm run build`   | Build de produção                  |
| `npm run lint`    | Lint com oxlint                    |
| `npm run preview` | Prévia do build de produção        |

## Estrutura de pastas

```
src/
  App.jsx              navegação (string de estado, sem router)
  components/          componentes compartilhados (Header)
  hooks/
    useItensRealtime.js  dono do array de itens + canal Realtime + updates otimistas
  lib/
    supabase.js        instância única do cliente Supabase
    tema.js            hook de tema claro/escuro (localStorage + prefers-color-scheme)
  screens/             uma tela por arquivo (Login, Lista, AdicionarItem, Categorias, Onboarding)
  index.css            estilos + tokens de tema
sql/                   migrações sequenciais rodadas à mão + provas de RLS
DESIGN.md              tokens de cor/espaçamento/tipografia e regras de UI
especificacao-lista-compras.md   spec completa do produto
```

## Nota sobre segurança

A `VITE_SUPABASE_ANON_KEY` é **pública por design** — ela vai no bundle do frontend. A
segurança real é feita por **RLS (Row Level Security) no Postgres**: toda policy é escopada
à participação em `usuarios_grupos` via `auth.uid()`, então um cliente só enxerga e altera
dados dos grupos de que participa. O update de `itens` ainda é restrito por coluna, para o
cliente não conseguir reescrever `nome`/`grupo_id`.

**Nunca commite o `.env`** — ele já está no `.gitignore`.

## Licença

[MIT](LICENSE) — Copyright (c) 2026 Daniel Valmir
