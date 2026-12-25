/**
 * Textos das descobertas e celebrações, 5 para cada momento.
 * Para trocar um texto, basta mexer aqui. O que está entre chaves vem de dados verdadeiros:
 * se faltar o dado, o app usa outro texto do mesmo momento.
 */
export const DESCOBERTAS = {
  metade: [
    'Você passou da metade.',
    'Cinco já foram. Faltam cinco.',
    'Metade do desenho já apareceu.',
    'Você está na segunda metade. Siga no seu ritmo.',
    'Mais cinco perguntas, e este tema fica completo.',
  ],
  fimGrupo1: [
    'Dez de dez. O desenho está completo.',
    'Pronto! Seu primeiro tema está completo.',
    'Você tirou um tempo para pensar em vocês. O primeiro tema está pronto.',
    'Primeiro tema completo. O próximo começa quando você quiser.',
    'Dez respostas suas, no seu ritmo.',
  ],
  resumo: [
    'Uma das cenas mais próximas que você marcou foi “{cenaProxima}”.',
    'Sobre o que sente, você marcou “{cenaSente}”. Sobre o que faz, “{cenaFaz}”. O que você percebe ao ler as duas juntas?',
    'Quando o assunto foi “{tema}”, você escolheu “{cena}”. Você esperava essa resposta?',
    'Hoje você escolheu “{cenaBoa}”. Daqui a um tempo, dá para ver se a escolha mudou.',
    'De tudo o que você marcou hoje, o que mais chamou a sua atenção?',
  ],
  login: [
    'Quer guardar este cartão? Ele é o primeiro da sua história.',
    'Guarde suas respostas e continue de onde parou.',
    'Sua história começou hoje. Quer salvar esta página?',
    'Com o login e a cópia de segurança, suas respostas continuam aqui se você trocar de celular.',
    'Um lugar só seu para voltar a estas respostas quando quiser.',
  ],
  espera: [
    'Uma pergunta só para você: qual momento de vocês você gostaria de repetir?',
    'Uma pergunta só para você: o que fez você sorrir nesta semana?',
    'Uma pergunta só para você: o que você gosta de fazer e quase não tem feito?',
    'Uma pergunta só para você: que assunto você gostaria de conversar com calma?',
    'Uma pergunta só para você: como seria um domingo bom para você?',
  ],
  guardada: [
    'Guardado. Esta frase é sua, e só você vê.',
    'Sua frase virou um cartão da sua história.',
    'Com as suas palavras, do seu jeito. Está guardado.',
    'Este cartão fica aqui para quando você quiser reler.',
    'Pronto. Você decide se um dia quer dividir esta frase.',
  ],
  convite: [
    'Comecei a responder umas perguntas sobre a gente. Quer responder também? São 10, e um não vê a resposta do outro.',
    'Achei um app com perguntas para casais. Topa fazer o primeiro tema? Leva cerca de 10 minutos.',
    'Que tal 10 perguntas sobre nós dois? Cada um responde no próprio celular.',
    'Fiquei com vontade de fazer isto com você: 10 perguntas, cada um no seu ritmo.',
    'Tenho um convite: perguntas sobre a gente, sem certo nem errado. Se quiser, é só abrir.',
  ],
  chegada: [
    '{apelidoA} e {apelidoB}, agora vocês estão aqui juntos.',
    'Dois apelidos, uma história. Bem-vindos.',
    'Agora é com vocês dois.',
    '{apelidoA} + {apelidoB}. O espaço de vocês está aberto.',
    'Vocês dois chegaram. As perguntas são nossas, e a história é de vocês.',
  ],
  nivel: [
    'O retrato de vocês em {tema} está pronto.',
    'Duas visões, um retrato. Vejam como {tema} aparece hoje.',
    'Este é o momento de vocês em {tema}. Ele muda quando vocês mudam.',
    'Um retrato novo de {tema}. O que vocês enxergam nele?',
    '{tema}, visto pelos dois. Tirem vocês as conclusões.',
  ],
  combinado: [
    'Combinado! {apelidoA} e {apelidoB} toparam.',
    'Vocês criaram este combinado juntos.',
    'Selado pelos dois: “{combinado}”.',
    'Um combinado de vocês, com as palavras de vocês.',
    'Os dois aceitaram. Agora ele está no espaço de vocês.',
  ],
  /** {obrigado} vira Obrigado ou Obrigada, à escolha de quem envia. */
  agradecer: ['{obrigado} por isso.', 'Eu percebi. {obrigado}.', 'Isso me ajudou hoje.', 'Gostei muito do que você fez.', 'Valeu por pensar nisso.'],
  relatorio: [
    'O que andou bem: vocês criaram {combinados} juntos.',
    'Nesta semana, {temaNovo} ganhou um retrato novo.',
    'Uma frase que vocês quiseram dividir: “{frase}”.',
    'A semana de vocês em uma página. O que vocês querem ver primeiro?',
    'Mais uma semana na história de vocês.',
  ],
  lembranca: [
    'Em {data}, você guardou isto: “{frase}”.',
    'Uma página sua de {mes}. Quer reler?',
    'Você escreveu isto há {tempo}. O que mudou desde então?',
    'Esta lembrança é sua: “{frase}”. Quer manter ou esconder?',
    'Um cartão antigo voltou para dar um oi.',
  ],
  balanco: [
    'Nossos primeiros {total} dias: {temas}, {combinados} e uma história que é de vocês.',
    'Vejam o que coube em {total} dias.',
    'Há {dias} dias, vocês abriram o primeiro retrato do casal. Este é o caminho até aqui.',
    'Estes {total} dias são de vocês. Qual momento vocês guardariam?',
    '{total} dias, {temas} e o que vocês quiseram dividir.',
  ],
};
export type Ocasiao = keyof typeof DESCOBERTAS;
