from fastapi import APIRouter, Body, Depends, Header, Query

from .. import container as c
from ..dependencias import _funcionario, funcionario_atual, gerente_atual
from ..modelos import Funcionario, Gerente

router = APIRouter(prefix="/api/func")


def ok(**k):
    return {"ok": True, **k}


@router.post("/validar")
def validar(d: dict | None = Body(None), x_codigo: str | None = Header(None)):
    f = _funcionario(x_codigo, bool((d or {}).get("gerente", False)))
    return ok(nome=f.nome, nivel=f.nivel)


@router.post("/clientes/preview")
def cli_preview(d: dict | None = Body(None), f: Funcionario = Depends(funcionario_atual)):
    return f.previa_cliente(d or {}, c.sistema)


@router.post("/clientes")
def cli_criar(d: dict | None = Body(None), f: Funcionario = Depends(funcionario_atual)):
    return ok(codigo=f.criar_cliente(d or {}, c.sistema))


@router.get("/clientes")
def cli_busca(q: str | None = Query(None)):
    return Funcionario.consultar_cliente(c.sistema, q)


@router.get("/clientes/{cod}")
def cli_ver(cod: str):
    return Funcionario.visualizar_cliente(c.sistema, cod)


@router.put("/clientes/{cod}")
def cli_editar(cod: str, d: dict | None = Body(None)):
    Funcionario.editar_dados_cliente(cod, d or {}, c.sistema)
    return ok()


@router.delete("/clientes/{cod}")
def cli_apagar(cod: str, g: Gerente = Depends(gerente_atual)):
    g.excluir_cliente(cod, c.sistema)
    return ok()


@router.post("/funcionarios/preview")
def fun_preview(d: dict | None = Body(None), g: Gerente = Depends(gerente_atual)):
    return g.previa_funcionario(d or {}, c.sistema)


@router.post("/funcionarios")
def fun_criar(d: dict | None = Body(None), g: Gerente = Depends(gerente_atual)):
    return ok(codigo=g.criar_funcionario(d or {}, c.sistema))


@router.get("/funcionarios")
def fun_busca(q: str | None = Query(None)):
    return Funcionario.consultar_funcionario(c.sistema, q)


@router.get("/funcionarios/{cod}")
def fun_ver(cod: str):
    return Funcionario.visualizar_funcionario(c.sistema, cod)


@router.put("/funcionarios/{cod}")
def fun_editar(cod: str, d: dict | None = Body(None), g: Gerente = Depends(gerente_atual)):
    g.editar_funcionario(cod, d or {}, c.sistema)
    return ok()


@router.delete("/funcionarios/{cod}")
def fun_apagar(cod: str, g: Gerente = Depends(gerente_atual)):
    g.excluir_funcionario(cod, c.sistema)
    return ok()


@router.put("/andares/{letra}")
def andar_editar(letra: str, d: dict | None = Body(None), g: Gerente = Depends(gerente_atual)):
    g.editar_andar(letra, d or {}, c.sistema)
    return ok()


@router.post("/quartos")
def quarto_criar(d: dict | None = Body(None), g: Gerente = Depends(gerente_atual)):
    return ok(numero=g.criar_quarto(d or {}, c.sistema))


@router.get("/quartos/{numero}")
def quarto_detalhe(numero: str):
    return Funcionario.consultar_quarto(c.sistema, numero)


@router.delete("/quartos/{numero}")
def quarto_apagar(numero: str, g: Gerente = Depends(gerente_atual)):
    g.excluir_quarto(numero, c.sistema)
    return ok()


@router.put("/quartos/{numero}")
def quarto_editar(numero: str, d: dict | None = Body(None), g: Gerente = Depends(gerente_atual)):
    g.editar_quarto(numero, d or {}, c.sistema)
    return ok()


@router.get("/reservas")
def res_listar():
    return Funcionario.listar_reservas(c.sistema)


@router.get("/reservas/{rid}")
def res_ver(rid: int):
    return Funcionario.visualizar_reserva(c.sistema, rid)


@router.post("/reservas/verificar")
def res_verificar(d: dict | None = Body(None), f: Funcionario = Depends(funcionario_atual)):
    return f.verificar_reserva(d or {}, c.sistema)


@router.post("/reservas")
def res_criar(d: dict | None = Body(None), f: Funcionario = Depends(funcionario_atual)):
    return ok(reserva=f.criar_reserva(d or {}, c.sistema))


@router.put("/reservas/{rid}")
def res_editar(rid: int, d: dict | None = Body(None), f: Funcionario = Depends(funcionario_atual)):
    return ok(**f.editar_reserva(rid, d or {}, c.sistema))


@router.delete("/reservas/{rid}")
def res_apagar(rid: int, f: Funcionario = Depends(funcionario_atual)):
    f.excluir_reserva(rid, c.sistema)
    return ok()


@router.get("/logs")
def ver_logs(g: Gerente = Depends(gerente_atual)):
    return c.logs.recentes(100)
