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
- Relatório individual e os dias grátis de quem ainda está sem o par: hoje o plano começa só com o casal vinculado
- Login real, assinatura, sinal de idade das lojas e trava por rosto ou digital
- Agente de IA que responde a quem contesta (hoje a conversa usa perguntas prontas, e o pedido fica só no aparelho)
- Pergunta "Gostei / Não gostei" por sessão, para medir as descobertas
- Painel da equipe, contador anônimo do teste grátis e comparação de versões
- Filtro de saúde, religião e vida sexual no texto livre: hoje saem só contatos e o apelido do par
- Teste em aparelho real. No Android, o botão da notificação abre o app em vez de exigir desbloqueio no próprio aviso
- Convite entre dois celulares: página do link (`config.convite.pagina`), código entregue pela Play Store (Install Referrer) e conferência do minuto no servidor. Falha da página ou do servidor durante o minuto conta como prazo cumprido. Totais por passo do convite, sem ligar a quem convidou. Nunca identificar alguém pelo aparelho ou pela internet

## Widget de sol e nuvem

- Android: `modules/widget-sol-nuvem/android`. iPhone (iOS 17 ou mais novo): `targets/widget` e `modules/widget-sol-nuvem/ios`
- O toque fica no aparelho e entra no app quando ele abre. O widget nunca mostra a resposta
- Android: o app inteiro compila (`expo prebuild`, depois `./gradlew :app:assembleRelease` com Java 17). O widget nunca rodou em aparelho
- iPhone: o Swift nunca foi compilado. Falta um Mac ou serviço de compilação e `ios.appleTeamId`

## Planos

- Preços e quantidades em `config.assinatura.planos`; regras em `src/core/assinatura.ts`. Na prévia, assinar é simulado
- Falta: produtos nas lojas, contagem de conversas por mês, intervalo de 5 horas, créditos e os totais de cobrança. Isso precisa ser conferido no servidor

## Descobertas e celebrações

Os 70 textos ficam em `src/content/descobertas.ts` e as peças visuais em `src/ui/prazer.tsx`. As regras de quando mostrar ficam em `src/core/descobertas.ts`: nada aparece com risco, relato de sofrimento ou checagem pendente, e o efeito é igual para qualquer resposta ou nível.
