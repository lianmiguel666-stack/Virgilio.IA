"""Modelos de negócio: arquivos .md com um cabeçalho e seções "##".

Cada seção vira um trecho que o Virgílio pode consultar.
"""
import logging
import math
import re
import unicodedata
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

log = logging.getLogger("virgilio")

PARADAS = set(
    "a o as os um uma uns umas de do da dos das em no na nos nas por para pra pro com sem que e ou se "
    "eu tu ele ela voce voces me meu minha seu sua isso isto esse essa este esta qual quais quanto quanta quantos "
    "quantas como onde quando tem ter ha e sao foi ser estar esta estou posso pode quero queria gostaria "
    "saber fazer faz oi ola bom boa dia tarde noite ai la aqui mais muito nao estao vcs vc pelo pela pelos pelas meus "
    "minhas seus suas algum alguma tenho tenha comprar ver hoje agora ainda ja so funciona funcionando dele dela".split()
)
# Palavras diferentes que o cliente usa para a mesma coisa
SINONIMOS = {
    "valor": "preco", "custa": "preco", "custo": "preco", "devolver": "devolucao", "reembolso": "devolucao",
    "trocar": "troca", "agendar": "agendamento", "marcar": "agendamento", "hora": "horario", "aberto": "horario",
    "abre": "horario", "fecha": "horario", "zap": "whatsapp", "telefone": "whatsapp", "contato": "whatsapp",
    "tatuagem": "tattoo", "tatuar": "tattoo", "endereco": "local", "fica": "local", "localizacao": "local",
    "desconto": "promocao", "tatuador": "equipe",
    "quebrada": "defeito", "quebrado": "defeito", "quebrou": "defeito", "estragou": "defeito", "dinheiro": "devolucao",
    "cuidar": "cuidado", "inflamada": "cuidado", "inflamou": "cuidado", "abrem": "horario", "aberta": "horario",
    "fecham": "horario", "sabado": "horario", "domingo": "horario", "feriado": "horario", "remarcar": "remarcacao",
    "entregam": "entrega", "envio": "entrega", "enviam": "entrega", "dono": "proprietario", "dona": "proprietario",
    "credito": "cartao", "debito": "cartao", "pagar": "pagamento", "barata": "preco", "barato": "preco", "cara": "preco",
    "catalogo": "lista", "wifi": "wi",
}


def sem_acento(texto: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", texto.lower()) if unicodedata.category(c) != "Mn")


def palavras(texto: str) -> list[str]:
    saida = []
    for p in re.findall(r"[a-z0-9]+", sem_acento(texto)):
        if p in PARADAS:
            continue
        # plural simples: joias -> joia, tatuadores -> tatuador
        if len(p) > 5 and p.endswith("res"):
            p = p[:-2]
        elif len(p) > 4 and p.endswith("s"):
            p = p[:-1]
        saida.append(SINONIMOS.get(p, p))
    return saida


@dataclass
class Trecho:
    titulo: str
    texto: str
    contagem: Counter = field(default_factory=Counter)

    def __post_init__(self):
        # o título pesa mais que o corpo
        self.contagem = Counter(palavras(self.titulo) * 3 + palavras(self.texto))


@dataclass
class Modelo:
    id: str
    nome: str
    saudacao: str
    tom: str
    whatsapp: str
    exemplo: bool
    trechos: list[Trecho]

    def __post_init__(self):
        self._media = sum(sum(t.contagem.values()) for t in self.trechos) / max(1, len(self.trechos))
        self._docs = Counter(p for t in self.trechos for p in t.contagem)

    @property
    def tamanho(self) -> int:
        return sum(len(t.titulo) + len(t.texto) for t in self.trechos)

    def buscar(self, pergunta: str, limite: int = 6) -> list[Trecho]:
        """Busca BM25: mais relevante primeiro; lista vazia se nada combina."""
        termos = set(palavras(pergunta))
        # só palavras que aparecem em quase tudo ("joia", "preço")
        geral = all(self._docs[p] > len(self.trechos) / 2 for p in termos & self._docs.keys())
        notas = []
        for i, t in enumerate(self.trechos):
            total = sum(t.contagem.values())
            nota = 0.0
            for p in termos & t.contagem.keys():
                n = self._docs[p]
                idf = math.log(1 + (len(self.trechos) - n + 0.5) / (n + 0.5))
                f = t.contagem[p]
                nota += idf * f * 2.5 / (f + 1.5 * (0.25 + 0.75 * total / self._media))
            # pergunta geral ("quais joias vocês têm?"): a lista responde melhor que um item solto
            if geral and nota > 0 and t.titulo.lower().startswith("lista"):
                nota += 10
            if nota > 0:
                notas.append((-nota, i))
        return [self.trechos[i] for _, i in sorted(notas)[:limite]]

    def publico(self) -> dict:
        return {"id": self.id, "nome": self.nome, "saudacao": self.saudacao,
                "whatsapp": self.whatsapp, "exemplo": self.exemplo}


def ler_modelo(arquivo: Path) -> Modelo:
    bruto = arquivo.read_text(encoding="utf-8-sig").replace("\r\n", "\n").lstrip()
    m = re.match(r"---[ \t]*\n(.*?)\n---[ \t]*\n(.*)", bruto, re.S)
    if not m:
        raise ValueError(f"{arquivo.name}: falta o cabeçalho entre ---")
    topo = {}
    for linha in m[1].splitlines():
        if ":" in linha:
            k, v = linha.split(":", 1)
            topo[k.strip()] = v.strip()
    if not topo.get("nome"):
        raise ValueError(f"{arquivo.name}: falta o nome no cabeçalho")
    trechos = []
    for parte in re.split(r"^##(?!#)[ \t]*", m[2], flags=re.M)[1:]:
        titulo, _, texto = parte.partition("\n")
        if texto.strip():
            trechos.append(Trecho(titulo.strip(), texto.strip()))
    if not trechos:
        raise ValueError(f"{arquivo.name}: nenhuma seção com título ##")
    return Modelo(
        id=arquivo.stem, nome=topo["nome"],
        saudacao=topo.get("saudacao") or f"Oi! Sou o Virgílio, da {topo['nome']}. Como posso ajudar?",
        tom=topo.get("tom", "simpático e direto"),
        whatsapp=re.sub(r"\D", "", topo.get("whatsapp", "")),
        exemplo=topo.get("exemplo", "").lower() == "sim", trechos=trechos,
    )


def carregar(pasta: Path) -> dict[str, Modelo]:
    modelos = {}
    for arquivo in sorted(pasta.glob("*.md")):
        try:
            modelos[arquivo.stem] = ler_modelo(arquivo)
        except (ValueError, OSError) as erro:  # um arquivo com erro não derruba os outros
            log.error("Modelo ignorado, %s: %s", arquivo.name, erro)
    return modelos
