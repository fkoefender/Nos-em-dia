// Monta a prévia de um arquivo só: `npm run previa` gera previa/index.html e previa/app.js.
import { execSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const tmp = 'dist-previa';
rmSync(tmp, { recursive: true, force: true });
execSync(`npx expo export -p web --output-dir ${tmp}`, { stdio: 'inherit' });
const pasta = join(tmp, '_expo/static/js/web');
let js = readFileSync(join(pasta, readdirSync(pasta).find((f) => f.endsWith('.js'))), 'utf8');
js = js.replace(/(["'])\/assets\/[^"']+?\.(?:ttf|png)\1/g, (t) => {
  const arquivo = join(tmp, decodeURIComponent(t.slice(1, -1).split('?')[0]));
  return JSON.stringify(`data:${arquivo.endsWith(".png") ? "image/png" : "font/ttf"};base64,${readFileSync(arquivo).toString('base64')}`);
});
if (js.includes('"/assets/')) throw new Error('Sobrou um arquivo externo na prévia');
rmSync('previa', { recursive: true, force: true });
mkdirSync('previa');
writeFileSync('previa/app.js', js);
// O casal inventado da simulação de 13 semanas. Fica fora do app: só a prévia carrega este arquivo. Nos testes locais (file:) ele não abre sozinho.
writeFileSync('previa/base.js', `globalThis.casal13=${readFileSync('scripts/casal-13-semanas.json', 'utf8').trim()};globalThis.casal13.abrir=location.protocol!=='file:';\n`);
copyFileSync('scripts/abrir-previa.js', 'previa/abrir.js');
writeFileSync(
  'previa/index.html',
  `<!DOCTYPE html>
<html lang="pt-BR" translate="no">
<head>
<meta charset="utf-8">
<meta name="google" content="notranslate">
<title>Nós em Dia</title>
<meta name="claude:search" content="Prévia navegável de um aplicativo de celular para casais, em português. A pessoa responde perguntas com cenas do dia a dia, vê o nível de cada tema em dois círculos que se aproximam ou se afastam, responde perguntas para puxar conversa com o par, abre o retrato e a história. Respostas inventadas, guardadas só no navegador.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html,body{height:100%;margin:0;background:#fff;color:#521436;color-scheme:light}
body{overflow:hidden;font:16px/1.5 system-ui,sans-serif}
#root{display:flex;height:100%}
#abrindo{margin:auto;padding:24px}
:focus-visible{outline:3px solid #FF8A7A;outline-offset:2px}
textarea:focus-visible,input:focus-visible{outline:none}
</style>
</head>
<body>
<div id="root"><p id="abrindo">Abrindo Nós em Dia…</p></div>
<script src="abrir.js"></script>
</body>
</html>
`,
);
rmSync(tmp, { recursive: true, force: true });
