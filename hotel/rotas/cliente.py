from fastapi import APIRouter, Body, Depends, Request

from .. import container as c
from ..dependencias import cliente_logado
from ..erros import ErroAPI
from ..modelos import Cliente, Reserva

router = APIRouter(prefix="/api")


def ok(**k):
    return {"ok": True, **k}


def _email(d: dict) -> str:
    return str(d.get("email") or "").strip().lower()


def _conta_escolhida(contas: list[dict], escolhida) -> str:
    escolhida = str(escolhida or "").strip().upper()
    if not escolhida:
        if len(contas) == 1:
            return contas[0]["codigo"]
        raise ErroAPI("Esse e-mail tem mais de uma conta: escolha qual delas vai receber a nova senha.")
    if escolhida not in [x["codigo"] for x in contas]:
        raise ErroAPI("Essa conta não usa esse e-mail.")
    return escolhida


@router.post("/cliente/cadastro")
def cadastro(request: Request, d: dict | None = Body(None)):
    d = d or {}
    novo = Cliente.de_dict(d)
    senha = Cliente.validar_senha(d.get("senha"))
    Cliente.conferir_confirmacao(senha, d.get("confirmar_senha"))
    if c.clientes.por_cpf(novo.cpf):
        raise ErroAPI("Já existe cliente com esse CPF.", 409)
    codigo = c.clientes.gerar_codigo()
    c.clientes.inserir({**novo.para_dict(), "codigo": codigo, "senha_hash": Cliente.hash_da_senha(senha)})
    c.logs.registrar("cadastro", f"cliente {codigo} se cadastrou pelo site")
    request.session["cliente"] = codigo
    return ok(codigo=codigo)


@router.post("/cliente/login")
def login(request: Request, d: dict | None = Body(None)):
    d = d or {}
    termo = str(d.get("login") or d.get("codigo") or "").strip()
    candidatos = [Cliente.de_linha(x) for x in c.clientes.por_login(termo)]
    if not candidatos:
        raise ErroAPI("Não achamos seu login.", 404, naoEncontrado=True)
    cli = next((x for x in candidatos if x.autenticar(d.get("senha", ""))), candidatos[0]).login(d.get("senha", ""))
    request.session["cliente"] = cli.codigo
    return ok(cliente=cli.saida())


@router.post("/cliente/logout")
def logout(request: Request):
    request.session.pop("cliente", None)
    return ok()


@router.get("/cliente/me")
def me(cli: Cliente = Depends(cliente_logado)):
    return Cliente.saida_de_linha(c.clientes.por_chave(cli.codigo))


@router.put("/cliente/me")
def editar_me(d: dict | None = Body(None), cli: Cliente = Depends(cliente_logado)):
    linha = cli.editar_proprios_dados(d or {}, c.sistema)
    return ok(cliente=Cliente.saida_de_linha(linha))


@router.post("/senha/email")
def senha_email(d: dict | None = Body(None)):
    email = str((d or {}).get("email") or "").strip().lower()
    if not c.clientes.por_email(email):
        raise ErroAPI("E-mail não cadastrado.", 404)
    codigo = c.recuperacao.gerar(email)
    print(f"[E-MAIL SIMULADO] código de recuperação para {email}: {codigo}")
    return ok(codigo_demo=codigo)


@router.post("/senha/codigo")
def senha_codigo(d: dict | None = Body(None)):
    d = d or {}
    email = _email(d)
    if not c.recuperacao.valido(email, d.get("codigo")):
        raise ErroAPI("Código inválido ou expirado.")
    return ok(contas=[{"codigo": x["codigo"], "nome": x["nome"]} for x in c.clientes.por_email(email)])


@router.post("/senha/nova")
def senha_nova(d: dict | None = Body(None)):
    d = d or {}
    email = _email(d)
    if not c.recuperacao.valido(email, d.get("codigo")):
        raise ErroAPI("Código inválido ou expirado.")
    senha = Cliente.validar_senha(d.get("senha"))
    Cliente.conferir_confirmacao(senha, d.get("confirmar_senha"))
    conta = _conta_escolhida(c.clientes.por_email(email), d.get("codigo_cliente"))
    c.clientes.trocar_senha(conta, Cliente.hash_da_senha(senha))
    c.recuperacao.consumir(email)
    c.logs.registrar("edição", f"cliente {conta} trocou a senha pela recuperação")
    return ok()


@router.get("/cliente/reservas")
def minhas_reservas(cli: Cliente = Depends(cliente_logado)):
    return c.reservas.do_cliente(cli.codigo)


@router.post("/cliente/reservas")
def reservar(d: dict | None = Body(None), cli: Cliente = Depends(cliente_logado)):
    d = d or {}
    return ok(reserva=cli.fazer_reserva(c.sistema, d.get("quarto"), d.get("entrada"), d.get("saida")))


@router.get("/cliente/reservas/{rid}")
def ver_reserva(rid: int, cli: Cliente = Depends(cliente_logado)):
    return cli.visualizar_reserva(c.sistema, rid)


@router.put("/cliente/reservas/{rid}")
def editar_reserva(rid: int, d: dict | None = Body(None), cli: Cliente = Depends(cliente_logado)):
    d = d or {}
    return ok(**cli.editar_reserva(c.sistema, rid, d.get("entrada"), d.get("saida")))


@router.post("/cliente/reservas/{rid}/disponibilidade")
def disponibilidade_edicao(rid: int, d: dict | None = Body(None), cli: Cliente = Depends(cliente_logado)):
    d = d or {}
    return cli.verificar_edicao(c.sistema, rid, d.get("entrada"), d.get("saida"))


@router.post("/cliente/reservas/{rid}/pagar")
def pagar(rid: int, d: dict | None = Body(None), cli: Cliente = Depends(cliente_logado)):
    d = d or {}
    if d.get("concordou_termos") is not True:
        mensagem = "Para pagar, concorde com os termos de cancelamento, reembolso e reservas."
        if "concordou_termos" not in d:
            mensagem += " Se a caixa Concordar não aparece, a página está desatualizada: aperte Ctrl+F5."
        raise ErroAPI(mensagem)
    c.reservas.expirar_pendentes()
    r = c.reservas.do_cliente_por_id(rid, cli.codigo)
    if not r or r["status"] != "pendente":
        raise ErroAPI("Reserva expirada ou já paga.", 409)
    if r.get("invalida"):
        raise ErroAPI(Reserva.MSG_INVALIDA, 409)
    c.reservas.pagar(rid)
    c.logs.registrar("pagamento", f"reserva {rid} paga via {d.get('forma', 'pix')}")
    return ok()


@router.delete("/cliente/reservas/{rid}")
def cancelar(rid: int, cli: Cliente = Depends(cliente_logado)):
    r = c.reservas.do_cliente_por_id(rid, cli.codigo)
    if not r:
        raise ErroAPI("Reserva não encontrada.", 404)
    if r["status"] != Reserva.CANCELADA:
        c.reservas.cancelar(rid)
        c.logs.registrar("exclusão", f"cliente {cli.codigo} cancelou a reserva {rid}")
    return ok()
