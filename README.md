# Nós em Dia

App para casais, iPhone e Android, feito com Expo (React Native) e TypeScript.

- `npm run teste`: regras do app (níveis, segurança, avisos, relatório, percurso)
- `npm run tipos`: verificação de tipos
- `npm run previa`: gera `previa/`, demonstração no navegador, só para demonstração. O produto é apenas iPhone e Android: não haverá versão web
- `npm run ios` e `npm run android`: exigem uma compilação própria; o Expo Go não traz o banco cifrado

## Onde está cada coisa

- `src/core`: regras puras, sem tela. O servidor usa esta mesma pasta
- `src/core/config.ts`: cortes, prazos e quantidades, que mudam sem nova versão
- `src/content`: as 150 perguntas e os textos. Colunas internas do documento (Base, Invertida) não entram no app
- `src/telas` e `src/ui`: telas e componentes
- `src/nativo`: banco cifrado e notificações. Os arquivos `.web.ts` são as versões da prévia

## O que esta versão ainda não tem

- Servidor no ar: o código está pronto em `servidor/` e só foi testado em máquina de desenvolvimento, com dados inventados
- IA de verdade: os pedidos foram testados com uma API de mentira. Falta medir a qualidade e o custo das respostas reais antes de abrir
- Lembrete único do convite, no 5º dia sem o par: está no documento e ainda não existe no app
- Compra de créditos e assinatura: a conta é do servidor (`creditar`), mas falta o recibo das lojas
- Cópia de segurança cifrada com chave só da pessoa
- Aviso no celular quando o par responde (push). Hoje o app pergunta ao servidor enquanto está aberto
- Botão para baixar os dados em arquivo (a rota `/v1/baixar` existe; na tela aparecem só os do aparelho) e a pergunta depois de 12 meses sem uso
- Dias grátis de quem ainda está sem o par: hoje o plano começa só com o casal vinculado
- Login real, assinatura, sinal de idade das lojas e trava por rosto ou digital
- Pergunta "Gostei / Não gostei" por sessão, para medir as descobertas
- Painel da equipe, envio do contador anônimo do teste grátis (hoje ele fica só no aparelho) e comparação de versões
- Filtro de saúde, religião e vida sexual no texto livre: hoje saem só contatos e o apelido do par
- Teste em aparelho real. No Android, o botão da notificação abre o app em vez de exigir desbloqueio no próprio aviso
- Convite: domínio próprio em `config.convite.pagina`, leitura do código entregue pela Play Store (Install Referrer) e abertura do app direto pelo link. Nunca identificar alguém pelo aparelho ou pela internet

## Servidor

Pasta `servidor/`, em Node 22 e Postgres. Roda os mesmos comandos do app (`src/core/comandos.ts`) e tem a última palavra. O app aplica cada comando na hora e guarda uma fila (`src/ui/sinc.ts`), que segue quando há internet.

- `npm install`, `npm run teste`, `npm run montar` e `npm run iniciar`, dentro de `servidor/`
- Os dados de cada casal ficam em um documento cifrado. Conta e respostas usam chaves diferentes. Respostas só chegam depois de os dois permitirem os níveis, e um aparelho nunca recebe as respostas do outro (`src/core/visao.ts`)
- Registro de uso (`src/core/toques.ts`, tabela `percursos`): só de quem aceitou, por um código próprio. O aparelho manda o que é da pessoa e apaga; telas do casal só são gravadas com os dois aceites e, sem eles, são descartadas ao chegar, com a mesma resposta. Nenhum aparelho recebe a escolha do outro. Os registros técnicos da hospedagem não devem guardar o corpo nem o tamanho desses envios
- O servidor não guarda o texto das conversas separadas. Texto com sinal de violência ou de risco não sai do aparelho
- Toda fala da IA passa por `conferirLinha` e pelo formato; se não passar, entra uma pergunta pronta

Variáveis, sempre fora do repositório:

| Nome | Para quê |
| --- | --- |
| `DATABASE_URL` | Postgres |
| `CHAVE_RESPOSTAS`, `CHAVE_LIGACAO` | duas chaves diferentes de 32 bytes em base64 (`openssl rand -base64 32`). Perder uma delas é perder os dados |
| `IA_MODELO`, `ANTHROPIC_API_KEY` | sem elas, só perguntas prontas |
| `AJUSTES` | arquivo JSON com números de `config.ts` a trocar |
| `LOJA_ANDROID`, `LOJA_IPHONE` | endereços da página do convite |
| `CONTATO` | e-mail público na página `/apagar`, para quem não tem mais o app. O Google Play exige esse caminho |
| `PROXIES` | quantos intermediários confiáveis existem na frente |
| `ORIGEM_DEMONSTRACAO` | só para testar no navegador; vazia em produção |

No app: `EXPO_PUBLIC_SERVIDOR` (endereço) e `EXPO_PUBLIC_PREVIA=nao`. Sem as duas, sai a prévia, com as duas pessoas no mesmo aparelho.

## Google Play

- Primeiro lançamento só no Android. O código do iPhone fica como está, para depois
- Pronto: apagar conta e dados no app (Você, Apagar tudo) e a página `/apagar`; botão para denunciar uma fala da IA; preço, período e renovação na tela de planos; aceites só por toque
- Falta: publicar a Política de privacidade e preencher `config.links`, `CONTATO`, a assinatura do app para a loja e o formulário de segurança dos dados
- As respostas da checagem de segurança nunca saem do aparelho. Elas aparecem na criação e, depois, só em Ajuda. Ao servidor vai só se o resultado do casal deve ficar suspenso, sem data; isso precisa ser declarado

## Widget de sol e nuvem

- Android: `modules/widget-sol-nuvem/android`. iPhone (iOS 17 ou mais novo): `targets/widget` e `modules/widget-sol-nuvem/ios`
- O toque fica no aparelho e entra no app quando ele abre. O widget nunca mostra a resposta
- Android: o app inteiro compila (`expo prebuild`, depois `./gradlew :app:assembleRelease` com Java 17). O widget nunca rodou em aparelho
- iPhone: o Swift nunca foi compilado. Falta um Mac ou serviço de compilação e `ios.appleTeamId`

## Planos

- Preços e quantidades em `config.assinatura.planos`; regras em `src/core/assinatura.ts`. Na prévia, assinar é simulado
- O limite de conversas, as 5 horas e os créditos ficam em `src/core/conversas.ts`; o servidor tem a última palavra. Falta criar os produtos nas lojas

## Descobertas e celebrações

Os 70 textos ficam em `src/content/descobertas.ts` e as peças visuais em `src/ui/prazer.tsx`. As regras de quando mostrar ficam em `src/core/descobertas.ts`: nada aparece com risco, relato de sofrimento ou checagem pendente, e o efeito é igual para qualquer resposta ou nível.
