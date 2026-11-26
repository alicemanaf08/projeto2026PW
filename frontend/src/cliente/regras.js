export function diaSeguinte(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);
}

export function enderecoCompleto(c) {
  return `${c.rua}, ${c.numero}, ${c.bairro}, ${c.cidade} - ${c.estado}`;
}

export const semPontuacao = (v) => String(v ?? "").replace(/[\s.()-]/g, "");

export function corpoCliente(f) {
  return { ...f, cpf: semPontuacao(f.cpf), telefone: semPontuacao(f.telefone) };
}
