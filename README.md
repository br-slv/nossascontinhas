# Finanças da Casa — Bruno e Família

Site simples e didático para gerenciar o dinheiro que entra e sai da conta da casa.

## Arquivos

- `index.html` — a página principal (estrutura e textos)
- `style.css` — o visual (cores, cartões, tabela, celular)
- `script.js` — a lógica (salvar, somar, filtrar, excluir, exportar)
- `README.md` — este guia

## O que o site faz

- **3 abas separadas:** 📊 Resumo, 💰 Entradas e 💸 Saídas — cada uma com seu próprio formulário e sua própria lista
- **Primeiro acesso:** na primeira vez em cada aparelho, o site pede o nome da pessoa. O nome fica salvo no navegador para sempre, e aparece automaticamente em todos os registros que ela fizer. Nunca precisa digitar de novo nesse aparelho. Para trocar, use o botão “Trocar nome” no topo.
- **Resumo com gráfico interativo:** mostra Saldo, Entradas e Saídas, e um gráfico de pizza por categoria. Dá para alternar entre “Ver Saídas — onde gastamos” e “Ver Entradas — de onde veio”. Passe o mouse / toque numa fatia para ver valor e %, clique numa fatia ou na legenda para ver todos os registros daquela categoria.
- Filtro por **mês** (vale para as 3 abas e para o gráfico)
- Lista de todos os registros, com botão Excluir
- Botão **“Ver com exemplo”** para testar com dados de exemplo
- Botão **Exportar CSV** para abrir no Excel / Google Planilhas
- Os dados e o nome ficam salvos no navegador (localStorage), sem precisar de login nem servidor

## Como subir no GitHub (GitHub Pages)

1. No GitHub, crie um repositório novo, por exemplo `financas-da-casa`. Deixe público.
2. Clique em **Add file → Upload files** e envie `index.html`, `style.css` e `script.js` (os 3 na raiz, na mesma pasta).
3. Clique em **Commit changes**.
4. Vá em **Settings → Pages**.
5. Em **Branch**, escolha `main` e a pasta `/ (root)`. Clique em **Save**.
6. Aguarde 1 a 2 minutos. O endereço será algo como:
   `https://SEU-USUARIO.github.io/financas-da-casa/`

Pronto: é só abrir esse endereço no celular ou no computador e começar a registrar.

## Como usar no dia a dia

1. Toda vez que entrar dinheiro, registre como **Entrada**.
2. Toda vez que pagar algo, registre como **Saída**.
3. No fim do mês, filtre pelo mês e veja o saldo e o gráfico por categoria.
4. Conversem sobre a categoria que mais pesou e combinem um limite para o mês seguinte.

## Dica — regra 50 / 30 / 20

- Até 50% da renda: necessidades (moradia, contas, mercado)
- Até 30%: desejos (lazer, delivery)
- 20%: guardar ou pagar dívidas
