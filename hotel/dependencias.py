from fastapi import Header, Request

from . import container as c
from .erros import ErroAPI
from .modelos import Cliente, Funcionario, Gerente


def _funcionario(codigo: str | None, gerente: bool) -> Funcionario:
    codigo = (codigo or "").strip().upper()
    linha = c.funcionarios.por_chave(codigo)
    f = Funcionario.de_linha(linha) if linha else None
    if not f or not f.autenticar(codigo):
        raise ErroAPI("Código de funcionário inválido.", 403)
    if gerente and not f.eh_gerente:
        raise ErroAPI("Ação restrita ao gerente: informe um código de gerente.", 403)
    return f


def funcionario_atual(x_codigo: str | None = Header(None)) -> Funcionario:
    return _funcionario(x_codigo, gerente=False)


def gerente_atual(x_codigo: str | None = Header(None)) -> Gerente:
    return _funcionario(x_codigo, gerente=True)


def cliente_logado(request: Request) -> Cliente:
    cod = request.session.get("cliente")
    linha = c.clientes.por_chave(cod) if cod else None
    if not linha:
        raise ErroAPI("Faça login.", 401)
    return Cliente.de_linha(linha)
