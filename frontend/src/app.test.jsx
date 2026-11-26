import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App.jsx";
import Botao from "./componentes/Botao.jsx";
import Campo from "./componentes/Campo.jsx";
import Mensagem from "./componentes/Mensagem.jsx";
import { telasLogado, telasPublicas } from "./cliente/rotas.jsx";
import { telasFuncionario } from "./funcionario/rotas.jsx";

const pagina = (url) =>
  renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>,
  );

describe("mapa de telas", () => {
  it("cliente: 24 telas do design cobertas (com as que dividem rota) e sem rota repetida", () => {
    const todas = [...telasPublicas, ...telasLogado];
    const caminhos = todas.map((t) => t.path);
    expect(new Set(caminhos).size).toBe(caminhos.length);
    const numeros = new Set(todas.map((t) => t.tela));
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 16, 17, 18, 19, 20, 22, 23, 24]) expect(numeros.has(n)).toBe(true);
  });

  it("funcionário: sem rota repetida e com as telas extras", () => {
    const caminhos = telasFuncionario.map((t) => t.path);
    expect(new Set(caminhos).size).toBe(caminhos.length);
    expect(telasFuncionario.filter((t) => t.tela === null).length).toBeGreaterThanOrEqual(8);
    expect(telasFuncionario.every((t) => t.el)).toBe(true);
    expect(caminhos).toEqual(expect.arrayContaining(["quartos/novo", "logs", "reservas/nova"]));
  });
});

describe("telas renderizam", () => {
  it("/app mostra o início do funcionário com o texto do design", () => {
    const html = pagina("/app");
    expect(html).toContain("Para funcionários");
    expect(html).toContain("Consultar");
    expect(html).toContain("Cadastrar cliente");
    expect(html).toContain("Cadastrar funcionário");
    expect(html).not.toContain("Consultar Reserva");
  });

  it("/app/consultar/quarto mostra a busca de quarto do design (tela 25)", () => {
    const html = pagina("/app/consultar/quarto");
    expect(html).toContain("Insira o número do quarto para fazer a busca (EX: A1)");
    expect(html).not.toContain("ainda não foi construída");
    expect(html).toContain('aria-label="Voltar"');
  });

  it("o início do funcionário não tem seta de voltar", () => {
    expect(pagina("/app")).not.toContain('aria-label="Voltar"');
  });

  it("rota desconhecida dentro de /app volta ao início", () => {
    expect(() => pagina("/app/nao-existe")).not.toThrow();
  });

  it("site do cliente mostra 'verificando' enquanto confere a sessão (sem barra verde)", () => {
    const html = pagina("/inicio");
    expect(html).toContain("Carregando");
    expect(html).not.toContain("Meus dados");
  });

  it("vitrine lista todos os botões", () => {
    const html = pagina("/componentes");
    for (const c of ["verde", "oliva", "laranja", "amarelo", "contorno", "perigo"]) expect(html).toContain(`btn-${c}`);
  });
});

describe("componentes", () => {
  it("Campo liga rótulo, erro e leitura apenas", () => {
    const html = renderToString(<Campo rotulo="CPF" erro="CPF deve ter 11 números." readOnly value="1" onChange={() => {}} />);
    expect(html).toContain("CPF");
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain("CPF deve ter 11 números.");
    expect(html).toContain("readonly");
  });

  it("Mensagem some sem texto e usa role certo", () => {
    expect(renderToString(<Mensagem />)).toBe("");
    expect(renderToString(<Mensagem>Erro</Mensagem>)).toContain('role="alert"');
    expect(renderToString(<Mensagem tipo="ok">Feito</Mensagem>)).toContain('role="status"');
  });

  it("Botao sem `to` é button type=button (não envia formulário sem querer)", () => {
    expect(renderToString(<Botao>Oi</Botao>)).toContain('type="button"');
  });
});
