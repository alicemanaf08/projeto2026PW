import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ErroApi, foiCancelado } from "./api.js";
import { guardarFunc, lerFunc, limparFunc } from "./sessao.js";
import { cpf, dataBr, moeda, statusPagamento, telefone } from "./formatar.js";

function resposta(status, corpo) {
  return { ok: status < 400, status, json: async () => corpo };
}

describe("api", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  it("monta URL com /api, consulta e cabeçalho X-Codigo", async () => {
    fetch.mockResolvedValue(resposta(200, [1]));
    const r = await api("/func/clientes", { codigo: "FN00001", consulta: { q: "ana", vazio: "" } });
    expect(r).toEqual([1]);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("/api/func/clientes?q=ana");
    expect(init.headers["X-Codigo"]).toBe("FN00001");
    expect(init.credentials).toBe("same-origin");
  });

  it("envia JSON no corpo", async () => {
    fetch.mockResolvedValue(resposta(200, { ok: true }));
    await api.post("/cliente/login", { login: "a", senha: "1" });
    const [, init] = fetch.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body)).toEqual({ login: "a", senha: "1" });
  });

  it("transforma {erro} em ErroApi com status e extras", async () => {
    fetch.mockResolvedValue(resposta(404, { erro: "Não achamos seu login.", naoEncontrado: true }));
    const e = await api.post("/cliente/login", {}).catch((x) => x);
    expect(e).toBeInstanceOf(ErroApi);
    expect(e.message).toBe("Não achamos seu login.");
    expect(e.status).toBe(404);
    expect(e.extra.naoEncontrado).toBe(true);
  });

  it("falha de rede vira ErroApi com status 0", async () => {
    fetch.mockRejectedValue(new TypeError("falhou"));
    const e = await api("/andares").catch((x) => x);
    expect(e.status).toBe(0);
    expect(e.message).toMatch(/servidor/);
  });

  it("foiCancelado reconhece o cancelamento do pedido de código", () => {
    expect(foiCancelado(new ErroApi("x", 0, { cancelado: true }))).toBe(true);
    expect(foiCancelado(new ErroApi("x", 403))).toBe(false);
  });
});

describe("sessão do funcionário", () => {
  it("guarda só código e nível e limpa", () => {
    limparFunc();
    expect(lerFunc()).toBeNull();
    guardarFunc({ codigo: "FN00001", nivel: "gerente", nome: "não deve ir" });
    expect(lerFunc()).toEqual({ codigo: "FN00001", nivel: "gerente" });
    limparFunc();
    expect(lerFunc()).toBeNull();
  });
});

describe("formatar", () => {
  it("datas, moeda, cpf, telefone e status", () => {
    expect(dataBr("2026-12-05")).toBe("05/12/2026");
    expect(dataBr("")).toBe("");
    expect(moeda(1234.5).replace(/\s/g, " ")).toBe("R$ 1.234,50");
    expect(cpf("12345678901")).toBe("123.456.789-01");
    expect(telefone("11987654321")).toBe("(11) 98765-4321");
    expect(statusPagamento("paga")).toBe("PAGO");
    expect(statusPagamento("pendente")).toBe("NÃO PAGO");
    expect(statusPagamento("confirmada")).toBe("NÃO PAGO");
  });
});
