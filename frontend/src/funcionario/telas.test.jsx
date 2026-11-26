import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import App from "../App.jsx";
import { telasFuncionario } from "./rotas.jsx";

const GERENTE = "GR00001";
const FUNC = "FN00002";
const MARIA = {
  codigo: "CL00007", nome: "Maria da Silva", cpf: "01234567890", nascimento: "2001-03-15", telefone: "11988887777",
  rua: "Rua das Flores", numero: "45", bairro: "Centro", cidade: "Mogi", estado: "SP", email: "maria@x.com", relacionados: "",
};
const JOAO = {
  codigo: "FN00002", nome: "João Souza", cpf: "98765432100", nascimento: "1990-05-20", telefone: "11977776666",
  rua: "Rua Azul", numero: "10", bairro: "Centro", cidade: "Mogi", estado: "SP", cargo: "Recepção", nivel: "funcionario",
};
const QUARTO = { numero: "A1", andar: "A", descricao: "Vista para o jardim", camas_casal: 1, camas_solteiro: 0, ar: 1, banheira: 0, valor_diaria: 205, interditado: 0, status: "livre" };
const RESERVA = {
  id: 5, quarto: "A1", cod_cliente: "CL00007", nome_cliente: "Maria da Silva", cod_funcionario: GERENTE,
  entrada: "2027-01-10", saida: "2027-01-12", valor: 410, status: "confirmada",
};
const detalheQuarto = (extra = {}) => ({ quarto: { ...QUARTO, ...extra.quarto }, reserva: extra.reserva ?? null, futuras: extra.futuras ?? [] });

let rotas;
let pedidos;

const validar = ({ codigo, corpo }) => {
  if (codigo === GERENTE) return { ok: true, nivel: "gerente" };
  if (codigo === FUNC && !corpo?.gerente) return { ok: true, nivel: "funcionario" };
  return [403, { erro: "Código de funcionário inválido." }];
};

