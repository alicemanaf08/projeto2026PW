export class ErroApi extends Error {
  constructor(mensagem, status = 0, extra = {}) {
    super(mensagem);
    this.name = "ErroApi";
    this.status = status;
    this.extra = extra;
  }
}

export const foiCancelado = (e) => e instanceof ErroApi && e.extra?.cancelado === true;

function montarUrl(caminho, consulta) {
  const partes = Object.entries(consulta || {}).filter(([, v]) => v !== undefined && v !== null && v !== "");
  if (!partes.length) return `/api${caminho}`;
  const qs = new URLSearchParams(partes.map(([k, v]) => [k, String(v)])).toString();
  return `/api${caminho}${caminho.includes("?") ? "&" : "?"}${qs}`;
}

export async function api(caminho, { metodo = "GET", corpo, codigo, consulta } = {}) {
  const headers = {};
  const init = { method: metodo, headers, credentials: "same-origin" };
  if (corpo !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(corpo);
  }
  if (codigo) headers["X-Codigo"] = codigo;
  let resp;
  try {
    resp = await fetch(montarUrl(caminho, consulta), init);
  } catch {
    throw new ErroApi("Não foi possível falar com o servidor.", 0);
  }
  let dados = null;
  try {
    dados = await resp.json();
  } catch {
  }
  if (!resp.ok) {
    const { erro, ...extra } = dados || {};
    throw new ErroApi(erro || "Erro inesperado.", resp.status, extra);
  }
  return dados;
}

api.get = (caminho, opcoes) => api(caminho, { ...opcoes, metodo: "GET" });
api.post = (caminho, corpo, opcoes) => api(caminho, { ...opcoes, metodo: "POST", corpo: corpo ?? {} });
api.put = (caminho, corpo, opcoes) => api(caminho, { ...opcoes, metodo: "PUT", corpo: corpo ?? {} });
api.del = (caminho, opcoes) => api(caminho, { ...opcoes, metodo: "DELETE" });
