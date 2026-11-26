import datetime as dt
from abc import ABC, abstractmethod
from typing import TYPE_CHECKING

from werkzeug.security import check_password_hash, generate_password_hash

from .erros import ErroAPI

if TYPE_CHECKING:
    from .servicos import Sistema


def hoje() -> dt.date:
    return dt.date.today()


def agora() -> str:
    return dt.datetime.now().isoformat(timespec="seconds")


def _texto(v) -> str:
    return v.strip() if isinstance(v, str) else ("" if v is None else str(v))


def _so_numeros(v: str, tamanho: int | None = None, maximo: int | None = None) -> bool:
    if not v.isdigit():
        return False
    return len(v) == tamanho if tamanho else len(v) <= (maximo or len(v))


class Endereco:

    CAMPOS = ("rua", "bairro", "numero", "cidade", "estado")

    def __init__(self, rua, bairro, numero, cidade, estado, validar: bool = True):
        self.__rua, self.__bairro, self.__numero = _texto(rua), _texto(bairro), _texto(numero)
        self.__cidade, self.__estado = _texto(cidade), _texto(estado)
        if validar:
            self.validar()

    def validar(self) -> None:
        if not _so_numeros(self.__numero, maximo=6):
            raise ErroAPI("Número do endereço: até 6 dígitos.")

    rua = property(lambda self: self.__rua)
    bairro = property(lambda self: self.__bairro)
    numero = property(lambda self: self.__numero)
    cidade = property(lambda self: self.__cidade)
    estado = property(lambda self: self.__estado)

    def para_dict(self) -> dict:
        return {c: getattr(self, c) for c in self.CAMPOS}

    @classmethod
    def de_linha(cls, linha: dict) -> "Endereco":
        return cls(**{c: linha.get(c) for c in cls.CAMPOS}, validar=False)


class Pessoa(ABC):

    PREFIXO: str
    DIGITOS: int
    EXTRAS: tuple = ()

    def __init__(self, cpf, nome, nascimento, telefone, endereco: Endereco, validar: bool = True):
        self.__cpf, self.__nome = _texto(cpf), _texto(nome)
        self.__nascimento, self.__telefone = _texto(nascimento), _texto(telefone)
        self.__endereco = endereco
        if validar:
            self._validar()

    def _validar(self) -> None:
        self.__endereco.validar()
        if len(self.__nome) > 200:
            raise ErroAPI("Nome com até 200 caracteres.")
        if not _so_numeros(self.__cpf, tamanho=11):
            raise ErroAPI("CPF deve ter 11 números.")
        if not _so_numeros(self.__telefone, tamanho=11):
            raise ErroAPI("Telefone deve ter 11 números (com DDD).")
        try:
            nascimento = dt.date.fromisoformat(self.__nascimento)
        except ValueError:
            raise ErroAPI("Data de nascimento inválida.")
        if nascimento > hoje():
            raise ErroAPI("A data de nascimento não pode ser no futuro.")

    def get_cpf(self) -> str:
        return self.__cpf

    def get_nome(self) -> str:
        return self.__nome

    def set_nome(self, nome: str) -> None:
        nome = _texto(nome)
        if not nome:
            raise ErroAPI("Informe o nome.")
        if len(nome) > 200:
            raise ErroAPI("Nome com até 200 caracteres.")
        self.__nome = nome

    cpf = property(get_cpf)
    nome = property(get_nome, set_nome)
    nascimento = property(lambda self: self.__nascimento)
    telefone = property(lambda self: self.__telefone)
    endereco = property(lambda self: self.__endereco)

    @abstractmethod
    def autenticar(self, credencial) -> bool:
        pass

    @property
    @abstractmethod
    def rotulo(self) -> str:
        ...

    def para_dict(self) -> dict:
        base = {"nome": self.nome, "cpf": self.cpf, "nascimento": self.nascimento, "telefone": self.telefone}
        return {**base, **self.endereco.para_dict(), **{c: getattr(self, c) for c in self.EXTRAS}}

    @classmethod
    def codigo_valido(cls, codigo: str) -> bool:
        p, n = cls.PREFIXO, cls.DIGITOS
        return len(codigo) == len(p) + n and codigo.startswith(p) and codigo[len(p):].isdigit()

    @classmethod
    def _montar(cls, base: dict, extras: dict, dados: dict):
        return cls(**base, **extras, validar=False)

    @classmethod
    def de_dict(cls, dados: dict):
        dados = dados or {}
        campos = ("nome", "cpf", "nascimento", "telefone") + Endereco.CAMPOS + cls.EXTRAS
        v = {c: _texto(dados.get(c)) for c in campos}
        if any(not x for x in v.values()):
            raise ErroAPI("Preencha todos os campos.")
        end = Endereco(*(v[c] for c in Endereco.CAMPOS), validar=False)
        base = dict(cpf=v["cpf"], nome=v["nome"], nascimento=v["nascimento"], telefone=v["telefone"], endereco=end)
        pessoa = cls._montar(base, {c: v[c] for c in cls.EXTRAS}, dados)
        pessoa._validar()
        return pessoa