beforeEach(() => {
  sessionStorage.clear();
  pedidos = [];
  rotas = {
    "POST /func/validar": validar,
    "GET /func/clientes": [MARIA],
    "GET /func/clientes/CL00007": MARIA,
    "GET /func/funcionarios": [JOAO],
    "GET /func/funcionarios/FN00002": JOAO,
    "GET /andares": [{ letra: "A", status: "livre", quartos: 1 }],
    "GET /andares/A/quartos": [QUARTO],
    "GET /func/quartos/A1": detalheQuarto(),
    "GET /func/reservas": [RESERVA],
    "GET /func/reservas/5": RESERVA,
    "GET /func/logs": [{ id: 1, quando: "2026-11-25T10:30:00", cod_funcionario: GERENTE, acao: "cadastro", detalhe: "cliente CL00007" }],
  };
  vi.stubGlobal("fetch", async (url, init) => {
    const caminho = url.replace(/^\/api/, "").split("?")[0];
    const chave = `${init.method} ${caminho}`;
    const pedido = { chave, url, codigo: init.headers["X-Codigo"], corpo: init.body ? JSON.parse(init.body) : undefined };
    pedidos.push(pedido);
    let r = rotas[chave] ?? [404, { erro: `sem resposta de teste para ${chave}` }];
    if (typeof r === "function") r = r(pedido);
    const [status, corpo] = Array.isArray(r) && typeof r[0] === "number" ? r : [200, r];
    return { ok: status < 400, status, json: async () => corpo };
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const comCodigo = (codigo = FUNC, nivel = "funcionario") => sessionStorage.setItem("shiva.func", JSON.stringify({ codigo, nivel }));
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
const enviados = (chave) => pedidos.filter((p) => p.chave === chave);
const enviado = (chave) => enviados(chave)[0];
const semCarregando = () => waitFor(() => expect(screen.queryByText("Carregando...")).toBeNull());

async function informarCodigo(codigo, nomeBotao = "Confirmar") {
  const janela = await screen.findByRole("dialog");
  fireEvent.change(within(janela).getByLabelText("Código"), { target: { value: codigo } });
  fireEvent.click(within(janela).getByRole("button", { name: nomeBotao }));
}

describe("todas as rotas do funcionário abrem com a tela de verdade", () => {
  const preencher = (path) =>
    path
      .replace("clientes/:cod", "clientes/CL00007")
      .replace("funcionarios/:cod", "funcionarios/FN00002")
      .replace(":cod", "CL00099")
      .replace(":letra", "A")
      .replace(":numero", "A1")
      .replace(":id", "5");

  it.each(telasFuncionario.filter((t) => t.path !== "logs").map((t) => [t.tela ?? "extra", t.path]))("tela %s (%s)", async (_, path) => {
    comCodigo(GERENTE, "gerente");
    const url = `/app${path ? `/${preencher(path)}` : ""}${path.endsWith("resultados") ? "?q=maria" : ""}`;
    abrir(url);
    await semCarregando();
    expect(screen.queryByText(/ainda não foi construída/)).toBeNull();
    expect(screen.queryByText(/sem resposta de teste/)).toBeNull();
    expect(screen.getByText("Para funcionários")).toBeTruthy();
    expect(urlAtual()).toBe(url);
  });
});

describe("código de funcionário", () => {
  it("pede o código na 1ª ação, guarda na sessão e manda em X-Codigo", async () => {
    abrir("/app/consultar/cliente/resultados?q=maria");
    const janela = await screen.findByRole("dialog");
    expect(within(janela).getByText("Insira o seu código de funcionário")).toBeTruthy();
    await informarCodigo(FUNC);
    await screen.findByText(/Maria da Silva/);
    expect(enviado("GET /func/clientes").codigo).toBe(FUNC);
    expect(JSON.parse(sessionStorage.getItem("shiva.func")).codigo).toBe(FUNC);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("código inválido mostra o texto do design e deixa tentar de novo", async () => {
    abrir("/app/consultar/cliente/resultados?q=maria");
    await informarCodigo("FN99999");
    expect(await screen.findByText("CÓDIGO DE FUNCIONÁRIO INVÁLIDO! Digite novamente")).toBeTruthy();
    expect(sessionStorage.getItem("shiva.func")).toBeNull();
    await informarCodigo(FUNC);
    await screen.findByText(/Maria da Silva/);
  });

  it("cancelar a janela não derruba a tela: oferece tentar de novo", async () => {
    abrir("/app/consultar/cliente/resultados?q=maria");
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Cancelar" }));
    expect(await screen.findByText(/Ação cancelada/)).toBeTruthy();
    fireEvent.click(botao("Tentar de novo"));
    await informarCodigo(FUNC);
    await screen.findByText(/Maria da Silva/);
  });

  it("código de gerente tem o texto e o botão do design e nunca é guardado", async () => {
    comCodigo();
    rotas["PUT /func/funcionarios/FN00002"] = { ok: true };
    abrir("/app/funcionarios/FN00002/editar");
    await screen.findByDisplayValue("João Souza");
    fireEvent.click(botao("Salvar edição"));
    const janela = await screen.findByRole("dialog");
    expect(within(janela).getByText("Insira o código de gerente para continuar a ação")).toBeTruthy();
    await informarCodigo(FUNC, "Continuar");
    expect(await screen.findByText("CÓDIGO DE GERENTE INVÁLIDO! Digite novamente")).toBeTruthy();
    await informarCodigo(GERENTE, "Continuar");
    await waitFor(() => expect(urlAtual()).toBe("/app/funcionarios/FN00002"));
    expect(JSON.parse(sessionStorage.getItem("shiva.func")).codigo).toBe(FUNC);
  });
});

describe("início e consultar", () => {
  it("consultar tem os três botões do design e os atalhos extras", async () => {
    comCodigo();
    abrir("/app/consultar");
    for (const nome of ["quarto", "cliente", "funcionario"]) expect(link(nome)).toBeTruthy();
    expect(link("Andares e quartos").getAttribute("href")).toBe("/app/andares");
    expect(link("Reservas").getAttribute("href")).toBe("/app/reservas");
    expect(link(/Registro de ações/).getAttribute("href")).toBe("/app/logs");
  });
});

describe("consultar cliente e funcionário", () => {
  it("buscar leva à lista; em branco lista todos", async () => {
    comCodigo();
    abrir("/app/consultar/cliente");
    digitar("q", "maria");
    fireEvent.click(botao("Buscar"));
    await waitFor(() => expect(urlAtual()).toBe("/app/consultar/cliente/resultados?q=maria"));
    await screen.findByText("Resultados da consulta:");
    expect(enviado("GET /func/clientes").url).toContain("q=maria");
  });

  it("busca em branco manda sem termo (listar todos)", async () => {
    comCodigo();
    abrir("/app/consultar/funcionario");
    fireEvent.click(botao("Buscar"));
    await screen.findByText("Resultados da consulta:");
    expect(enviado("GET /func/funcionarios").url).toBe("/api/func/funcionarios");
  });

  it("resultado clicável abre os dados do cliente", async () => {
    comCodigo();
    abrir("/app/consultar/cliente/resultados?q=maria");
    fireEvent.click(await screen.findByRole("link", { name: /Maria da Silva/ }));
    await screen.findByText("012.345.678-90");
    expect(urlAtual()).toBe("/app/clientes/CL00007");
    expect(screen.getByText("---")).toBeTruthy();
    expect(link("Ver reserva").getAttribute("href")).toBe("/app/reservas?cliente=CL00007");
    expect(link("Fazer reserva")).toBeNull();
    expect(link("Editar")).toBeTruthy();
    expect(link("Apagar")).toBeTruthy();
  });

  it("dados do funcionário não têm Fazer reserva", async () => {
    comCodigo();
    abrir("/app/funcionarios/FN00002");
    await screen.findByText("Recepção");
    expect(link("Fazer reserva")).toBeNull();
    expect(link("Editar")).toBeTruthy();
  });

  it("nenhum encontrado oferece cadastrar", async () => {
    comCodigo();
    rotas["GET /func/clientes"] = [];
    abrir("/app/consultar/cliente/resultados?q=zzz");
    expect(await screen.findByText("Nenhum cliente encontrado!")).toBeTruthy();
    expect(link("Cadastrar cliente").getAttribute("href")).toBe("/app/cadastrar-cliente");
  });

  it("nenhum funcionário encontrado", async () => {
    comCodigo();
    rotas["GET /func/funcionarios"] = [];
    abrir("/app/consultar/funcionario/resultados?q=zzz");
    expect(await screen.findByText("Nenhum funcionário encontrado!")).toBeTruthy();
  });

  it("cliente inexistente mostra o erro do servidor e volta", async () => {
    comCodigo();
    rotas["GET /func/clientes/CL99999"] = [404, { erro: "Cliente não encontrado." }];
    abrir("/app/clientes/CL99999");
    expect(await screen.findByText("Cliente não encontrado.")).toBeTruthy();
    expect(link("Voltar")).toBeTruthy();
  });
});

describe("editar", () => {
  it("cliente: código em cinza, salva com código de funcionário e CPF sem pontuação", async () => {
    comCodigo();
    rotas["PUT /func/clientes/CL00007"] = { ok: true };
    abrir("/app/clientes/CL00007/editar");
    const codigo = await screen.findByDisplayValue("CL00007");
    expect(codigo.readOnly).toBe(true);
    digitar("nome", "Maria Souza");
    digitar("cpf", "012.345.678-90");
    fireEvent.click(botao("Salvar edição"));
    await screen.findByText("Dados salvos com sucesso.");
    const p = enviado("PUT /func/clientes/CL00007");
    expect(p.codigo).toBe(FUNC);
    expect(p.corpo).toMatchObject({ nome: "Maria Souza", cpf: "01234567890", email: "maria@x.com" });
    expect(urlAtual()).toBe("/app/clientes/CL00007");
  });

  it("erro do servidor aparece e a edição continua aberta", async () => {
    comCodigo();
    rotas["PUT /func/clientes/CL00007"] = [409, { erro: "CPF já usado por outro cadastro." }];
    abrir("/app/clientes/CL00007/editar");
    await screen.findByDisplayValue("CL00007");
    fireEvent.click(botao("Salvar edição"));
    expect(await screen.findByText("CPF já usado por outro cadastro.")).toBeTruthy();
    expect(urlAtual()).toBe("/app/clientes/CL00007/editar");
  });

  it("funcionário: só o gerente salva (código de gerente no cabeçalho)", async () => {
    comCodigo();
    rotas["PUT /func/funcionarios/FN00002"] = { ok: true };
    abrir("/app/funcionarios/FN00002/editar");
    await screen.findByDisplayValue("João Souza");
    digitar("cargo", "Camareiro");
    fireEvent.click(botao("Salvar edição"));
    await informarCodigo(GERENTE, "Continuar");
    await screen.findByText("Dados salvos com sucesso.");
    const p = enviado("PUT /func/funcionarios/FN00002");
    expect(p.codigo).toBe(GERENTE);
    expect(p.corpo.cargo).toBe("Camareiro");
  });
});

describe("apagar", () => {
  it("cliente: texto do design, código de gerente e tela de excluído", async () => {
    comCodigo();
    rotas["DELETE /func/clientes/CL00007"] = { ok: true };
    abrir("/app/clientes/CL00007/apagar");
    expect(await screen.findByText(/Deseja apagar o cliente “Maria da Silva” \(CL00007\)\?/)).toBeTruthy();
    expect(link("Cancelar").getAttribute("href")).toBe("/app/clientes/CL00007");
    fireEvent.click(botao("Apagar cliente"));
    await informarCodigo(GERENTE, "Continuar");
    expect(await screen.findByText("Cliente excluído com sucesso!")).toBeTruthy();
    expect(enviado("DELETE /func/clientes/CL00007").codigo).toBe(GERENTE);
  });

  it("funcionário: texto e resultado do design", async () => {
    comCodigo();
    rotas["DELETE /func/funcionarios/FN00002"] = { ok: true };
    abrir("/app/funcionarios/FN00002/apagar");
    expect(await screen.findByText(/Deseja apagar o funcionário “João Souza” \(FN00002\)\?/)).toBeTruthy();
    fireEvent.click(botao("Apagar funcionário"));
    await informarCodigo(GERENTE, "Continuar");
    expect(await screen.findByText("Funcionário excluído com sucesso!")).toBeTruthy();
  });

  it("recusa do servidor (ex.: apagar o próprio cadastro) aparece e nada some", async () => {
    comCodigo();
    rotas["DELETE /func/funcionarios/FN00002"] = [400, { erro: "Você não pode apagar o próprio cadastro." }];
    abrir("/app/funcionarios/FN00002/apagar");
    await screen.findByText(/Deseja apagar/);
    fireEvent.click(botao("Apagar funcionário"));
    await informarCodigo(GERENTE, "Continuar");
    expect(await screen.findByText("Você não pode apagar o próprio cadastro.")).toBeTruthy();
    expect(screen.queryByText("Funcionário excluído com sucesso!")).toBeNull();
  });
});

const preencherCliente = (comEmail = true) => {
  digitar("nome", "Ana Lima");
  digitar("cpf", "111.222.333-44");
  digitar("nascimento", "1995-02-03");
  digitar("telefone", "(11) 91234-5678");
  if (comEmail) digitar("email", "ana@x.com");
  digitar("rua", "Rua Um");
  digitar("numero", "9");
  digitar("bairro", "Centro");
  digitar("cidade", "Mogi");
  digitar("estado", "SP");
};

describe("cadastrar", () => {
  it("cliente: confirma os dados, cadastra com o código da prévia e mostra a tela 3", async () => {
    comCodigo();
    rotas["POST /func/clientes/preview"] = { existe: false, codigo: "CL00099" };
    rotas["POST /func/clientes"] = { ok: true, codigo: "CL00099" };
    abrir("/app/cadastrar-cliente");
    preencherCliente();
    fireEvent.click(botao("Finalizar cadastro"));
    await screen.findByText("Confirme os dados do cliente");
    expect(screen.getByText("CL00099")).toBeTruthy();
    expect(enviados("POST /func/clientes")).toHaveLength(0);
    fireEvent.click(botao("Confirmar cadastro"));
    expect(await screen.findByText(/Cliente cadastrado com sucesso!/)).toBeTruthy();
    expect(screen.getByText(/CODIGO DO CLIENTE: CL00099/)).toBeTruthy();
    expect(enviado("POST /func/clientes").corpo).toMatchObject({ cpf: "11122233344", telefone: "11912345678", codigo: "CL00099" });
    expect(link("Fazer reserva").getAttribute("href")).toBe("/app/reservas/nova?cliente=CL00099");
  });

  it("cliente: corrigir dados volta ao formulário com o que foi digitado", async () => {
    comCodigo();
    rotas["POST /func/clientes/preview"] = { existe: false, codigo: "CL00099" };
    abrir("/app/cadastrar-cliente");
    preencherCliente();
    fireEvent.click(botao("Finalizar cadastro"));
    await screen.findByText("Confirme os dados do cliente");
    fireEvent.click(botao("Corrigir dados"));
    expect(document.querySelector('[name="nome"]').value).toBe("Ana Lima");
  });

  it("cliente: CPF já cadastrado mostra o código que existe e não duplica", async () => {
    comCodigo();
    rotas["POST /func/clientes/preview"] = { existe: true, codigo: "CL00007" };
    abrir("/app/cadastrar-cliente");
    preencherCliente();
    fireEvent.click(botao("Finalizar cadastro"));
    expect(await screen.findByText(/Este CPF já está cadastrado! CODIGO DO CLIENTE: CL00007/)).toBeTruthy();
    expect(enviados("POST /func/clientes")).toHaveLength(0);
    expect(link("Fazer reserva").getAttribute("href")).toBe("/app/reservas/nova?cliente=CL00007");
  });

  it("cliente: erro de validação do servidor aparece no formulário", async () => {
    comCodigo();
    rotas["POST /func/clientes/preview"] = [400, { erro: "CPF deve ter 11 números." }];
    abrir("/app/cadastrar-cliente");
    preencherCliente();
    fireEvent.click(botao("Finalizar cadastro"));
    expect(await screen.findByText("CPF deve ter 11 números.")).toBeTruthy();
    expect(botao("Finalizar cadastro")).toBeTruthy();
  });

  it("funcionário: pede o código de gerente uma só vez e mostra a tela 5", async () => {
    comCodigo();
    rotas["POST /func/funcionarios/preview"] = { existe: false, codigo: "FN00010" };
    rotas["POST /func/funcionarios"] = { ok: true, codigo: "FN00010" };
    abrir("/app/cadastrar-funcionario");
    preencherCliente(false);
    digitar("cargo", "Camareira");
    fireEvent.click(botao("Finalizar cadastro"));
    await informarCodigo(GERENTE, "Continuar");
    expect(await screen.findByText(/Funcionário cadastrado com sucesso!/)).toBeTruthy();
    expect(screen.getByText(/CODIGO DO FUNCIONARIO: FN00010/)).toBeTruthy();
    expect(enviados("POST /func/validar")).toHaveLength(1);
    expect(enviado("POST /func/funcionarios/preview").codigo).toBe(GERENTE);
    expect(enviado("POST /func/funcionarios").codigo).toBe(GERENTE);
    expect(enviado("POST /func/funcionarios").corpo.cargo).toBe("Camareira");
  });

  it("funcionário: CPF repetido leva ao código que já existe, sem cadastrar", async () => {
    comCodigo();
    rotas["POST /func/funcionarios/preview"] = { existe: true, codigo: "FN00002" };
    abrir("/app/cadastrar-funcionario");
    preencherCliente(false);
    digitar("cargo", "Camareira");
    fireEvent.click(botao("Finalizar cadastro"));
    await informarCodigo(GERENTE, "Continuar");
    expect(await screen.findByText(/Este CPF já estava cadastrado! CODIGO DO FUNCIONARIO: FN00002/)).toBeTruthy();
    expect(enviados("POST /func/funcionarios")).toHaveLength(0);
  });
});

describe("quartos", () => {
  it("buscar quarto pelo número (maiúsculas) abre o quarto", async () => {
    abrir("/app/consultar/quarto");
    digitar("numero", "a1");
    fireEvent.click(botao("Buscar"));
    await waitFor(() => expect(urlAtual()).toBe("/app/quartos/A1"));
  });

  it("andares, quartos do andar e quarto", async () => {
    comCodigo();
    abrir("/app/andares");
    fireEvent.click(await screen.findByRole("link", { name: /Andar A/ }));
    fireEvent.click(await screen.findByRole("link", { name: /A1/ }));
    expect(await screen.findByText("Quarto livre")).toBeTruthy();
    expect(urlAtual()).toBe("/app/quartos/A1");
  });

  it("mapa de andares mostra o status, tem editar status e não tem limpar pesquisa", async () => {
    abrir("/app/andares");
    await screen.findByRole("link", { name: /Andar A/ });
    expect(screen.getByText("Livre")).toBeTruthy();
    expect(link("Editar status do andar").getAttribute("href")).toBe("/app/andares/A/status");
    expect(screen.queryByText("Limpar pesquisa")).toBeNull();
  });

  it("quarto livre oferece fazer reserva", async () => {
    comCodigo();
    abrir("/app/quartos/A1");
    await screen.findByText("Quarto livre");
    expect(link("Fazer reserva").getAttribute("href")).toBe("/app/reservas/nova?quarto=A1");
  });

  it("quarto reservado mostra nome, código, datas e as ações da reserva", async () => {
    comCodigo();
    rotas["GET /func/quartos/A1"] = detalheQuarto({ quarto: { status: "reservado" }, reserva: RESERVA });
    abrir("/app/quartos/A1");
    await screen.findByText(/Maria da Silva/);
    expect(screen.getByText("CL00007")).toBeTruthy();
    expect(screen.getByText("10/01/2027")).toBeTruthy();
    expect(link("Editar reserva").getAttribute("href")).toBe("/app/reservas/5?modo=editar");
    expect(link("Apagar reserva").getAttribute("href")).toBe("/app/reservas/5?modo=apagar");
    expect(link("Fazer reserva")).toBeNull();
  });

  it("quarto interditado não oferece reserva", async () => {
    comCodigo();
    rotas["GET /func/quartos/A1"] = detalheQuarto({ quarto: { status: "interditado", interditado: 1 } });
    abrir("/app/quartos/A1");
    expect(await screen.findByText("Quarto interditado")).toBeTruthy();
    expect(link("Fazer reserva")).toBeNull();
  });

  it("editar quarto: descrição e interditado vão para o servidor", async () => {
    comCodigo();
    rotas["PUT /func/quartos/A1"] = { ok: true };
    abrir("/app/quartos/A1/editar");
    await screen.findByDisplayValue("Vista para o jardim");
    digitar("descricao", "Cama de solteiro");
    fireEvent.click(document.querySelector('[name="interditado"]'));
    fireEvent.click(botao("Concluir edição"));
    await screen.findByText("Quarto atualizado.");
    expect(enviado("PUT /func/quartos/A1").corpo).toEqual({ descricao: "Cama de solteiro", interditado: 1 });
  });

  it("cadastrar quarto: só com código de gerente, número em maiúsculas e valor numérico", async () => {
    comCodigo();
    rotas["POST /func/quartos"] = { ok: true, numero: "B5" };
    rotas["GET /func/quartos/B5"] = detalheQuarto({ quarto: { numero: "B5", andar: "B" } });
    abrir("/app/quartos/novo");
    digitar("numero", "b5");
    digitar("descricao", "Suíte com varanda");
    digitar("valor_diaria", "250,5");
    fireEvent.click(document.querySelector('[name="ar"]'));
    fireEvent.click(botao("Finalizar cadastro"));
    await informarCodigo(GERENTE, "Continuar");
    await screen.findByText("Quarto B5 cadastrado.");
    const p = enviado("POST /func/quartos");
    expect(p.codigo).toBe(GERENTE);
    expect(p.corpo).toMatchObject({ numero: "B5", descricao: "Suíte com varanda", valor_diaria: 250.5, ar: true, banheira: false });
  });

  it("excluir quarto: confirma, pede gerente e volta ao andar", async () => {
    comCodigo();
    rotas["DELETE /func/quartos/A1"] = { ok: true };
    abrir("/app/quartos/A1");
    await screen.findByText("Quarto livre");
    fireEvent.click(botao("Excluir quarto (gerente)"));
    fireEvent.click(botao("Excluir quarto"));
    await informarCodigo(GERENTE, "Continuar");
    await screen.findByText("Quarto A1 excluído.");
    expect(urlAtual()).toBe("/app/andares/A");
  });

  it("excluir quarto com reserva: o aviso do servidor aparece", async () => {
    comCodigo();
    rotas["DELETE /func/quartos/A1"] = [409, { erro: "Quarto com reservas ativas ou futuras: cancele as reservas antes." }];
    abrir("/app/quartos/A1");
    await screen.findByText("Quarto livre");
    fireEvent.click(botao("Excluir quarto (gerente)"));
    fireEvent.click(botao("Excluir quarto"));
    await informarCodigo(GERENTE, "Continuar");
    expect(await screen.findByText(/cancele as reservas antes/)).toBeTruthy();
    expect(urlAtual()).toBe("/app/quartos/A1");
  });
});

describe("reservas", () => {
  const preencherReserva = () => {
    digitar("cod_cliente", "cl00007");
    digitar("quarto", "a1");
    digitar("entrada", "2027-01-10");
    digitar("saida", "2027-01-12");
    fireEvent.click(botao("Consultar"));
  };

  it("fazer reserva: confere, mostra o valor, confirma e avisa pagamento no caixa", async () => {
    comCodigo();
    rotas["POST /func/reservas/verificar"] = { livre: true, valor: 410 };
    rotas["POST /func/reservas"] = { ok: true, reserva: RESERVA };
    abrir("/app/reservas/nova");
    preencherReserva();
    await screen.findByText("Confirmar reserva");
    expect(screen.getByText(/R\$\s*410,00/)).toBeTruthy();
    expect(enviado("POST /func/reservas/verificar").corpo).toEqual({ cod_cliente: "CL00007", quarto: "A1", entrada: "2027-01-10", saida: "2027-01-12" });
    expect(enviados("POST /func/reservas")).toHaveLength(0);
    fireEvent.click(botao("Confirmar"));
    expect(await screen.findByText("Reserva realizada com sucesso!")).toBeTruthy();
    expect(screen.getByText("Pagamento no caixa.")).toBeTruthy();
    expect(link("Ver reserva").getAttribute("href")).toBe("/app/reservas/5");
  });

  it("fazer reserva: abre com cliente e quarto já preenchidos", async () => {
    comCodigo();
    abrir("/app/reservas/nova?cliente=CL00007&quarto=A1");
    expect(document.querySelector('[name="cod_cliente"]').value).toBe("CL00007");
    expect(document.querySelector('[name="quarto"]').value).toBe("A1");
  });

  it("fazer reserva: quarto ocupado na data, com Voltar para o formulário", async () => {
    comCodigo();
    rotas["POST /func/reservas/verificar"] = { livre: false, valor: 0 };
    abrir("/app/reservas/nova");
    preencherReserva();
    expect(await screen.findByText("Quarto reservado nessa data")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Voltar" }).at(-1));
    expect(document.querySelector('[name="quarto"]').value).toBe("a1");
    expect(enviados("POST /func/reservas")).toHaveLength(0);
  });

  it("fazer reserva: cliente inexistente mostra o erro e fica no formulário", async () => {
    comCodigo();
    rotas["POST /func/reservas/verificar"] = [404, { erro: "Cliente não encontrado." }];
    abrir("/app/reservas/nova");
    preencherReserva();
    expect(await screen.findByText("Cliente não encontrado.")).toBeTruthy();
    expect(botao("Consultar")).toBeTruthy();
  });

  it("fazer reserva: se alguém reservou antes, mostra ocupado", async () => {
    comCodigo();
    rotas["POST /func/reservas/verificar"] = { livre: true, valor: 410 };
    rotas["POST /func/reservas"] = [409, { erro: "Quarto reservado nessa data." }];
    abrir("/app/reservas/nova");
    preencherReserva();
    await screen.findByText("Confirmar reserva");
    fireEvent.click(botao("Confirmar"));
    expect(await screen.findByText("Quarto reservado nessa data")).toBeTruthy();
  });

  it("lista de reservas abre cada uma", async () => {
    comCodigo();
    abrir("/app/reservas");
    fireEvent.click(await screen.findByRole("link", { name: /Quarto A1/ }));
    expect(await screen.findByText("Confirmada (pagamento no caixa)")).toBeTruthy();
    expect(urlAtual()).toBe("/app/reservas/5");
  });

  it("editar reserva: manda as datas, mostra o novo valor e atualiza os dados", async () => {
    comCodigo();
    rotas["PUT /func/reservas/5"] = { ok: true, valor: 615, cod_cliente: "CL00007" };
    abrir("/app/reservas/5?modo=editar");
    await screen.findByDisplayValue("2027-01-12");
    digitar("saida", "2027-01-13");
    rotas["GET /func/reservas/5"] = { ...RESERVA, saida: "2027-01-13", valor: 615 };
    fireEvent.click(botao("Concluir edição"));
    expect(await screen.findByText(/Novo valor: R\$\s*615,00/)).toBeTruthy();
    expect(enviado("PUT /func/reservas/5").corpo).toEqual({ entrada: "2027-01-10", saida: "2027-01-13", status: "confirmada" });
    await screen.findByText("13/01/2027");
  });

  it("editar reserva: dá para mudar o status de pagamento", async () => {
    rotas["PUT /func/reservas/5"] = { ok: true, valor: 410, cod_cliente: "CL00007" };
    abrir("/app/reservas/5?modo=editar");
    await screen.findByDisplayValue("2027-01-12");
    fireEvent.change(document.querySelector('[name="status"]'), { target: { value: "paga" } });
    fireEvent.click(botao("Concluir edição"));
    await informarCodigo(FUNC);
    await screen.findByText(/Novo valor/);
    expect(enviado("PUT /func/reservas/5").corpo.status).toBe("paga");
  });

  it("reserva com quarto interditado aparece como inválida", async () => {
    rotas["GET /func/reservas/5"] = { ...RESERVA, invalida: true, quarto_interditado: true };
    abrir("/app/reservas/5");
    expect(await screen.findByText(/RESERVA INVÁLIDA/)).toBeTruthy();
  });

  it("editar reserva em andamento: a entrada passada continua permitida", async () => {
    comCodigo();
    const iso = (dias) => new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10);
    rotas["GET /func/reservas/5"] = { ...RESERVA, entrada: iso(-3), saida: iso(3) };
    abrir("/app/reservas/5?modo=editar");
    await screen.findByText(/Estadia em andamento/);
    expect(document.querySelector('[name="entrada"]').min).toBe(iso(-3));
    expect(document.querySelector('[name="saida"]').min >= iso(-1)).toBe(true);
  });

  it("editar reserva: conflito de datas (409) aparece", async () => {
    comCodigo();
    rotas["PUT /func/reservas/5"] = [409, { erro: "Quarto reservado nessa data." }];
    abrir("/app/reservas/5?modo=editar");
    await screen.findByDisplayValue("2027-01-12");
    fireEvent.click(botao("Concluir edição"));
    expect(await screen.findByText("Quarto reservado nessa data.")).toBeTruthy();
  });

  it("apagar reserva: confirma e mostra o resultado", async () => {
    comCodigo();
    rotas["DELETE /func/reservas/5"] = { ok: true };
    abrir("/app/reservas/5?modo=apagar");
    expect(await screen.findByText(/Deseja apagar a reserva do quarto A1 de “Maria da Silva” \(CL00007\)\?/)).toBeTruthy();
    fireEvent.click(botao("Apagar reserva"));
    expect(await screen.findByText("Reserva apagada com sucesso!")).toBeTruthy();
  });
});

describe("registro de ações", () => {
  it("só abre com código de gerente e lista as ações", async () => {
    comCodigo();
    abrir("/app/logs");
    await informarCodigo(GERENTE, "Continuar");
    expect(await screen.findByText(/cliente CL00007/)).toBeTruthy();
    expect(screen.getByText(/25\/11\/2026 10:30/)).toBeTruthy();
    expect(enviado("GET /func/logs").codigo).toBe(GERENTE);
  });

  it("código de funcionário comum não abre o registro", async () => {
    comCodigo();
    abrir("/app/logs");
    await informarCodigo(FUNC, "Continuar");
    expect(await screen.findByText("CÓDIGO DE GERENTE INVÁLIDO! Digite novamente")).toBeTruthy();
    expect(enviados("GET /func/logs")).toHaveLength(0);
  });
});
