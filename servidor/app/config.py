"""Configurações lidas das variáveis de ambiente."""
import logging
import os
from dataclasses import dataclass, field
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]


def inteiro(nome: str, padrao: int) -> int:
    valor = os.environ.get(nome, "").strip()
    try:
        return int(valor) if valor else padrao
    except ValueError:
        logging.getLogger("virgilio").warning("%s=%r não é um número inteiro. Usando %d.", nome, valor, padrao)
        return padrao


@dataclass
class Config:
    chave: str = ""
    ia_modelo: str = "claude-haiku-5-5"
    origens: list[str] = field(default_factory=list)
    limite_minuto: int = 15
    limite_dia: int = 500
    pasta_modelos: Path = RAIZ / "servidor" / "modelos"

    @classmethod
    def do_ambiente(cls) -> "Config":
        env = os.environ.get
        origens = env("VIRGILIO_ORIGENS", "https://lianmiguel666-stack.github.io")
        return cls(
            chave=env("ANTHROPIC_API_KEY", "").strip(),
            ia_modelo=env("VIRGILIO_IA_MODELO", "") or cls.ia_modelo,
            origens=[o.strip().rstrip("/") for o in origens.split(",") if o.strip()],
            limite_minuto=inteiro("VIRGILIO_LIMITE_MINUTO", 15),
            limite_dia=inteiro("VIRGILIO_LIMITE_DIA", 500),
        )
