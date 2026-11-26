import socket
import sys
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from starlette.middleware.sessions import SessionMiddleware

from hotel.config import Config

Config.validar()

from hotel import container
from hotel.erros import ErroAPI
from hotel.rotas import cliente, funcionario, publico


@asynccontextmanager
async def ciclo_de_vida(_):
    container.banco.inicializar()
    yield


app = FastAPI(title="Hotel Shiva", lifespan=ciclo_de_vida)
app.add_middleware(SessionMiddleware, secret_key=Config.SECRET_KEY, same_site="lax", max_age=None)


@app.exception_handler(ErroAPI)
async def tratar_erro(_: Request, e: ErroAPI):
    return JSONResponse({"erro": e.mensagem, **e.extra}, status_code=e.status)


@app.exception_handler(RequestValidationError)
async def tratar_validacao(_: Request, e: RequestValidationError):
    return JSONResponse({"erro": "Dados inválidos."}, status_code=400)


app.include_router(publico.router)
app.include_router(cliente.router)
app.include_router(funcionario.router)


FRONT = Config.FRONT

SEM_FRONT = """<!doctype html><meta charset="utf-8"><title>Hotel Shiva</title>
<body style="font-family:sans-serif;max-width:36rem;margin:3rem auto;line-height:1.5">
<h1>Front-end ainda não compilado</h1>
<p>Feche esta janela e rode <b>iniciar.bat</b>: ele prepara o site sozinho.</p>
<p>Ou, à mão: <code>cd frontend</code>, <code>npm install</code> e <code>npm run build</code>.</p>"""


@app.get("/{caminho:path}", include_in_schema=False)
def front(caminho: str):
    if caminho == "api" or caminho.startswith("api/"):
        raise ErroAPI("Rota não encontrada.", 404)
    raiz = FRONT.resolve()
    index = raiz / "index.html"
    if not index.is_file():
        return HTMLResponse(SEM_FRONT, status_code=503)
    if caminho:
        alvo = (raiz / caminho).resolve()
        if raiz in alvo.parents and alvo.is_file():
            return FileResponse(alvo)
        if "." in caminho.rsplit("/", 1)[-1]:
            raise ErroAPI("Arquivo não encontrado.", 404)
    return FileResponse(index, headers={"Cache-Control": "no-cache"})


def porta_ocupada(porta: int, host: str = "127.0.0.1") -> bool:
    if host in ("0.0.0.0", ""):
        host = "127.0.0.1"
    try:
        with socket.create_connection((host, porta), timeout=1):
            return True
    except OSError:
        return False


AVISO_PORTA = """
ATENCAO: a porta {porta} ja esta em uso. Provavelmente outra janela do Hotel Shiva ficou aberta,
e o navegador mostraria o site ANTIGO. Feche as outras janelas pretas (ou reinicie o computador)
e rode de novo.
"""


if __name__ == "__main__":
    if porta_ocupada(Config.PORT, Config.HOST):
        print(AVISO_PORTA.format(porta=Config.PORT))
        sys.exit(1)
    if "--conferir-porta" in sys.argv:
        sys.exit(0)
    print(f"Cliente: http://localhost:{Config.PORT}/   |   Funcionário: http://localhost:{Config.PORT}/app")
    uvicorn.run(app, host=Config.HOST, port=Config.PORT)
