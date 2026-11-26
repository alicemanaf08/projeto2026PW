import datetime as dt
import math
import random
import re

from .erros import ErroAPI
from .modelos import Andar, Quarto, Reserva, hoje
from .repositorios import AndarRepositorio, QuartoRepositorio, ReservaRepositorio


class HotelServico:
    def __init__(self, andares: AndarRepositorio, quartos: QuartoRepositorio, reservas: ReservaRepositorio):
        self.andares, self.quartos, self.reservas = andares, quartos, reservas

    def obter_quarto(self, numero: str) -> Quarto:
        linha = self.quartos.por_chave(str(numero).upper())
        if not linha:
            raise ErroAPI("Quarto não encontrado.", 404)
        return Quarto.de_linha(linha)

    def andar_interditado(self, letra: str) -> bool:
        linha = self.andares.por_chave(str(letra).upper())
        return bool(linha and linha["interditado"])

    def status_quarto(self, quarto: Quarto, dia: dt.date | None = None) -> str:
        reservado = self.reservas.reservado_no_dia(quarto.numero, (dia or hoje()).isoformat())
        return quarto.atualizar_status(reservado, self.andar_interditado(quarto.andar))

    def quarto_com_status(self, quarto: Quarto) -> dict:
        self.status_quarto(quarto)
        return quarto.para_dict()

    def resumo_andares(self) -> list[dict]:
        saida = []
        for a in self.andares.listar():
            andar = Andar(a["letra"], a["interditado"])
            for linha in self.quartos.do_andar(a["letra"]):
                q = Quarto.de_linha(linha)
                self.status_quarto(q)
                andar.possuir_quarto(q)
            saida.append({"letra": andar.letra, "status": andar.atualizar_status(), "quartos": andar.num_quartos,
                          "interditado": int(andar.interditado)})
        return saida

    def editar_andar(self, letra: str, dados: dict) -> str:
        letra = str(letra).strip().upper()
        if not self.andares.por_chave(letra):
            raise ErroAPI("Andar não encontrado.", 404)
        interditado = dados.get("interditado")
        if interditado not in (0, 1, "0", "1", True, False):
            raise ErroAPI("Interditado deve ser 0 (não) ou 1 (sim).")
        self.andares.atualizar(letra, {"interditado": int(interditado)})
        return letra

    def quartos_do_andar(self, letra: str) -> list[dict]:
        return [self.quarto_com_status(Quarto.de_linha(q)) for q in self.quartos.do_andar(letra.upper())]

    def buscar_quartos(self, texto: str | None, letra: str | None = None, casal: int | None = None,
                       solteiro: int | None = None, ar: bool | None = None, banheira: bool | None = None) -> list[dict]:
        texto = (texto or "").strip()
        if not texto and casal is None and solteiro is None and ar is None and banheira is None:
            return []
        return [self.quarto_com_status(Quarto.de_linha(q))
                for q in self.quartos.buscar_descricao(texto, letra.upper() if letra else None,
                                                       casal, solteiro, ar, banheira)]

    def excluir_quarto(self, numero: str) -> str:
        quarto = self.obter_quarto(numero)
        if self.reservas.futuras_do_quarto(quarto.numero, hoje().isoformat()):
            raise ErroAPI("Quarto com reservas ativas ou futuras: cancele as reservas antes.", 409)
        self.quartos.apagar(quarto.numero)
        return quarto.numero

    def detalhe_funcionario(self, numero: str) -> dict:
        quarto = self.obter_quarto(numero)
        st = self.status_quarto(quarto)
        dia = hoje().isoformat()
        rs = self.reservas.do_quarto_a_partir_de(quarto.numero, dia)
        atual = next((r for r in rs if r["entrada"] <= dia), None) if st == Quarto.RESERVADO else None
        return {"quarto": quarto.para_dict(), "reserva": atual, "futuras": [r for r in rs if r is not atual]}

    def editar_quarto(self, numero: str, dados: dict) -> str:
        quarto = self.obter_quarto(numero)
        quarto.set_descricao(dados.get("descricao") or quarto.descricao)
        interditado = dados.get("interditado", quarto.interditado)
        if interditado not in (0, 1, "0", "1"):
            raise ErroAPI("Interditado deve ser 0 (não) ou 1 (sim).")
        quarto.interditar(bool(int(interditado)))
        self.quartos.atualizar(quarto.numero, {"descricao": quarto.descricao, "interditado": quarto.interditado})
        return quarto.numero

    def criar_quarto(self, dados: dict) -> str:
        numero = str(dados.get("numero") or "").strip().upper()
        if not re.fullmatch(r"[A-Z][0-9]{1,3}", numero):
            raise ErroAPI("Número do quarto: 1 letra do andar e até 3 números (ex.: A1).")
        descricao = Quarto.validar_descricao(dados.get("descricao"))
        if not descricao:
            raise ErroAPI("Informe a descrição do quarto.")
        try:
            valor = float(dados.get("valor_diaria"))
        except (TypeError, ValueError):
            valor = 0
        if not math.isfinite(valor) or valor <= 0:
            raise ErroAPI("Informe o valor da diária.")
        letra = numero[0]
        linha_andar = self.andares.por_chave(letra)
        andar = Andar(letra, linha_andar["interditado"] if linha_andar else False)
        for linha in self.quartos.do_andar(letra):
            andar.possuir_quarto(Quarto.de_linha(linha))
        status = str(dados.get("status") or Quarto.LIVRE).strip().lower()
        if status not in (Quarto.LIVRE, Quarto.INTERDITADO):
            raise ErroAPI("Status do quarto: livre ou interditado.")
        novo = Quarto(numero, letra, descricao, valor, self._camas(dados, "camas_casal"),
                      self._camas(dados, "camas_solteiro"), int(bool(dados.get("ar"))), int(bool(dados.get("banheira"))),
                      int(status == Quarto.INTERDITADO))
        andar.possuir_quarto(novo)
        if not linha_andar:
            self.andares.inserir({"letra": letra})
        self.quartos.inserir({k: v for k, v in novo.para_dict().items() if k != "status"})
        return numero

    @staticmethod
    def _camas(dados: dict, campo: str) -> int:
        texto = str(dados.get(campo) or 0)
        if not re.fullmatch(r"[0-9]{1,2}", texto):
            raise ErroAPI("Quantidade de camas: um número de 0 a 99.")
        return int(texto)


