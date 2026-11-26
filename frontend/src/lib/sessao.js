const CHAVE = "shiva.func";
const memoria = new Map();

function armazem() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

export function lerFunc() {
  const a = armazem();
  const bruto = a ? a.getItem(CHAVE) : memoria.get(CHAVE);
  if (!bruto) return null;
  try {
    return JSON.parse(bruto);
  } catch {
    return null;
  }
}

export function guardarFunc(dados) {
  const texto = JSON.stringify({ codigo: dados.codigo, nivel: dados.nivel });
  const a = armazem();
  if (a) a.setItem(CHAVE, texto);
  else memoria.set(CHAVE, texto);
}

export function limparFunc() {
  const a = armazem();
  if (a) a.removeItem(CHAVE);
  memoria.delete(CHAVE);
}