class Cliente(Pessoa):
    PREFIXO, DIGITOS = "CL", 5
    EXTRAS = ("email",)
    rotulo = "cliente"

    def __init__(self, cpf, nome, nascimento, telefone, endereco, email, codigo=None,
                 relacionados=None, senha_hash=None, validar: bool = True):
        self.__email, self.__codigo = _texto(email), codigo
        self.__senha_hash = senha_hash
        self.relacionados = relacionados
        super().__init__(cpf, nome, nascimento, telefone, endereco, validar)

    def _validar(self) -> None:
        super()._validar()
        if "@" not in self.__email:
            raise ErroAPI("E-mail inválido.")

    email = property(lambda self: self.__email)
    codigo = property(lambda self: self.__codigo)

    @classmethod
    def _montar(cls, base: dict, extras: dict, dados: dict):
        rel = _texto(dados.get("relacionados")) if "relacionados" in dados else None
        return cls(**base, **extras, relacionados=rel, validar=False)

    @classmethod
    def de_linha(cls, linha: dict) -> "Cliente":
        return cls(linha["cpf"], linha["nome"], linha["nascimento"], linha["telefone"], Endereco.de_linha(linha),
                   linha["email"], linha["codigo"], linha.get("relacionados"), linha.get("senha_hash"), validar=False)

    def autenticar_senha(self, senha) -> bool:
        return bool(self.__senha_hash) and check_password_hash(self.__senha_hash, str(senha or ""))

    def autenticar(self, credencial) -> bool:
        return self.autenticar_senha(credencial)

    def login(self, senha) -> "Cliente":
        if not self.autenticar(senha):
            raise ErroAPI("Senha incorreta.", 401)
        return self

    @staticmethod
    def validar_senha(senha) -> str:
        s = _texto(senha)
        if not (s.isdigit() and 1 <= len(s) <= 8):
            raise ErroAPI("A senha deve ter de 1 a 8 números.")
        return s

    @staticmethod
    def conferir_confirmacao(senha, confirmar) -> None:
        if confirmar is not None and _texto(confirmar) != _texto(senha):
            raise ErroAPI("As senhas não conferem.")

    @staticmethod
    def hash_da_senha(senha) -> str:
        return generate_password_hash(Cliente.validar_senha(senha))

    def fazer_reserva(self, sistema: "Sistema", numero, entrada, saida) -> dict:
        r = sistema.reserva_servico.criar(self.codigo, None, numero, entrada, saida, Reserva.PENDENTE)
        sistema.logs.registrar("reserva", f"cliente {self.codigo} reservou {r['quarto']} ({r['entrada']} a {r['saida']})")
        return r

    def consultar_quarto(self, sistema: "Sistema", numero) -> dict:
        return sistema.hotel.quarto_com_status(sistema.hotel.obter_quarto(numero))

    def visualizar_reserva(self, sistema: "Sistema", rid: int) -> dict:
        sistema.reservas.expirar_pendentes()
        r = sistema.reservas.do_cliente_por_id(rid, self.codigo)
        if not r or r["status"] == Reserva.CANCELADA:
            raise ErroAPI("Reserva não encontrada.", 404)
        return r

    def _reserva_editavel(self, sistema: "Sistema", rid: int) -> dict:
        r = self.visualizar_reserva(sistema, rid)
        if r.get("invalida"):
            raise ErroAPI(Reserva.MSG_INVALIDA, 409)
        if r["status"] != Reserva.PENDENTE:
            raise ErroAPI("Reserva já paga: só o hotel pode alterá-la.", 403)
        return r

    def verificar_edicao(self, sistema: "Sistema", rid: int, entrada, saida) -> dict:
        r = self._reserva_editavel(sistema, rid)
        livre, valor = sistema.reserva_servico.verificar(r["quarto"], entrada, saida, atual=r)
        return {"livre": livre, "valor": valor}

    def editar_reserva(self, sistema: "Sistema", rid: int, entrada, saida) -> dict:
        self._reserva_editavel(sistema, rid)
        _, valor = sistema.reserva_servico.editar(rid, entrada, saida, None)
        sistema.logs.registrar("edição", f"cliente {self.codigo} editou a reserva {rid} ({entrada} a {saida})")
        return {"reserva": sistema.reservas.por_chave(rid), "valor": valor}

    def editar_proprios_dados(self, dados: dict, sistema: "Sistema") -> dict:
        novo = Cliente.de_dict(dados)
        if sistema.clientes.cpf_em_uso(novo.cpf, self.codigo):
            raise ErroAPI("CPF já usado por outro cliente.", 409)
        campos = novo.para_dict(com_relacionados=False)
        rel = sistema.clientes.validar_relacionados(dados.get("relacionados"), self.codigo) if "relacionados" in dados else None
        if dados.get("senha"):
            Cliente.conferir_confirmacao(dados["senha"], dados.get("confirmar_senha"))
            campos["senha_hash"] = Cliente.hash_da_senha(dados["senha"])
        sistema.clientes.atualizar(self.codigo, campos)
        if rel is not None:
            sistema.clientes.sincronizar_relacionados(self.codigo, rel)
        sistema.logs.registrar("edição", f"cliente {self.codigo} editou os próprios dados")
        return sistema.clientes.por_chave(self.codigo)

    def para_dict(self, com_relacionados: bool = True) -> dict:
        d = super().para_dict()
        if com_relacionados and self.relacionados is not None:
            d["relacionados"] = self.relacionados
        return d

    def saida(self) -> dict:
        return {**self.para_dict(), "codigo": self.codigo, "tem_senha": bool(self.__senha_hash)}

    @staticmethod
    def saida_de_linha(linha: dict) -> dict:
        d = dict(linha)
        d["tem_senha"] = bool(d.pop("senha_hash", None))
        return d


