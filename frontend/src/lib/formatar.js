export function dataBr(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

export function moeda(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return "R$ --,--";
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function cpf(v) {
  const d = String(v ?? "").replace(/\D/g, "");
  return d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : String(v ?? "");
}

export function telefone(v) {
  const d = String(v ?? "").replace(/\D/g, "");
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : String(v ?? "");
}

export function statusPagamento(status) {
  return status === "paga" ? "PAGO" : "NÃO PAGO";
}

export function hojeIso() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
