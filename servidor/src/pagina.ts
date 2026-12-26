import { CONVITE, NOME_APP, PAGINA_CONVITE, SO_ANDROID } from '../../src/content/textos';
import { config } from '../../src/core/config';
import { porExtenso } from '../../src/ui/tempo';

export type Lojas = { android: string; iphone: string };

/** Sem o apelido de quem convidou, sem script, sem rastreador. O código aparece para quem precisar digitar. */
export function paginaDoConvite(codigo: string, vale: boolean): string {
  const { ligada, segundos, dias } = config.convite.semana;
  const meio = vale
    ? `<h1>Você recebeu um convite para o ${NOME_APP}</h1>
<p>${PAGINA_CONVITE.texto(config.assinatura.diasGratis)}</p>
<p>${SO_ANDROID}</p>
${ligada ? `<p class="aviso">${PAGINA_CONVITE.extra(porExtenso(segundos), dias)}</p>` : ''}
<a class="botao" href="/c/${codigo}/baixar">Baixar o app</a>
<p>Se o app pedir o convite, digite este código:</p>
<p class="codigo">${codigo}</p>
${CONVITE.oQueE.map((t) => `<p>${t}</p>`).join('\n')}`
    : `<h1>Este convite não vale mais</h1>
<p>Um convite vale ${config.convite.dias} dias e serve uma vez. Se quiser, peça outro a quem enviou.</p>`;
  return moldura(meio);
}

/** Pedida pelo Google Play: diz o nome do app, como apagar e o que a lei manda guardar. */
export function paginaDeApagar(contato: string): string {
  return moldura(`<h1>Apagar sua conta e seus dados do ${NOME_APP}</h1>
<h2>Pelo app</h2>
<p>Abra o ${NOME_APP}, toque em <b>Você</b>, depois em <b>Apagar tudo</b> e confirme. Acontece na hora.</p>
${contato ? `<h2>Sem o app</h2>\n<p>Escreva para <a href="mailto:${contato}">${contato}</a> com o assunto “Apagar minha conta”. Respondemos em até ${config.conferencia.dias} dias.</p>\n` : ''}<h2>O que é apagado</h2>
<p>Respostas, frases, pedidos, o registro dos seus toques e a ligação com seu par. Seu par fica só com o que é dele.</p>
<h2>O que fica, por lei</h2>
<p>A data, a hora e o endereço de internet de cada acesso ficam por 6 meses. A prova dos seus aceites fica por ${config.retencao.aceiteAnos} anos, sem respostas.</p>`);
}

export function moldura(meio: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${NOME_APP}</title>
<style>
body{margin:0;background:#FDE4EC;color:#521436;font:18px/1.55 system-ui,sans-serif}
main{max-width:30rem;margin:auto;padding:2.5rem 1.25rem}
h1{font-size:1.9rem;line-height:1.15;text-wrap:balance}
h2{font-size:1.2rem;margin-top:2rem}
a{color:inherit}
.botao{color:#fff}
.aviso{background:#FFF0D2;border-radius:1rem;padding:1rem}
.botao{display:block;background:#521436;color:#fff;text-align:center;text-decoration:none;font-weight:700;border-radius:2rem;padding:1rem;margin:1.5rem 0}
.botao:focus-visible{outline:3px solid #FF8A7A;outline-offset:3px}
button.botao{width:100%;border:0;font:inherit;font-weight:700;cursor:pointer}
.leve{background:none;border:0;color:inherit;font:inherit;text-decoration:underline;padding:.8rem 0;margin-top:2rem;cursor:pointer}
label{display:block;font-weight:700;margin-top:1rem}
input,textarea{display:block;box-sizing:border-box;width:100%;margin-top:.3rem;padding:.8rem;border:2px solid #521436;border-radius:1rem;background:#fff;color:inherit;font:inherit}
blockquote{margin:1rem 0;padding:1rem;border-radius:1rem;background:#fff;white-space:pre-wrap;overflow-wrap:anywhere}
ul{list-style:none;padding:0}
li a{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 1rem;margin:.6rem 0;padding:1rem;border-radius:1rem;background:#fff;text-decoration:none}
li b{flex-basis:100%}
.ja{font-weight:700}
.codigo{font-size:2rem;font-weight:700;letter-spacing:.3em}
</style>
</head>
<body><main>
${meio}
</main></body>
</html>
`;
}
