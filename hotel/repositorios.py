import random
import re

from .banco import Banco
from .erros import ErroAPI
from .modelos import Cliente, Funcionario, Pessoa, Reserva, agora, hoje


class Repositorio:
    TABELA: str
    CHAVE: str = "codigo"

    def __init__(self, banco: Banco):
        self.banco = banco

    def por_chave(self, valor) -> dict | None:
        return self.banco.um(f"select * from {self.TABELA} where {self.CHAVE}=?", (valor,))

    def inserir(self, dados: dict) -> int:
        cols = ",".join(dados)
        return self.banco.executar(
            f"insert into {self.TABELA}({cols}) values({','.join('?' * len(dados))})", list(dados.values()))

    def atualizar(self, chave, dados: dict) -> None:
        sets = ",".join(f"{k}=?" for k in dados)
        self.banco.executar(f"update {self.TABELA} set {sets} where {self.CHAVE}=?", list(dados.values()) + [chave])

    def apagar(self, chave) -> None:
        self.banco.executar(f"delete from {self.TABELA} where {self.CHAVE}=?", (chave,))


class PessoaRepositorio(Repositorio):
    MODELO: type[Pessoa]

    def por_cpf(self, cpf: str) -> dict | None:
        return self.banco.um(f"select * from {self.TABELA} where cpf=?", (cpf,))

    def cpf_em_uso(self, cpf: str, exceto: str | None = None) -> bool:
        return self.banco.um(f"select 1 from {self.TABELA} where cpf=? and codigo!=?", (cpf, exceto or "")) is not None

    def gerar_codigo(self) -> str:
        p, n = self.MODELO.PREFIXO, self.MODELO.DIGITOS
        while True:
            codigo = f"{p}{random.randint(0, 10 ** n - 1):0{n}d}"
            if not self.por_chave(codigo):
                return codigo

    def listar(self) -> list[dict]:
        return self.banco.consultar(f"select * from {self.TABELA} order by nome")

    def buscar(self, termo: str | None) -> list[dict]:
        termo = (termo or "").strip()
        if not termo:
            return []
        achado = self.por_chave(termo.upper())
        if achado:
            return [achado]
        return self.banco.consultar(f"select * from {self.TABELA} where nome like ? order by nome", (f"%{termo}%",))


class ClienteRepositorio(PessoaRepositorio):
    TABELA, MODELO = "clientes", Cliente

    def por_email(self, email) -> list[dict]:
        return self.banco.consultar("select * from clientes where lower(email)=lower(?) order by nome, codigo", (email,))

    def por_login(self, termo: str) -> list[dict]:
        if "@" in termo:
            return self.por_email(termo)
        achado = self.por_chave(termo.upper())
        return [achado] if achado else []

    def trocar_senha(self, codigo: str, senha_hash: str) -> None:
        self.atualizar(codigo, {"senha_hash": senha_hash})

    # ---- clientes relacionados (relação sempre de mão dupla) ----
    @staticmethod
    def codigos_relacionados(texto) -> list[str]:
        """Lê os códigos CLxxxxx de um texto (separados por vírgula, espaço ou ;), sem repetir."""
        achados = re.findall(r"CL\d{5}", str(texto or "").upper())
        return list(dict.fromkeys(achados))

    def validar_relacionados(self, texto, proprio: str | None = None) -> list[str]:
        """Confere o texto digitado: só códigos de clientes existentes e diferentes do próprio."""
        bruto = [t for t in re.split(r"[,;\s]+", str(texto or "").upper()) if t]
        codigos = list(dict.fromkeys(bruto))
        for cod in codigos:
            if not Cliente.codigo_valido(cod):
                raise ErroAPI(f"Código de cliente relacionado inválido: {cod}.")
            if cod == proprio:
                raise ErroAPI("Um cliente não pode ser relacionado a ele mesmo.")
            if not self.por_chave(cod):
                raise ErroAPI(f"Cliente relacionado não encontrado: {cod}.", 404)
        return codigos

    def _gravar_relacionados(self, codigo: str, lista: list[str]) -> None:
        self.atualizar(codigo, {"relacionados": ", ".join(sorted(lista))})

    def sincronizar_relacionados(self, codigo: str, novos: list[str]) -> None:
        """Grava a lista do cliente e espelha nos outros: quem entrou ganha o vínculo, quem saiu perde."""
        atual = self.por_chave(codigo) or {}
        antigos = set(self.codigos_relacionados(atual.get("relacionados")))
        novos_set = set(novos)
        self._gravar_relacionados(codigo, list(novos_set))
        for outro in novos_set - antigos:
            linha = self.por_chave(outro) or {}
            self._gravar_relacionados(outro, list(set(self.codigos_relacionados(linha.get("relacionados"))) | {codigo}))
        for outro in antigos - novos_set:
            linha = self.por_chave(outro)
            if linha:
                self._gravar_relacionados(outro, list(set(self.codigos_relacionados(linha.get("relacionados"))) - {codigo}))

    def remover_dos_relacionados(self, codigo: str) -> None:
        """Ao apagar um cliente, tira ele da lista de todos que eram relacionados a ele."""
        for linha in self.banco.consultar("select codigo, relacionados from clientes where relacionados like ?", (f"%{codigo}%",)):
            lista = set(self.codigos_relacionados(linha["relacionados"])) - {codigo}
            self._gravar_relacionados(linha["codigo"], list(lista))