class Funcionario(Pessoa):
    PREFIXO, DIGITOS = "FN", 5
    EXTRAS = ("cargo",)
    rotulo = "funcionário"
    NIVEL = "funcionario"
    eh_gerente = False

    def __init__(self, cpf, nome, nascimento, telefone, endereco, cargo, codigo=None,
                 nivel: str | None = None, validar: bool = True):
        self.__cargo, self.__codigo = _texto(cargo), codigo
        self.__nivel = nivel or self.NIVEL
        super().__init__(cpf, nome, nascimento, telefone, endereco, validar)

    cargo = property(lambda self: self.__cargo)
    codigo = property(lambda self: self.__codigo)
    nivel = property(lambda self: self.__nivel)

    @classmethod
    def de_linha(cls, linha: dict) -> "Funcionario":
        tipo = Gerente if linha.get("nivel") == "gerente" else Funcionario
        return tipo(linha["cpf"], linha["nome"], linha["nascimento"], linha["telefone"], Endereco.de_linha(linha),
                    linha["cargo"], linha["codigo"], linha.get("nivel"), validar=False)

    def autenticar(self, credencial) -> bool:
        return _texto(credencial).upper() == self.codigo

    @staticmethod
    def consultar_quarto(sistema: "Sistema", numero) -> dict:
        return sistema.hotel.detalhe_funcionario(numero)

    @staticmethod
    def consultar_cliente(sistema: "Sistema", termo) -> list[dict]:
        achados = sistema.clientes.buscar(termo) if _texto(termo) else sistema.clientes.listar()
        return [Cliente.saida_de_linha(x) for x in achados]

    @staticmethod
    def consultar_funcionario(sistema: "Sistema", termo) -> list[dict]:
        return sistema.funcionarios.buscar(termo) if _texto(termo) else sistema.funcionarios.listar()

    @staticmethod
    def visualizar_cliente(sistema: "Sistema", codigo: str) -> dict:
        linha = sistema.clientes.por_chave(_texto(codigo).upper())
        if not linha:
            raise ErroAPI("Cliente não encontrado.", 404)
        return Cliente.saida_de_linha(linha)

    @staticmethod
    def visualizar_funcionario(sistema: "Sistema", codigo: str) -> dict:
        linha = sistema.funcionarios.por_chave(_texto(codigo).upper())
        if not linha:
            raise ErroAPI("Funcionário não encontrado.", 404)
        return linha

    @staticmethod
    def listar_reservas(sistema: "Sistema") -> list[dict]:
        return sistema.reservas.listar()

    @staticmethod
    def visualizar_reserva(sistema: "Sistema", rid: int) -> dict:
        r = sistema.reservas.visualizar(rid)
        if not r:
            raise ErroAPI("Reserva não encontrada.", 404)
        return r

    def previa_cliente(self, dados: dict, sistema: "Sistema") -> dict:
        return self._previa(Cliente, sistema.clientes, dados)

    def criar_cliente(self, dados: dict, sistema: "Sistema") -> str:
        return self._criar_pessoa(Cliente, sistema.clientes, dados, sistema)

    @staticmethod
    def editar_dados_cliente(codigo: str, dados: dict, sistema: "Sistema") -> None:
        Funcionario._editar_pessoa(Cliente, sistema.clientes, codigo, dados, sistema)

    def verificar_reserva(self, dados: dict, sistema: "Sistema") -> dict:
        self._cliente_existente(dados, sistema)
        livre, valor = sistema.reserva_servico.verificar(dados.get("quarto"), dados.get("entrada"), dados.get("saida"))
        return {"livre": livre, "valor": valor}

    def criar_reserva(self, dados: dict, sistema: "Sistema") -> dict:
        cod = self._cliente_existente(dados, sistema)
        r = sistema.reserva_servico.criar(cod, self.codigo, dados.get("quarto"), dados.get("entrada"),
                                          dados.get("saida"), Reserva.CONFIRMADA)
        sistema.logs.registrar("reserva", f"reserva {r['id']} quarto {r['quarto']} cliente {r['cod_cliente']}", self.codigo)
        return r

    def editar_reserva(self, rid: int, dados: dict, sistema: "Sistema") -> dict:
        r, valor = sistema.reserva_servico.editar(rid, dados.get("entrada"), dados.get("saida"), self.codigo,
                                                  dados.get("status"))
        sistema.logs.registrar("edição", f"reserva {rid}", self.codigo)
        return {"valor": valor, "cod_cliente": r["cod_cliente"]}

    def excluir_reserva(self, rid: int, sistema: "Sistema") -> None:
        r = sistema.reservas.por_chave(rid)
        if not r:
            raise ErroAPI("Reserva não encontrada.", 404)
        if r["status"] == Reserva.CANCELADA:
            return
        sistema.reservas.cancelar(rid)
        sistema.logs.registrar("exclusão", f"reserva {rid}", self.codigo)

    @staticmethod
    def _cliente_existente(dados: dict, sistema: "Sistema") -> str:
        cod = _texto(dados.get("cod_cliente")).upper()
        if not sistema.clientes.por_chave(cod):
            raise ErroAPI("Cliente não encontrado.", 404)
        return cod

    @staticmethod
    def _previa(modelo: type[Pessoa], repo, dados: dict) -> dict:
        pessoa = modelo.de_dict(dados)
        existente = repo.por_cpf(pessoa.cpf)
        if existente:
            return {"existe": True, "codigo": existente["codigo"]}
        return {"existe": False, "codigo": repo.gerar_codigo()}

    def _criar_pessoa(self, modelo: type[Pessoa], repo, dados: dict, sistema: "Sistema") -> str:
        pessoa = modelo.de_dict(dados)
        if repo.por_cpf(pessoa.cpf):
            raise ErroAPI("Cadastro já existe.", 409)
        pedido = _texto(dados.get("codigo")).upper()
        codigo = pedido if modelo.codigo_valido(pedido) and not repo.por_chave(pedido) else repo.gerar_codigo()
        rel = repo.validar_relacionados(dados.get("relacionados"), codigo) if modelo is Cliente else None
        repo.inserir({**pessoa.para_dict(), "codigo": codigo, **({"relacionados": ""} if rel is not None else {})})
        if rel:
            repo.sincronizar_relacionados(codigo, rel)
        sistema.logs.registrar("cadastro", f"{pessoa.rotulo} {codigo}", self.codigo)
        return codigo

    @staticmethod
    def _editar_pessoa(modelo: type[Pessoa], repo, codigo: str, dados: dict, sistema: "Sistema", autor: str | None = None) -> None:
        codigo = _texto(codigo).upper()
        pessoa = modelo.de_dict(dados)
        if not repo.por_chave(codigo):
            raise ErroAPI("Não encontrado.", 404)
        if repo.cpf_em_uso(pessoa.cpf, codigo):
            raise ErroAPI("CPF já usado por outro cadastro.", 409)
        rel = repo.validar_relacionados(dados.get("relacionados"), codigo) if modelo is Cliente and "relacionados" in dados else None
        campos = pessoa.para_dict()
        campos.pop("relacionados", None)
        repo.atualizar(codigo, campos)
        if rel is not None:
            repo.sincronizar_relacionados(codigo, rel)
        sistema.logs.registrar("edição", f"{pessoa.rotulo} {codigo}", autor)


