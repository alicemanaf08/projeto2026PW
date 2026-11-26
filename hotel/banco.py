import random
import re
import sqlite3
from contextlib import contextmanager
from pathlib import Path


class Banco:

    def __init__(self, caminho: Path, schema: Path):
        self.caminho, self.schema = caminho, schema

    @contextmanager
    def _conexao(self):
        con = sqlite3.connect(self.caminho)
        con.row_factory = sqlite3.Row
        try:
            yield con
            con.commit()
        finally:
            con.close()

    def consultar(self, sql: str, args=()) -> list[dict]:
        with self._conexao() as con:
            return [dict(r) for r in con.execute(sql, args).fetchall()]

    def um(self, sql: str, args=()) -> dict | None:
        with self._conexao() as con:
            r = con.execute(sql, args).fetchone()
            return dict(r) if r else None

    def executar(self, sql: str, args=()) -> int:
        with self._conexao() as con:
            return con.execute(sql, args).lastrowid

    @staticmethod
    def _migrar_codigos_funcionarios(con) -> None:
        linhas = [(r[0], r[1]) for r in con.execute("select codigo, nivel from funcionarios")]
        usados = {r[0] for r in linhas}
        for antigo, nivel in sorted(linhas):
            prefixo = "GR" if nivel == "gerente" else "FN"
            if re.fullmatch(prefixo + r"\d{5}", antigo):
                continue
            digitos = re.sub(r"\D", "", antigo)
            novo = f"{prefixo}{digitos.zfill(5)[-5:]}" if digitos else None
            while not novo or novo in usados:
                novo = f"{prefixo}{random.randint(0, 99999):05d}"
            usados.add(novo)
            con.execute("update funcionarios set codigo=? where codigo=?", (novo, antigo))
            con.execute("update logs set cod_funcionario=? where cod_funcionario=?", (novo, antigo))
            con.execute("update reservas set cod_funcionario=? where cod_funcionario=?", (novo, antigo))

    def inicializar(self) -> None:
        with self._conexao() as con:
            con.executescript(self.schema.read_text(encoding="utf-8"))
            self._migrar_codigos_funcionarios(con)
            if con.execute("select 1 from andares").fetchone():
                return
            desc = ["Vista para a rua", "Vista para o jardim", "Varanda e cômoda de 3 gavetas", "Suíte ampla"]
            camas = [(1, 0), (0, 2), (1, 1), (1, 0)]
            for i, letra in enumerate("ABC"):
                con.execute("insert into andares(letra) values(?)", (letra,))
                for n in range(1, 5):
                    casal, solteiro = camas[n - 1]
                    con.execute(
                        "insert into quartos values(?,?,?,?,?,?,?,?,0)",
                        (f"{letra}{n}", letra, desc[n - 1], casal, solteiro,
                         1 if n != 2 else 0, 1 if n == 4 else 0, 180 + 60 * i + 25 * n),
                    )

            con.execute(
                "insert into funcionarios values('GR00001','Gerente','00000000000','1980-01-01',"
                "'-','-','0','-','-','Gerente','00000000000','gerente')"
            )
