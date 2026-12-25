/* Abre a prévia e cuida para ela nunca ficar em branco. Se a última abertura não terminou, ou se o app não aparecer, mostra o erro e uma saída. */
(function () {
  var MARCA = 'previa-abrindo';
  var erro = '';
  var guardar = function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { /* sem armazenamento */ } };
  var ler = function (k) { try { return localStorage.getItem(k); } catch (_) { return null; } };
  addEventListener('error', function (e) { erro = erro || e.message || 'Um arquivo da prévia não carregou.'; }, true);
  addEventListener('unhandledrejection', function (e) { erro = erro || String((e.reason && e.reason.message) || e.reason); });
  var raiz = document.getElementById('root');
  var apareceu = function () { return !document.getElementById('abrindo') && raiz.textContent.trim().length > 0; };

  function botao(texto, cheio, f) {
    var b = document.createElement('button');
    b.textContent = texto;
    b.style.cssText = 'font:600 17px system-ui,sans-serif;min-height:52px;border-radius:26px;border:1.5px solid #12263F;padding:0 20px;cursor:pointer;' + (cheio ? 'background:#12263F;color:#fff' : 'background:#fff;color:#12263F');
    b.onclick = f;
    return b;
  }
  function saida(motivo) {
    if (document.getElementById('saida')) return;
    var d = document.createElement('div');
    d.id = 'saida';
    d.style.cssText = 'position:fixed;inset:0;background:#fff;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:24px;max-width:480px;margin:auto';
    var h = document.createElement('h1');
    h.textContent = 'A prévia travou';
    h.style.cssText = 'font:600 28px system-ui,sans-serif;margin:0';
    var t = document.createElement('p');
    t.textContent = 'Toque em “Voltar a usar” para abrir Lua e Teo de novo. Se puder, mande um print desta tela.';
    t.style.margin = '0';
    var x = document.createElement('p');
    x.textContent = 'Detalhe do erro: ' + motivo;
    x.style.cssText = 'margin:0;font-size:13px';
    d.append(h, t, x, botao('Voltar a usar', true, function () {
      // O que estava guardado vai para uma cópia, para dar para estudar o erro.
      var antes = ler('estado-v1');
      guardar('estado-v1', null);
      guardar('percurso-v1', null);
      guardar('contador-v1', null);
      guardar('previa-13-semanas', null);
      if (antes) guardar('previa-com-erro', antes);
      guardar(MARCA, null);
      location.reload();
    }), botao('Tentar abrir como estava', false, function () { guardar(MARCA, null); location.reload(); }));
    document.body.appendChild(d);
  }

  if (ler(MARCA)) {
    guardar(MARCA, null);
    return saida('a última abertura não terminou.');
  }
  guardar(MARCA, 'sim');
  // Fechar a página antes de abrir não é travar. Uma página travada não chega a avisar que fechou.
  addEventListener('pagehide', function () { guardar(MARCA, null); });
  ['base.js', 'app.js'].forEach(function (nome) {
    var s = document.createElement('script');
    s.src = nome;
    s.async = false;
    document.body.appendChild(s);
  });
  var desde = Date.now();
  setInterval(function () {
    if (apareceu()) {
      guardar(MARCA, null);
      apareceu.jaFoi = true;
      // Internet lenta: se o app apareceu depois do aviso, o aviso sai.
      var aviso = document.getElementById('saida');
      if (aviso) aviso.remove();
      desde = Date.now();
    } else if (Date.now() - desde > (apareceu.jaFoi ? 1500 : 12000)) {
      guardar(MARCA, null);
      saida(erro || 'o app não apareceu.');
    }
  }, 300);
})();