class Gerente(Funcionario):

    PREFIXO = "GR"
    NIVEL = "gerente"
    eh_gerente = True

    def autenticar(self, credencial) -> bool:
        return super().autenticar(credencial) and self.nivel == "gerente"

    def previa_funcionario(self, dados: dict, sistema: "Sistema") -> dict:
        return self._previa(Funcionario, sistema.funcionarios, dados)

    def criar_funcionario(self, dados: dict, sistema: "Sistema") -> str:
        return self._criar_pessoa(Funcionario, sistema.funcionarios, dados, sistema)

    def editar_funcionario(self, codigo: str, dados: dict, sistema: "Sistema") -> None:
        self._editar_pessoa(Funcionario, sistema.funcionarios, codigo, dados, sistema, self.codigo)

    def excluir_funcionario(self, codigo: str, sistema: "Sistema") -> None:
        codigo = _texto(codigo).upper()
        if codigo == self.codigo:
            raise ErroAPI("Você não pode apagar o próprio cadastro.")
        if not sistema.funcionarios.por_chave(codigo):
            raise ErroAPI("Funcionário não encontrado.", 404)
        sistema.funcionarios.apagar(codigo)
        sistema.logs.registrar("exclusão", f"funcionário {codigo}", self.codigo)

    def editar_quarto(self, numero: str, dados: dict, sistema: "Sistema") -> None:
        num = sistema.hotel.editar_quarto(numero, dados)
        sistema.logs.registrar("edição", f"quarto {num}", self.codigo)

    def editar_andar(self, letra: str, dados: dict, sistema: "Sistema") -> None:
        letra = sistema.hotel.editar_andar(letra, dados)
        sistema.logs.registrar("edição", f"andar {letra}", self.codigo)

    def criar_quarto(self, dados: dict, sistema: "Sistema") -> str:
        numero = sistema.hotel.criar_quarto(dados)
        sistema.logs.registrar("cadastro", f"quarto {numero}", self.codigo)
        return numero

    def excluir_quarto(self, numero: str, sistema: "Sistema") -> None:
        numero = sistema.hotel.excluir_quarto(numero)
        sistema.logs.registrar("exclusão", f"quarto {numero}", self.codigo)

    def excluir_cliente(self, codigo: str, sistema: "Sistema") -> None:
        codigo = _texto(codigo).upper()
        if not sistema.clientes.por_chave(codigo):
            raise ErroAPI("Cliente não encontrado.", 404)
        sistema.reservas.cancelar_do_cliente(codigo)
        sistema.clientes.remover_dos_relacionados(codigo)
        sistema.clientes.apagar(codigo)
        sistema.logs.registrar("exclusão", f"cliente {codigo}", self.codigo)


