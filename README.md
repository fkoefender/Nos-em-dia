# Nós em Dia

App para casais, iPhone e Android, feito com Expo (React Native) e TypeScript.

- `npm run teste`: regras do app (níveis, segurança, avisos, relatório, percurso)
- `npm run tipos`: verificação de tipos
- `npm run previa`: gera `previa/`, uma versão para abrir no navegador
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
- Login real, assinatura, sinal de idade das lojas, widget e trava por rosto ou digital
- Painel da equipe, contador anônimo do teste grátis e comparação de versões
- Filtro de saúde, religião e vida sexual no texto livre: hoje saem só contatos e o apelido do par
- Teste em aparelho real. No Android, o botão da notificação abre o app em vez de exigir desbloqueio no próprio aviso
