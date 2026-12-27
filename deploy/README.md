# Deploy do Virgílio

Testa, empacota com Docker e coloca no ar o Virgílio.

```
testes → imagem Docker → GitHub Packages → servidor (Caddy com HTTPS → Virgílio)
                                              ↘ não ficou saudável: volta para a versão anterior
```

| Arquivo | O que faz |
| --- | --- |
| `.github/workflows/deploy.yml` | testa, publica a imagem e coloca no ar |
| `deploy/servidor/compose.yml` | Virgílio e Caddy no servidor |
| `deploy/servidor/deploy.sh` | sobe uma versão e desfaz se ela falhar |
| `deploy/testes/testar_deploy.sh` | testa o `deploy.sh`, inclusive a volta |

## Preparar o servidor (uma vez)

1. Use um Linux com Docker e aponte o domínio para ele. Libere as portas 80 e 443.
2. Crie a pasta `~/virgilio` com dois arquivos:
   - `.env` com a linha `VIRGILIO_DOMINIO=seu-dominio.com.br`
   - `virgilio.env`, copiado de `deploy/servidor/virgilio.env.exemplo`, com a chave da IA (opcional)
3. A imagem nasce privada. No servidor, rode `docker login ghcr.io` com um token que só tenha `read:packages`, ou deixe o pacote público no GitHub.
4. No GitHub, em **Settings → Environments → producao**, crie os segredos:

| Segredo | Valor |
| --- | --- |
| `SERVIDOR_ENDERECO` | IP ou domínio do servidor |
| `SERVIDOR_USUARIO` | usuário que roda o Docker |
| `SERVIDOR_CHAVE_SSH` | chave privada feita só para o deploy |
| `SERVIDOR_KNOWN_HOSTS` | saída de `ssh-keyscan` do servidor, conferida por você |

## Colocar no ar

Em **Actions → Deploy → Run workflow**, escolha a branch e marque **Colocar no servidor**. Sem marcar, ele só publica a imagem.

Para voltar a uma versão antiga, rode no servidor `~/virgilio/deploy.sh COMMIT`.

## Decisões

- **Nada vai ao ar sozinho.** O deploy só roda pelo botão.
- **Versão exata.** Cada imagem leva o commit do código, nunca `latest`.
- **Segredos fora do código.** A chave da IA fica só no servidor.
- **Menos permissões.** O Virgílio roda sem root e sem poder gravar no disco do contêiner.
