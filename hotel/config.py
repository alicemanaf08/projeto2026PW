import os
from pathlib import Path
from dotenv import load_dotenv

BASE = Path(__file__).resolve().parent.parent
load_dotenv(BASE / ".env")


class Config:
    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    HOST: str = os.getenv("HOST", "127.0.0.1")
    PORT: int = int(os.getenv("PORT", "5000"))
    DATABASE: Path = BASE / os.getenv("DATABASE", "hotel.db")
    SCHEMA: Path = BASE / "schema.sql"
    FRONT: Path = BASE / os.getenv("FRONT_DIST", "frontend/dist")

    @classmethod
    def validar(cls) -> None:
        if not cls.SECRET_KEY:
            raise RuntimeError(
                "SECRET_KEY não definida. Copie .env.example para .env e preencha, "
                "ou rode iniciar.bat (ele cria o .env sozinho)."
            )


class DadosHotel:
    INFO = {
        "nome": "Hotel Shiva",
        "endereco": "Rua das Palmeiras, 1200, Centro, São Paulo - SP",
        "telefone": "(11) 4000-1234",
        "telefone_financeiro": "(11) 98765-4321",
        "email": "contato@hotelshiva.example.com",
    }