class Quarto:
    LIVRE, RESERVADO, INTERDITADO = "livre", "reservado", "interditado"

    def __init__(self, numero, andar, descricao, valor_diaria, camas_casal=0, camas_solteiro=0,
                 ar=0, banheira=0, interditado=0):
        self.__numero, self.__andar = numero, andar
        self.__descricao = _texto(descricao)
        self.__interditado = bool(interditado)
        self.__status = self.INTERDITADO if self.__interditado else self.LIVRE
        self.valor_diaria = valor_diaria
        self.camas_casal, self.camas_solteiro, self.ar, self.banheira = camas_casal, camas_solteiro, ar, banheira

    @classmethod
    def de_linha(cls, linha: dict) -> "Quarto":
        return cls(linha["numero"], linha["andar"], linha["descricao"], linha["valor_diaria"], linha["camas_casal"],
                   linha["camas_solteiro"], linha["ar"], linha["banheira"], linha["interditado"])

    numero = property(lambda self: self.__numero)
    andar = property(lambda self: self.__andar)
    interditado = property(lambda self: int(self.__interditado))
    status = property(lambda self: self.__status)

    def get_descricao(self) -> str:
        return self.__descricao

    def set_descricao(self, texto: str) -> None:
        self.__descricao = self.validar_descricao(texto)

    descricao = property(get_descricao, set_descricao)

    def interditar(self, interditado: bool) -> None:
        self.__interditado = bool(interditado)

    def atualizar_status(self, reservado: bool = False, andar_interditado: bool = False) -> str:
        if self.__interditado or andar_interditado:
            self.__status = self.INTERDITADO
        else:
            self.__status = self.RESERVADO if reservado else self.LIVRE
        return self.__status

    def valor_total(self, entrada: dt.date, saida: dt.date) -> float:
        return self.valor_diaria * (saida - entrada).days

    def para_dict(self) -> dict:
        return {"numero": self.numero, "andar": self.andar, "descricao": self.descricao,
                "camas_casal": self.camas_casal, "camas_solteiro": self.camas_solteiro, "ar": self.ar,
                "banheira": self.banheira, "valor_diaria": self.valor_diaria,
                "interditado": self.interditado, "status": self.status}

    @staticmethod
    def validar_descricao(texto: str) -> str:
        texto = _texto(texto)
        if len(texto) > 200:
            raise ErroAPI("Descrição com até 200 caracteres.")
        return texto


