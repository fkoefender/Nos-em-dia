# Nós em Dia

App para casais, iPhone e Android, feito com Expo (React Native) e TypeScript.

- `npm run teste`: regras do app (níveis, segurança, avisos, relatório, percurso)
- `npm run tipos`: verificação de tipos
- `npm run previa`: gera `previa/`, demonstração no navegador, só para demonstração. O produto é apenas iPhone e Android: não haverá versão web
- `npm run ios` e `npm run android`: exigem uma compilação própria; o Expo Go não traz o banco cifrado

## Onde está cada coisa

- `src/core`: regras puras, sem tela. O servidor deve reutilizar esta pasta
- `src/core/config.ts`: cortes, prazos e quantidades, que mudam sem nova versão
- `src/content`: as 150 perguntas e os textos. Colunas internas do documento (Base, Invertida) não entram no app
- `src/telas` e `src/ui`: telas e componentes
- `src/nativo`: banco cifrado e notificações. Os arquivos `.web.ts` são as versões da prévia

## O que esta versão ainda não tem

- Servidor: hoje as duas pessoas vivem no mesmo aparelho (`config.previa`). O cálculo do casal precisa ir para o servidor, porque um aparelho nunca pode receber as respostas do outro
- IA: as conversas usam perguntas prontas. Toda resposta da IA passa por `conferirLinha` e `lerSinais`
- Dados do par: até os dois aceitarem, respostas só no aparelho, com cópia de segurança opcional e cifrada com chave que a empresa não tem; o servidor só calcula depois do aceite dos dois. À empresa de IA nunca vão apelido, login, checagem de segurança, respostas do par nem o código do painel
- Baixar os próprios dados em arquivo (hoje só aparecem na tela) e a pergunta depois de 12 meses sem uso
- No servidor, a limpeza por prazo (`config.retencao`) precisa rodar na data, mesmo com o app fechado
- Relatório individual e os 14 dias de quem ainda está sem o par: hoje o plano começa só com o casal vinculado
- Login real, assinatura, sinal de idade das lojas, widget e trava por rosto ou digital
- Agente de IA que responde a quem contesta (hoje a conversa usa perguntas prontas, e o pedido fica só no aparelho)
- Pergunta "Gostei / Não gostei" por sessão, para medir as descobertas
- Painel da equipe, contador anônimo do teste grátis e comparação de versões
- Filtro de saúde, religião e vida sexual no texto livre: hoje saem só contatos e o apelido do par
- Teste em aparelho real. No Android, o botão da notificação abre o app em vez de exigir desbloqueio no próprio aviso

## Descobertas e celebrações

Os 70 textos ficam em `src/content/descobertas.ts` e as peças visuais em `src/ui/prazer.tsx`. As regras de quando mostrar ficam em `src/core/descobertas.ts`: nada aparece com risco, relato de sofrimento ou checagem pendente, e o efeito é igual para qualquer resposta ou nível.
