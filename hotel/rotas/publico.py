from fastapi import APIRouter, Body, Query

from .. import container as c
from ..config import DadosHotel

router = APIRouter(prefix="/api")


@router.get("/andares")
def andares():
    return c.hotel.resumo_andares()


@router.get("/andares/{letra}/quartos")
def quartos_do_andar(letra: str):
    return c.hotel.quartos_do_andar(letra)


@router.get("/quartos")
def buscar_quartos(busca: str | None = Query(None), andar: str | None = Query(None),
                   casal: int | None = Query(None, ge=0), solteiro: int | None = Query(None, ge=0),
                   ar: bool | None = Query(None), banheira: bool | None = Query(None)):
    return c.hotel.buscar_quartos(busca, andar, casal, solteiro, ar, banheira)


@router.get("/hotel/info")
def info_hotel():
    return DadosHotel.INFO


@router.get("/quartos/{numero}")
def quarto(numero: str):
    return c.hotel.quarto_com_status(c.hotel.obter_quarto(numero))


@router.post("/quartos/{numero}/disponibilidade")
def disponibilidade(numero: str, d: dict | None = Body(None)):
    d = d or {}
    livre, valor = c.reserva_servico.verificar(numero, d.get("entrada"), d.get("saida"))
    return {"livre": livre, "valor": valor}