class Andar:

    LIMITE_QUARTOS = 20
    LIVRE, TODO_RESERVADO, INTERDITADO = "livre", "todo reservado", "interditado"

    def __init__(self, letra: str, interditado: bool = False):
        self.__letra = _texto(letra).upper()
        self.__quartos: list[Quarto] = []
        self.interditado = bool(interditado)

    letra = property(lambda self: self.__letra)
    quartos = property(lambda self: list(self.__quartos))
    num_quartos = property(lambda self: len(self.__quartos))

    def possuir_quarto(self, quarto: Quarto) -> None:
        if not quarto.numero.startswith(self.letra):
            raise ErroAPI(f"O quarto {quarto.numero} não pertence ao andar {self.letra}.")
        if any(q.numero == quarto.numero for q in self.__quartos):
            raise ErroAPI("Esse quarto já existe.", 409)
        if self.num_quartos >= self.LIMITE_QUARTOS:
            raise ErroAPI(f"O andar {self.letra} já tem {self.LIMITE_QUARTOS} quartos.", 409)
        self.__quartos.append(quarto)

    def atualizar_status(self) -> str:
        if self.interditado:
            return self.INTERDITADO
        if self.__quartos and all(q.status != Quarto.LIVRE for q in self.__quartos):
            return self.TODO_RESERVADO
        return self.LIVRE