class FuncionarioRepositorio(PessoaRepositorio):
    TABELA, MODELO = "funcionarios", Funcionario


class AndarRepositorio(Repositorio):
    TABELA, CHAVE = "andares", "letra"

    def listar(self) -> list[dict]:
        return self.banco.consultar("select * from andares order by letra")


class QuartoRepositorio(Repositorio):
    TABELA, CHAVE = "quartos", "numero"

    def do_andar(self, letra: str) -> list[dict]:
        return self.banco.consultar("select * from quartos where andar=? order by numero", (letra,))

    def buscar_descricao(self, texto: str = "", letra: str | None = None, casal: int | None = None,
                         solteiro: int | None = None, ar: bool | None = None, banheira: bool | None = None) -> list[dict]:
        """Busca por texto (descrição/número) e/ou filtros; todos os critérios informados valem juntos."""
        cond, args = [], []
        if texto:
            cond.append("(lower(descricao) like lower(?) or lower(numero) like lower(?))")
            args += [f"%{texto}%", f"%{texto}%"]
        if letra:
            cond.append("andar=?")
            args.append(letra)
        if casal is not None:
            cond.append("camas_casal=?")
            args.append(casal)
        if solteiro is not None:
            cond.append("camas_solteiro=?")
            args.append(solteiro)
        for coluna, valor in (("ar", ar), ("banheira", banheira)):
            if valor is not None:
                cond.append(f"coalesce({coluna}, 0)=?")
                args.append(1 if valor else 0)
        where = " where " + " and ".join(cond) if cond else ""
        return self.banco.consultar(f"select * from quartos{where} order by numero", args)


