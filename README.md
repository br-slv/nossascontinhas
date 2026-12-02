# Nosso Financeiro — Bruno e Lilian

Primeira versão mobile-first de um controle financeiro familiar.

## O que já está incluído
- Cadastro e login individual por e-mail e senha (Supabase Auth).
- Resumo mensal com entradas, saídas e saldo.
- Cadastro de ganhos e gastos, com categoria, data e responsável.
- Gráfico simples de gastos por categoria.
- Marcação de lançamentos recorrentes.
- Cadastro e acompanhamento visual de metas.
- Navegação otimizada para celular.

## Importante sobre o compartilhamento
Esta primeira versão usa contas individuais e, por segurança, cada login enxerga apenas os próprios registros. **Bruno e Lilian ainda não verão automaticamente os lançamentos um do outro.** Para isso, a próxima etapa é criar o grupo familiar no banco, permitir convites e ajustar as políticas de acesso para que ambos compartilhem o mesmo orçamento. Não compartilhe uma senha entre vocês.

## Configuração

1. Crie um projeto em https://supabase.com/.
2. No painel, abra **SQL Editor**, cole o conteúdo de `supabase-schema.sql` e execute.
3. Em **Project Settings → API**, copie a Project URL e a chave `anon`/`publishable`.
4. Abra `app.js` e substitua:
   - `COLE_A_URL_DO_SUPABASE`
   - `COLE_A_CHAVE_ANON_PUBLICA`
5. No Supabase, em **Authentication → URL Configuration**, configure a URL do site depois de publicar. Durante testes locais, adicione também `http://localhost:...` às Redirect URLs.
6. Crie um repositório no GitHub e envie todos os arquivos desta pasta.
7. No GitHub, entre em **Settings → Pages**, selecione **Deploy from a branch**, escolha `main` e `/root`, e salve.
8. Abra o endereço publicado no celular. Crie sua conta e depois a conta da Lilian.

## Teste local
Como o login usa Supabase e o navegador pode bloquear alguns recursos em `file://`, rode um servidor local, por exemplo:
`python -m http.server 8000`
Depois abra `http://localhost:8000`.

## Próximas melhorias recomendadas
1. Criar `households` e `household_members`, com convite para o cônjuge.
2. Alterar RLS para liberar dados apenas aos membros do mesmo grupo familiar.
3. Implementar recorrência automática com função agendada e evitar lançamentos duplicados.
4. Permitir aportes nas metas e atualizar `current_amount`.
5. Criar edição de lançamentos, filtros e exportação.

## Segurança
- Nunca publique a chave `service_role` no site. Use somente a chave pública `anon`/`publishable`.
- A segurança dos dados depende das políticas RLS. Não remova as políticas do banco.
- GitHub Pages hospeda arquivos estáticos; autenticação e dados ficam no Supabase.