class ReservaServico:
    def __init__(self, hotel: HotelServico, reservas: ReservaRepositorio):
        self.hotel, self.reservas = hotel, reservas

    def verificar(self, numero, entrada, saida, atual: dict | None = None) -> tuple[bool, float]:
        try:
            quarto = self.hotel.obter_quarto(numero)
        except ErroAPI:
            raise ErroAPI("Quarto não encontrado.")
        e, s = Reserva.validar_periodo(entrada, saida, atual)
        ignorar = atual["id"] if atual else 0
        if quarto.interditado or self.hotel.andar_interditado(quarto.andar) or self.reservas.periodo_ocupado(quarto.numero, entrada, saida, ignorar):
            return False, 0
        return True, quarto.valor_total(e, s)

    def criar(self, cod_cliente, cod_func, numero, entrada, saida, status: str) -> dict:
        livre, valor = self.verificar(numero, entrada, saida)
        if not livre:
            raise ErroAPI("Quarto reservado nessa data.", 409)
        return self.reservas.criar(cod_cliente, cod_func, str(numero).upper(), entrada, saida, valor, status)

    def editar(self, rid: int, entrada, saida, cod_func: str, status: str | None = None) -> tuple[dict, float]:
        self.reservas.expirar_pendentes()
        r = self.reservas.ativa(rid)
        if not r:
            raise ErroAPI("Reserva não encontrada.", 404)
        novo = r["status"] if status in (None, "") else str(status).strip().lower()
        if novo not in Reserva.STATUS_EDITAVEIS:
            raise ErroAPI("Status de pagamento inválido: use pendente, confirmada ou paga.")
        livre, valor = self.verificar(r["quarto"], entrada, saida, atual=r)
        if not livre:
            raise ErroAPI("Quarto reservado nessa data.", 409)
        self.reservas.atualizar(rid, {"entrada": entrada, "saida": saida, "valor": valor, "cod_funcionario": cod_func,
                                      "status": novo, "expira_em": Reserva.expiracao(novo, entrada)})
        return r, valor


class RecuperacaoSenha:

    VALIDADE = dt.timedelta(minutes=15)

    def __init__(self):
        self._codigos: dict[str, tuple[str, dt.datetime]] = {}

    def gerar(self, email: str) -> str:
        codigo = f"{random.randint(0, 999999):06d}"
        self._codigos[email] = (codigo, dt.datetime.now() + self.VALIDADE)
        return codigo

    def valido(self, email, codigo) -> bool:
        r = self._codigos.get(email)
        return bool(r and r[0] == str(codigo) and r[1] > dt.datetime.now())

    def consumir(self, email) -> None:
        self._codigos.pop(email, None)


class Sistema:

    def __init__(self, clientes, funcionarios, andares, quartos, reservas, logs, hotel, reserva_servico, recuperacao):
        self.clientes, self.funcionarios, self.andares, self.quartos = clientes, funcionarios, andares, quartos
        self.reservas, self.logs, self.hotel = reservas, logs, hotel
        self.reserva_servico, self.recuperacao = reserva_servico, recuperacao
