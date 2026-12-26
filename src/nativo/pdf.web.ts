import { DADOS } from '../content/dados';

type Baixar = { save: (x: { filename: string; data: Blob }) => Promise<unknown> };
type Janela = { claude?: { use: (nome: string) => Promise<Baixar | null> } };

export const limparPdf = () => {};
/** O navegador da prévia não tem o desbloqueio do celular. */
export const desbloquear = async (_motivo: string): Promise<boolean> => true;
/** Na prévia, o arquivo é baixado pelo navegador. */
export async function entregarPdf(montar: () => Uint8Array, _jaDesbloqueou = false): Promise<string> {
  let data: Blob;
  try {
    data = new Blob([montar() as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
  } catch {
    return DADOS.falhou;
  }
  try {
    const pagina = (globalThis as Janela).claude;
    const baixar = pagina ? await pagina.use('downloads') : null;
    if (baixar) await baixar.save({ filename: DADOS.arquivo, data });
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(data);
      a.download = DADOS.arquivo;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    }
    return DADOS.pronto;
  } catch {
    return DADOS.naoSalvou;
  }
}