class ReservaRepositorio(Repositorio):
    TABELA, CHAVE = "reservas", "id"

    _INTERDICAO = """(coalesce(q.interditado, 0) or coalesce(a.interditado, 0)) as quarto_interditado"""
    _JUNTAS = """left join quartos q on q.numero=r.quarto left join andares a on a.letra=q.andar"""

    @staticmethod
    def _marcar(linha: dict | None) -> dict | None:
        """Reserva com quarto/andar interditado e estadia ainda não encerrada fica inválida."""
        if linha is None:
            return None
        interditado = bool(linha.get("quarto_interditado")) and linha["saida"] >= hoje().isoformat()
        linha["quarto_interditado"] = interditado
        linha["invalida"] = interditado and linha["status"] != Reserva.CANCELADA
        return linha

    def _marcar_lista(self, linhas: list[dict]) -> list[dict]:
        return [self._marcar(l) for l in linhas]

    def expirar_pendentes(self) -> None:
        self.banco.executar("update reservas set status='cancelada' where status='pendente' and expira_em<?", (agora(),))

    def periodo_ocupado(self, quarto: str, entrada: str, saida: str, ignorar: int = 0) -> bool:
        self.expirar_pendentes()
        return self.banco.um(
            "select id from reservas where quarto=? and status!='cancelada' and entrada<? and saida>? and id!=?",
            (quarto, saida, entrada, ignorar)) is not None

    def reservado_no_dia(self, quarto: str, dia: str) -> bool:
        self.expirar_pendentes()
        return self.banco.um(
            "select 1 from reservas where quarto=? and status!='cancelada' and entrada<=? and saida>?",
            (quarto, dia, dia)) is not None

    def criar(self, cod_cliente, cod_func, quarto, entrada, saida, valor, status) -> dict:
        rid = self.inserir(dict(
            cod_cliente=cod_cliente, cod_funcionario=cod_func, quarto=quarto, entrada=entrada, saida=saida,
            valor=valor, status=status, expira_em=Reserva.expiracao(status, entrada), criada_em=agora()))
        return self.por_chave(rid)

    def do_cliente(self, cod_cliente: str) -> list[dict]:
        self.expirar_pendentes()
        return self._marcar_lista(self.banco.consultar(
            f"select r.*, {self._INTERDICAO} from reservas r {self._JUNTAS} "
            "where r.cod_cliente=? and r.status!='cancelada' order by r.entrada", (cod_cliente,)))

    def listar(self) -> list[dict]:
        self.expirar_pendentes()
        return self._marcar_lista(self.banco.consultar(
            f"""select r.*, c.nome as nome_cliente, {self._INTERDICAO} from reservas r
               left join clientes c on c.codigo=r.cod_cliente {self._JUNTAS}
               where r.status!='cancelada' order by r.entrada, r.id"""))

    def visualizar(self, rid: int) -> dict | None:
        self.expirar_pendentes()
        return self._marcar(self.banco.um(
            f"""select r.*, c.nome as nome_cliente, {self._INTERDICAO} from reservas r
               left join clientes c on c.codigo=r.cod_cliente {self._JUNTAS}
               where r.id=? and r.status!='cancelada'""", (rid,)))

    def futuras_do_quarto(self, quarto: str, dia: str) -> list[dict]:
        self.expirar_pendentes()
        return self.banco.consultar(
            "select * from reservas where quarto=? and status!='cancelada' and saida>?", (quarto, dia))

    def do_cliente_por_id(self, rid: int, cod_cliente: str) -> dict | None:
        return self._marcar(self.banco.um(
            f"select r.*, {self._INTERDICAO} from reservas r {self._JUNTAS} where r.id=? and r.cod_cliente=?",
            (rid, cod_cliente)))

    def ativa(self, rid: int) -> dict | None:
        return self.banco.um("select * from reservas where id=? and status!='cancelada'", (rid,))

    def do_quarto_a_partir_de(self, quarto: str, dia: str) -> list[dict]:
        return self._marcar_lista(self.banco.consultar(
            f"""select r.*, c.nome as nome_cliente, {self._INTERDICAO} from reservas r
               left join clientes c on c.codigo=r.cod_cliente {self._JUNTAS}
               where r.quarto=? and r.status!='cancelada' and r.saida>? order by r.entrada""", (quarto, dia)))

    def cancelar(self, rid: int) -> None:
        self.atualizar(rid, {"status": Reserva.CANCELADA})

    def cancelar_do_cliente(self, cod_cliente: str) -> None:
        self.banco.executar("update reservas set status='cancelada' where cod_cliente=?", (cod_cliente,))

    def pagar(self, rid: int) -> None:
        self.atualizar(rid, {"status": Reserva.PAGA, "expira_em": None})


class LogRepositorio(Repositorio):
    TABELA = "logs"

    def registrar(self, acao: str, detalhe: str, cod_funcionario: str | None = None) -> None:
        self.inserir(dict(quando=agora(), cod_funcionario=cod_funcionario, acao=acao, detalhe=detalhe))

    def recentes(self, limite: int = 100) -> list[dict]:
        return self.banco.consultar("select * from logs order by id desc limit ?", (limite,))
