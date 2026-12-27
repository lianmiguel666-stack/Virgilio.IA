"""Servidor do Virgílio.

    uvicorn servidor.app.main:app --env-file servidor/.env
"""
import time
from collections import defaultdict, deque
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .config import RAIZ, Config
from .ia import responder
from .modelos import carregar


class Mensagem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class Pedido(BaseModel):
    modelo: str = Field(default="", max_length=60)
    mensagens: list[Mensagem] = Field(min_length=1, max_length=20)


class Limite:
    """Contagem em memória: vale para um processo só."""

    def __init__(self, por_minuto: int, por_dia: int):
        self.por_minuto, self.por_dia = por_minuto, por_dia
        self.visitas: dict[str, deque] = defaultdict(deque)
        self.dia, self.total = "", 0

    def checar(self, quem: str) -> None:
        agora = time.monotonic()
        if len(self.visitas) > 5000:
            self.visitas = defaultdict(deque, {k: v for k, v in self.visitas.items() if v and agora - v[-1] < 60})
        fila = self.visitas[quem]
        while fila and agora - fila[0] > 60:
            fila.popleft()
        if len(fila) >= self.por_minuto:
            raise HTTPException(429, "Muitas mensagens seguidas. Espere um minuto.")
        fila.append(agora)

    def tem_ia_hoje(self) -> bool:
        """O limite do dia protege o gasto com a IA; os documentos continuam respondendo."""
        hoje = time.strftime("%Y-%m-%d")
        if hoje != self.dia:
            self.dia, self.total = hoje, 0
        if self.total >= self.por_dia:
            return False
        self.total += 1
        return True


def preparar(mensagens: list[Mensagem]) -> list[dict]:
    """A conversa enviada à IA começa e termina com a pessoa."""
    conversa = [m.model_dump() for m in mensagens[:-1] if m.content.strip()] + [mensagens[-1].model_dump()]
    while conversa and conversa[0]["role"] != "user":
        conversa.pop(0)
    if not conversa or conversa[-1]["role"] != "user" or not conversa[-1]["content"].strip():
        raise HTTPException(422, "A última mensagem precisa ser da pessoa.")
    return conversa


def criar_app(config: Config | None = None, cliente=None) -> FastAPI:
    config = config or Config.do_ambiente()
    if cliente is None and config.chave:
        from anthropic import AsyncAnthropic
        cliente = AsyncAnthropic(api_key=config.chave, timeout=40, max_retries=1)
    modelos = carregar(config.pasta_modelos)
    limite = Limite(config.limite_minuto, config.limite_dia)

    app = FastAPI(title="Virgílio", version="6.1")
    app.add_middleware(CORSMiddleware, allow_origins=config.origens,
                       allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

    @app.exception_handler(RequestValidationError)
    async def pedido_invalido(_: Request, __: RequestValidationError):
        # não devolve o texto recebido: um emoji cortado ao meio derrubava a resposta
        return JSONResponse({"detail": "Mensagem inválida ou longa demais."}, 422)

    @app.get("/api/saude")
    def saude():
        return {"app": "virgilio", "ia": cliente is not None, "modelos": len(modelos)}

    @app.get("/api/modelos")
    def listar():
        return [m.publico() for m in modelos.values()]

    @app.post("/api/conversa")
    async def conversa(pedido: Pedido, request: Request):
        modelo = None
        if pedido.modelo:
            modelo = modelos.get(pedido.modelo)
            if modelo is None:
                raise HTTPException(404, "Esse modelo não existe.")
        historico = preparar(pedido.mensagens)
        limite.checar(request.client.host if request.client else "?")
        com_ia = cliente is not None and limite.tem_ia_hoje()
        if cliente is not None and not com_ia and modelo is None:
            raise HTTPException(429, "O limite de mensagens de hoje acabou.")
        r = await responder(cliente if com_ia else None, config.ia_modelo, modelo, historico)
        r["whatsapp"] = modelo.whatsapp if modelo else ""
        return r

    # Só estas pastas do site ficam públicas. O .env nunca é servido.
    for pasta in ("js", "css", "assets", "widget"):
        app.mount(f"/{pasta}", StaticFiles(directory=RAIZ / pasta, html=True), name=pasta)

    @app.get("/", include_in_schema=False)
    def inicio():
        return FileResponse(RAIZ / "index.html")

    return app


app = criar_app()
