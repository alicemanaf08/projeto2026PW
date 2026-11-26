import hashlib
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
FONTES = ("src", "public", "index.html", "package.json", "package-lock.json", "vite.config.js")


def _arquivos(front: Path):
    for nome in FONTES:
        alvo = front / nome
        if alvo.is_file():
            yield alvo
        elif alvo.is_dir():
            for f in sorted(alvo.rglob("*")):
                if f.is_file() and ".test." not in f.name:
                    yield f


def hash_de(front: Path, nomes: tuple[str, ...] | None = None) -> str:
    h = hashlib.sha256()
    for f in _arquivos(front) if nomes is None else (front / n for n in nomes if (front / n).is_file()):
        h.update(f.relative_to(front).as_posix().encode())
        h.update(f.read_bytes())
    return h.hexdigest()


def precisa_instalar(front: Path) -> bool:
    selo = front / "node_modules" / ".shiva_lock"
    return not selo.is_file() or selo.read_text().strip() != hash_de(front, ("package.json", "package-lock.json"))


def precisa_build(front: Path) -> bool:
    selo = front / "dist" / ".fonte"
    return not (front / "dist" / "index.html").is_file() or not selo.is_file() or selo.read_text().strip() != hash_de(front)


def _rodar(comando: list[str], pasta: Path) -> None:
    subprocess.run(comando, cwd=pasta, check=True)


def preparar(front: Path = RAIZ / "frontend", rodar=_rodar, npm=None) -> int:
    if not precisa_build(front):
        print("Front-end já está atualizado.")
        return 0
    npm = npm or shutil.which("npm")
    if not npm:
        if (front / "dist" / "index.html").is_file():
            print("AVISO: Node.js não encontrado; usando a versão do site já compilada (pode estar desatualizada).")
            return 0
        print("Node.js não foi encontrado. Instale em https://nodejs.org (versão LTS) e rode de novo.")
        return 1
    try:
        if precisa_instalar(front):
            print("Instalando dependências do site (só na primeira vez, pode demorar)...")
            rodar([npm, "install", "--no-audit", "--no-fund"], front)
            (front / "node_modules" / ".shiva_lock").write_text(hash_de(front, ("package.json", "package-lock.json")))
        print("Compilando o site...")
        rodar([npm, "run", "build"], front)
        (front / "dist" / ".fonte").write_text(hash_de(front))
    except (subprocess.CalledProcessError, OSError) as e:
        print(f"Não foi possível compilar o site: {e}")
        return 1
    print("Site compilado.")
    return 0


if __name__ == "__main__":
    sys.exit(preparar())