class Reserva:
    PENDENTE, CONFIRMADA, PAGA, CANCELADA = "pendente", "confirmada", "paga", "cancelada"
    STATUS_EDITAVEIS = (PENDENTE, CONFIRMADA, PAGA)
    MSG_INVALIDA = "Reserva inválida: o quarto está interditado. Entre em contato com o hotel para resolver."
    DIAS_UTEIS_PARA_PAGAR = 5

    def __init__(self, id, cod_cliente, cod_funcionario, quarto, entrada, saida, valor, status,
                 expira_em=None, criada_em=None):
        self.__id, self.__cod_cliente, self.__cod_funcionario = id, cod_cliente, cod_funcionario
        self.__quarto, self.__entrada, self.__saida, self.__valor = quarto, entrada, saida, valor
        self.__status, self.__expira_em, self.__criada_em = status, expira_em, criada_em

    @classmethod
    def de_linha(cls, l: dict) -> "Reserva":
        return cls(l["id"], l["cod_cliente"], l["cod_funcionario"], l["quarto"], l["entrada"], l["saida"],
                   l["valor"], l["status"], l.get("expira_em"), l.get("criada_em"))

    id = property(lambda self: self.__id)
    cod_cliente = property(lambda self: self.__cod_cliente)
    cod_funcionario = property(lambda self: self.__cod_funcionario)
    quarto = property(lambda self: self.__quarto)
    entrada = property(lambda self: self.__entrada)
    saida = property(lambda self: self.__saida)
    valor = property(lambda self: self.__valor)
    status = property(lambda self: self.__status)
    pendente = property(lambda self: self.__status == self.PENDENTE)
    ativa = property(lambda self: self.__status != self.CANCELADA)

    @staticmethod
    def validar_periodo(entrada, saida, atual: dict | None = None) -> tuple[dt.date, dt.date]:
        try:
            e, s = dt.date.fromisoformat(entrada), dt.date.fromisoformat(saida)
        except (ValueError, TypeError):
            raise ErroAPI("Informe as datas de entrada e saída.")
        if e < hoje():
            if not atual or e != dt.date.fromisoformat(atual["entrada"]):
                raise ErroAPI("A entrada não pode ser no passado.")
            if dt.date.fromisoformat(atual["saida"]) < hoje():
                raise ErroAPI("Essa estadia já terminou: não dá para alterar a saída.")
            if s < hoje():
                raise ErroAPI("A saída não pode ser no passado.")
        if s <= e:
            raise ErroAPI("A saída deve ser depois da entrada.")
        return e, s

    @staticmethod
    def subtrair_dias_uteis(data: dt.date, dias: int) -> dt.date:
        while dias > 0:
            data -= dt.timedelta(days=1)
            if data.weekday() < 5:
                dias -= 1
        return data

    @classmethod
    def expiracao(cls, status: str, entrada) -> str | None:
        if status != cls.PENDENTE:
            return None
        if isinstance(entrada, str):
            entrada = dt.date.fromisoformat(entrada)
        limite = max(cls.subtrair_dias_uteis(entrada, cls.DIAS_UTEIS_PARA_PAGAR), hoje())
        return dt.datetime.combine(limite, dt.time(23, 59, 59)).isoformat(timespec="seconds")
