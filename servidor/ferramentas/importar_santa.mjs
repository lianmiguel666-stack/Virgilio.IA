// Transforma o catálogo do site da Santa & Co em um modelo do Virgílio.
// Uso: node servidor/ferramentas/importar_santa.mjs ../Santa-e-co-
// Rode de novo sempre que preço ou estoque mudar no site.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const site = process.argv[2];
if (!site) { console.error('Diga onde está a pasta do site.'); process.exit(1); }
const caixa = { window: {} };
vm.runInNewContext(readFileSync(join(site, 'catalogo.js'), 'utf8'), caixa);
const c = caixa.window.CATALOGO;
const real = (n) => 'R$ ' + n.toFixed(2).replace('.', ',');
const zap = c.contato.telefone;

const s = [];
const add = (titulo, texto) => s.push(`## ${titulo}\n${texto}`);
add('Contato e pedidos', `Pedidos e horários são confirmados pelo WhatsApp ${zap}. E-mail: santainbox@outlook.com. A Santa & Co fica em Curitiba.`);
add('Agendamento de tattoo e piercing', `O agendamento de tatuagem e de piercing é combinado pelo WhatsApp ${zap}. O assistente não confirma horário nem passa orçamento.`);
if (c.promo?.ativa) add('Promoção', c.promo.texto + '.');
const linha = (p) => `- ${p.nome}: ${real(p.preco)}${p.de ? ` (antes ${real(p.de)})` : ''}, ${p.estoque > 0 ? `${p.estoque} em estoque` : 'esgotada'}`;
add('Lista de joias e preços', c.produtos.map(linha).join('\n'));
for (const p of c.produtos) {
  const col = c.colecoes.find((x) => x.id === p.colecao);
  add(`Joia ${p.nome}`, [
    `Preço: ${real(p.preco)}. ${p.estoque > 0 ? `Em estoque: ${p.estoque}.` : 'Esgotada no momento.'}`,
    col && `Coleção ${col.nome}: ${col.texto}`,
    p.pedra && `Pedra: ${p.pedra}.`, p.material && `Material: ${p.material}.`,
    p.tamanhos && `Tamanhos: ${p.tamanhos.join(', ')}.`
  ].filter(Boolean).join('\n'));
}
const gente = c.equipe.filter((e) => e.papel).map((e) => `- ${e.nome}, ${e.papel.toLowerCase()}. ${e.texto}${e.insta ? ` Instagram: @${e.insta}` : ''}`);
add('Equipe', gente.join('\n'));
// Resumo da política de troca publicada em legal.js. Confira se ela mudar.
add('Troca', 'Troca por gosto, tamanho ou cor em até 30 dias corridos após receber, conforme o estoque. O produto precisa estar sem uso, na embalagem original, com etiquetas, lacres, acessórios e nota fiscal ou declaração de conteúdo. Na primeira troca a loja paga o envio de volta até ela; o frete do novo produto é informado no atendimento.');
add('Devolução e arrependimento', 'Compra pela internet pode ser devolvida em até 7 dias corridos após o recebimento, com reembolso total, incluindo o frete. O frete da devolução é por conta da loja. O produto precisa cumprir as mesmas condições da troca: sem uso, embalagem original, etiquetas, acessórios e nota fiscal ou declaração de conteúdo.');
add('Defeito de fabricação', `Avise em até 30 dias (produto não durável) ou 90 dias (durável), pelo WhatsApp ${zap}, com fotos ou vídeos, a descrição do defeito e o número do pedido. Os fretes são por conta da loja. Mau uso e queda não são cobertos.`);

writeFileSync(new URL('../modelos/santa-co.md', import.meta.url), `---
nome: Santa & Co
saudacao: Oi! Sou o Virgílio, assistente virtual da Santa & Co. Quer saber de joias, tattoo ou trocas?
tom: acolhedor, elegante e direto
whatsapp: ${c.contato.whatsapp}
---

${s.join('\n\n')}
`);
console.log(`santa-co.md pronto: ${c.produtos.length} joias.`);
