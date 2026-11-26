import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import App from "../App.jsx";
import { telasLogado, telasPublicas } from "./rotas.jsx";
import { corpoCliente, diaSeguinte } from "./regras.js";

const MARIA = {
  codigo: "CL00007", nome: "Maria da Silva", cpf: "01234567890", nascimento: "2001-03-15", telefone: "11988887777",
  rua: "Rua das Flores", numero: "45", bairro: "Centro", cidade: "Mogi", estado: "SP", email: "maria@x.com",
  relacionados: "", tem_senha: true,
};
const QUARTO = { numero: "A1", andar: "A", descricao: "Vista para a rua", camas_casal: 1, camas_solteiro: 0, ar: 1, banheira: 0, status: "livre" };
const HOTEL = { nome: "Hotel Shiva", endereco: "Rua das Palmeiras", telefone: "(11) 4000-1234", telefone_financeiro: "(11) 98765-4321", email: "contato@x.com" };
const reserva = (status = "pendente") => ({
  id: 5, quarto: "A1", cod_cliente: "CL00007", entrada: "2027-01-10", saida: "2027-01-12", valor: 410, status,
  expira_em: status === "pendente" ? "2027-01-01T23:59:59" : null,
});

let rotas;
let pedidos;

beforeEach(() => {
  pedidos = [];
  rotas = {
    "GET /cliente/me": MARIA,
    "GET /hotel/info": HOTEL,
    "GET /quartos/A1": QUARTO,
    "GET /andares": [{ letra: "A", status: "livre", quartos: 1 }],
    "GET /andares/A/quartos": [QUARTO],
    "GET /quartos": [QUARTO],
    "GET /cliente/reservas": [reserva()],
    "GET /cliente/reservas/5": reserva(),
  };
  vi.stubGlobal("fetch", async (url, init) => {
    const caminho = url.replace(/^\/api/, "").split("?")[0];
    const chave = `${init.method} ${caminho}`;
    pedidos.push({ chave, url, corpo: init.body ? JSON.parse(init.body) : undefined });
    const r = rotas[chave] ?? [404, { erro: `sem resposta de teste para ${chave}` }];
    const [status, corpo] = Array.isArray(r) && typeof r[0] === "number" ? r : [200, r];
    return { ok: status < 400, status, json: async () => corpo };
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Endereco() {
  const l = useLocation();
  return <output data-testid="url">{l.pathname + l.search}</output>;
}
const abrir = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <App />
      <Endereco />
    </MemoryRouter>,
  );
const urlAtual = () => screen.getByTestId("url").textContent;
const botao = (nome) => screen.queryByRole("button", { name: nome });
const link = (nome) => screen.queryByRole("link", { name: nome });
const digitar = (nome, valor) => fireEvent.change(document.querySelector(`[name="${nome}"]`), { target: { value: valor } });
const enviado = (chave) => pedidos.find((p) => p.chave === chave);

describe("todas as rotas do cliente abrem com a tela de verdade", () => {
  it.each(telasLogado.map((t) => [t.tela, t.path]))("tela %s (%s)", async (_, path) => {
    if (path.endsWith("/paga")) rotas["GET /cliente/reservas/5"] = reserva("paga");
    const url = path.replace(":letra", "A").replace(":numero", "A1").replace(":id", "5");
    const parametros = { "/busca": "?q=rua", "/quartos/:numero/reservar": "?entrada=2027-01-10&saida=2027-01-12" };
    rotas["POST /quartos/A1/disponibilidade"] = { livre: true, valor: 410 };
    const completa = url + (parametros[path] ?? "");
    abrir(completa);
    await screen.findByRole("link", { name: /Meus dados/ });
    await waitFor(() => expect(screen.queryByText("Carregando...")).toBeNull());
    expect(screen.queryByText(/ainda não foi construída/)).toBeNull();
    expect(screen.queryByText(/sem resposta de teste/)).toBeNull();
    expect(urlAtual()).toBe(completa);
  });

  it("as públicas também têm componente", () => {
    expect(telasPublicas.every((t) => t.el)).toBe(true);
  });
});

describe("antes do login", () => {
  beforeEach(() => {
    rotas["GET /cliente/me"] = [401, { erro: "Faça login." }];
  });

  it("área logada manda para o login", async () => {
    abrir("/reservas");
    await screen.findByText("Faça Seu Login Abaixo");
    expect(urlAtual()).toBe("/");
  });

  it("login inexistente oferece o cadastro", async () => {
    rotas["POST /cliente/login"] = [404, { erro: "Não achamos seu login.", naoEncontrado: true }];
    abrir("/");
    await screen.findByText("Faça Seu Login Abaixo");
    digitar("login", " CL99999 ");
    digitar("senha", "1");
    fireEvent.click(botao("Entrar"));
    await screen.findByText("Não achamos seu login.");
    expect(link("Cadastre-se")).not.toBeNull();
    expect(enviado("POST /cliente/login").corpo).toEqual({ login: "CL99999", senha: "1" });
  });

  it("cadastro manda CPF e telefone sem pontuação e mostra o código", async () => {
    rotas["POST /cliente/cadastro"] = { ok: true, codigo: "CL00042" };
    abrir("/cadastro");
    digitar("cpf", "012.345.678-90");
    digitar("telefone", "(11) 98888-7777");
    digitar("senha", "12");
    digitar("confirmar_senha", "12");
    fireEvent.click(botao("Confirmar cadastro"));
    await screen.findByText("CL00042");
    const corpo = enviado("POST /cliente/cadastro").corpo;
    expect([corpo.cpf, corpo.telefone, corpo.confirmar_senha]).toEqual(["01234567890", "11988887777", "12"]);
  });

  it("nova senha sem passar pelo código volta para o começo", async () => {
    abrir("/senha/nova");
    await screen.findByText(/recuperar a sua senha/);
    expect(urlAtual()).toBe("/senha");
  });

  it("e-mail com duas contas: escolhe qual vai receber a nova senha", async () => {
    rotas["POST /senha/email"] = { ok: true, codigo_demo: "123456" };
    rotas["POST /senha/codigo"] = { ok: true, contas: [{ codigo: "CL00007", nome: "Maria" }, { codigo: "CL00008", nome: "José" }] };
    rotas["POST /senha/nova"] = { ok: true };
    abrir("/senha");
    await screen.findByText(/recuperar a sua senha/);
    digitar("email", "casal@x.com");
    fireEvent.click(botao("Confirmar"));
    await screen.findByText(/seu código é 123456/);
    digitar("codigo", "123456");
    fireEvent.click(botao("Confirmar"));
    await screen.findByText(/mais de uma conta/);
    expect(screen.getAllByRole("radio").map((r) => r.checked)).toEqual([false, false]);
    fireEvent.click(screen.getByRole("radio", { name: /CL00008/ }));
    digitar("senha", "9");
    digitar("confirmar_senha", "9");
    fireEvent.click(botao("Finalizar"));
    await screen.findByText(/Senha da conta CL00008 alterada/);
    expect(enviado("POST /senha/nova").corpo.codigo_cliente).toBe("CL00008");
  });

  it("recuperação: e-mail, depois código, depois nova senha", async () => {
    rotas["POST /senha/email"] = { ok: true, codigo_demo: "123456" };
    rotas["POST /senha/codigo"] = { ok: true };
    abrir("/senha");
    expect(document.querySelector('[name="codigo"]')).toBeNull();
    digitar("email", "maria@x.com");
    fireEvent.click(botao("Confirmar"));
    await screen.findByText(/seu código é 123456/);
    digitar("codigo", "123456");
    fireEvent.click(botao("Confirmar"));
    await screen.findByText("Insira a sua NOVA senha");
  });
});

describe("pagamento (telas 13 a 16)", () => {
  it("o PIX só aparece depois de concordar e manda concordou_termos", async () => {
    rotas["POST /cliente/reservas/5/pagar"] = { ok: true };
    abrir("/reservas/5/pagar");
    await screen.findByText("Quarto: A1");
    expect(botao("Efetuar pagamento via PIX")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Concordar" }));
    rotas["GET /cliente/reservas/5"] = reserva("paga");
    fireEvent.click(botao("Efetuar pagamento via PIX"));
    await screen.findByText("Pagamento de entrada realizado com sucesso!");
    expect(enviado("POST /cliente/reservas/5/pagar").corpo.concordou_termos).toBe(true);
    expect(urlAtual()).toBe("/reservas/5/paga");
  });

  it("tela de sucesso não aparece para reserva não paga", async () => {
    abrir("/reservas/5/paga");
    await screen.findByText("Status: NÃO PAGO");
    expect(urlAtual()).toBe("/reservas/5");
  });

  it("tela 16 leva os dois botões para a tela dos termos", async () => {
    abrir("/reservas/5/marcada");
    await screen.findByText("Quarto: A1");
    for (const nome of ["Efetuar pagamento via PIX", "Visualizar reserva"]) {
      expect(link(nome).getAttribute("href")).toBe("/reservas/5/pagar");
    }
  });
});

describe("minhas reservas (telas 17 a 19)", () => {
  it("lista vazia oferece fazer reserva", async () => {
    rotas["GET /cliente/reservas"] = [];
    abrir("/reservas");
    await screen.findByText("Você ainda não tem reservas!");
    expect(link("Fazer reserva").getAttribute("href")).toBe("/andares");
  });

  it.each([
    ["pendente", true],
    ["paga", false],
    ["confirmada", false],
  ])("reserva %s: mostra editar e PIX = %s", async (status, mostra) => {
    rotas["GET /cliente/reservas/5"] = reserva(status);
    abrir("/reservas/5");
    await screen.findByText("Vista para a rua");
    expect(link("Editar reserva") !== null).toBe(mostra);
    expect(link("Efetuar pagamento via PIX") !== null).toBe(mostra);
    expect(link("Apagar reserva")).not.toBeNull();
  });

  it("apagar fica travado até concordar", async () => {
    rotas["DELETE /cliente/reservas/5"] = { ok: true };
    abrir("/reservas/5/apagar");
    await screen.findByText("Quarto A1");
    expect(botao("Apagar reserva").disabled).toBe(true);
    fireEvent.click(botao("Apagar reserva"));
    expect(enviado("DELETE /cliente/reservas/5")).toBeUndefined();
    fireEvent.click(screen.getByRole("checkbox", { name: "Concordar" }));
    rotas["GET /cliente/reservas"] = [];
    fireEvent.click(botao("Apagar reserva"));
    await screen.findByText("Reserva do quarto A1 apagada.");
  });
});

describe("datas (telas 11, 20 e 21)", () => {
  it("quarto ocupado pede outras datas e não oferece reservar", async () => {
    rotas["POST /quartos/A1/disponibilidade"] = { livre: false, valor: 0 };
    abrir("/quartos/A1/reservar?entrada=2027-01-10&saida=2027-01-12");
    await screen.findByText("Quarto ocupado na data inserida");
    expect(botao("Fazer reserva")).toBeNull();
    expect(botao("Consultar data para reserva")).not.toBeNull();
  });

  it("quarto livre reserva em nome de quem está logado", async () => {
    rotas["POST /quartos/A1/disponibilidade"] = { livre: true, valor: 410 };
    rotas["POST /cliente/reservas"] = { ok: true, reserva: reserva() };
    abrir("/quartos/A1/reservar?entrada=2027-01-10&saida=2027-01-12");
    await screen.findByText("Quarto livre");
    const codigo = document.querySelector('[name="cod_cliente"]');
    expect([codigo.value, codigo.readOnly]).toEqual(["CL00007", true]);
    fireEvent.click(botao("Fazer reserva"));
    await screen.findByText("Reserva marcada com sucesso!");
    expect(enviado("POST /cliente/reservas").corpo).toEqual({ quarto: "A1", entrada: "2027-01-10", saida: "2027-01-12" });
  });

  it("edição consulta pela rota da própria reserva e salva com PUT", async () => {
    rotas["POST /cliente/reservas/5/disponibilidade"] = { livre: true, valor: 615 };
    rotas["PUT /cliente/reservas/5"] = { ok: true };
    abrir("/reservas/5/editar");
    await screen.findByText("Vista para a rua");
    digitar("saida", "2027-01-13");
    fireEvent.click(botao("Consultar para edição"));
    await screen.findByText("Quarto livre");
    expect(enviado("POST /quartos/A1/disponibilidade")).toBeUndefined();
    fireEvent.click(botao("Finalizar edição de reserva"));
    await screen.findByText("Reserva alterada.");
    expect(enviado("PUT /cliente/reservas/5").corpo).toEqual({ entrada: "2027-01-10", saida: "2027-01-13" });
  });

  it("reserva paga não abre a edição", async () => {
    rotas["GET /cliente/reservas/5"] = reserva("paga");
    abrir("/reservas/5/editar");
    await screen.findByText("Status: PAGO");
    expect(urlAtual()).toBe("/reservas/5");
  });
});

describe("meus dados (telas 23 e 24)", () => {
  it("não mostra a senha", async () => {
    abrir("/meus-dados");
    await screen.findByText("••••••••");
    expect(screen.getByText("012.345.678-90")).not.toBeNull();
  });

  it("senha em branco não é enviada", async () => {
    rotas["PUT /cliente/me"] = { ok: true, cliente: { ...MARIA, nome: "Maria Souza" } };
    abrir("/meus-dados/editar");
    await screen.findByRole("button", { name: "Salvar edição" });
    digitar("nome", "Maria Souza");
    fireEvent.click(botao("Salvar edição"));
    await screen.findByText("Maria Souza");
    const corpo = enviado("PUT /cliente/me").corpo;
    expect("senha" in corpo || "confirmar_senha" in corpo || "codigo" in corpo).toBe(false);
  });

  it("sessão que caiu volta para o login", async () => {
    abrir("/inicio");
    await screen.findByRole("link", { name: "Minhas reservas" });
    rotas["GET /cliente/me"] = [401, { erro: "Faça login." }];
    rotas["GET /cliente/reservas"] = [401, { erro: "Faça login." }];
    fireEvent.click(link("Minhas reservas"));
    await screen.findByText("Faça Seu Login Abaixo");
  });
});

describe("regras puras", () => {
  it("dia seguinte vira mês e ano", () => {
    expect(diaSeguinte("2026-12-31")).toBe("2027-01-01");
    expect(diaSeguinte("2028-02-28")).toBe("2028-02-29");
  });
  it("letras no CPF não são apagadas, para o servidor recusar", () => {
    expect(corpoCliente({ cpf: "123abc", telefone: "1 1" })).toEqual({ cpf: "123abc", telefone: "11" });
  });
});
