const express = require('express');
const router = express.Router();
const { pool } = require('../db');

const PT_WORDS = ['ola','olá','preço','preco','quanto','como','site','sites','cartão','cartao','cartões','cartoes','obrigado','ajuda','quero','fazer','negócio','negocio','é','não','nao','você','voce','sim','bom','dia','tarde','horário','horario','marcar','reunião','reuniao','pagamento','instagram'];
const EN_WORDS = ['hello','hi','price','how','much','website','sites','card','cards','thanks','help','want','make','business','yes','no','good','morning','afternoon','the','is','hours','book','meeting','payment'];

function detectLang(text) {
  const t = text.toLowerCase();
  let pt = 0, en = 0;
  PT_WORDS.forEach(w => { if (t.includes(w)) pt++; });
  EN_WORDS.forEach(w => { if (t.includes(w)) en++; });
  if (/[ãõáéíóúâêô]/.test(t)) pt += 2;
  return en > pt ? 'en' : 'pt';
}

const STATIC = {
  pt: {
    greeting: 'Olá! Sou o assistente da New Society. Posso falar-te sobre os nossos sites, cartões Google, preços, horários ou ajudar-te a marcar uma reunião. O que precisas?',
    sites: 'Criamos sites profissionais e à medida para negócios locais — design personalizado, gestão de conteúdo, e alojamento incluído. Vê o portfólio em "Trabalhos" ou os preços em "Preços".',
    cartoes: 'Os nossos cartões Google permitem que os teus clientes deixem uma avaliação em segundos, só com um toque (NFC) ou a ler um QR code. Ótimo para subir a reputação online.',
    horario: null, // filled dynamically
    contacto: 'Podes falar connosco por email em suporte.newsociety@gmail.com, pelo formulário de contacto no site, ou marcar uma reunião na página "Marcar reunião".',
    localizacao: 'Estamos sedeados em Lisboa e trabalhamos com negócios em todo o país — o trabalho é feito remotamente, sem precisares de te deslocares.',
    pagamento: 'Aceitamos Visa, Mastercard, Amex, Multibanco e MB WAY. Neste momento os pagamentos são combinados diretamente connosco após o pedido (ainda não temos checkout automático no site).',
    marcacao: 'Podes marcar uma reunião connosco na página "Marcar reunião" — escolhes o dia e a hora que preferires e confirmamos contigo.',
    portfolio: 'Tens alguns dos nossos trabalhos na página "Trabalhos" — sites e cartões que já entregámos a negócios locais.',
    instagram: 'Sim! Segue-nos em instagram.com/newsociety.pt para veres os nossos projetos.',
    obrigado: 'De nada! Se precisares de mais alguma coisa é só perguntar. 🙂',
    default: 'Não tenho a certeza sobre isso — o melhor é falares diretamente connosco em suporte.newsociety@gmail.com ou preencheres o formulário de contacto, que te respondemos rapidamente.'
  },
  en: {
    greeting: "Hi! I'm New Society's assistant. I can tell you about our websites, Google cards, prices, hours, or help you book a meeting. What do you need?",
    sites: 'We build professional, custom websites for local businesses — personalized design, content management, and hosting included. Check the "Our work" page or "Pricing" for costs.',
    cartoes: 'Our Google cards let your customers leave a review in seconds, with just a tap (NFC) or a QR code scan. Great for boosting your online reputation.',
    horario: null,
    contacto: 'You can reach us by email at suporte.newsociety@gmail.com, through the contact form on the site, or by booking a meeting on the "Book a meeting" page.',
    localizacao: "We're based in Lisbon and work with businesses across the country — everything is done remotely, no need to visit us.",
    pagamento: 'We accept Visa, Mastercard, Amex, Multibanco and MB WAY. Right now payment is arranged directly with us after your request (no automatic checkout on the site yet).',
    marcacao: 'You can book a meeting with us on the "Book a meeting" page — pick the day and time that suits you and we\'ll confirm.',
    portfolio: 'Check out some of our work on the "Our work" page — websites and cards we\'ve already delivered to local businesses.',
    instagram: 'Yes! Follow us at instagram.com/newsociety.pt to see our projects.',
    obrigado: "You're welcome! Let me know if you need anything else. 🙂",
    default: "I'm not sure about that one — the best way is to reach us directly at suporte.newsociety@gmail.com or fill in the contact form, and we'll get back to you quickly."
  }
};

async function buildPriceReply(lang) {
  try {
    const result = await pool.query('SELECT * FROM prices ORDER BY service, sort_order');
    if (!result.rows.length) {
      return lang === 'en'
        ? 'Check our "Pricing" page for current prices.'
        : 'Consulta a página "Preços" para veres os valores atuais.';
    }
    const sites = result.rows.filter(p => p.service === 'sites');
    const cartoes = result.rows.filter(p => p.service === 'cartoes');
    const fmt = list => list.map(p => `${p.name}: ${p.price}`).join(' · ');
    if (lang === 'en') {
      return `Websites — ${fmt(sites)}. Google cards — ${fmt(cartoes)}. Full details on the "Pricing" page.`;
    }
    return `Sites — ${fmt(sites)}. Cartões Google — ${fmt(cartoes)}. Vê todos os detalhes na página "Preços".`;
  } catch (err) {
    console.error(err);
    return STATIC[lang].default;
  }
}

async function buildHoursReply(lang) {
  try {
    const result = await pool.query('SELECT * FROM hours ORDER BY sort_order');
    if (!result.rows.length) {
      return lang === 'en' ? 'Check our "Pricing" page for our hours.' : 'Consulta a página "Preços" para veres o nosso horário.';
    }
    const parts = result.rows.map(h => h.closed
      ? `${h.day_label}: ${lang === 'en' ? 'closed' : 'fechado'}`
      : `${h.day_label}: ${h.open_time}–${h.close_time}`
    );
    return (lang === 'en' ? 'Our hours — ' : 'O nosso horário — ') + parts.join(' · ') + '.';
  } catch (err) {
    console.error(err);
    return STATIC[lang].default;
  }
}

router.post('/chat', async (req, res) => {
  const { message } = req.body;
  if (!message || !message.trim()) {
    return res.json({ reply: STATIC.pt.greeting, lang: 'pt' });
  }

  const lang = detectLang(message);
  const t = message.toLowerCase();

  let reply;

  if (/(ola|olá|hi|hello|bom dia|boa tarde|hey)/.test(t) && t.length < 25) {
    reply = STATIC[lang].greeting;
  } else if (/(obrigad|thank)/.test(t)) {
    reply = STATIC[lang].obrigado;
  } else if (/(preç|preco|price|custa|cost|valor|quanto)/.test(t)) {
    reply = await buildPriceReply(lang);
  } else if (/(horári|horario|hour|aberto|abrem|fecham|open|close)/.test(t)) {
    reply = await buildHoursReply(lang);
  } else if (/(marcar|marcaç|reuni|meeting|book|agendar|schedule)/.test(t)) {
    reply = STATIC[lang].marcacao;
  } else if (/(pagamento|pagar|payment|pay|visa|mastercard|mb way|multibanco)/.test(t)) {
    reply = STATIC[lang].pagamento;
  } else if (/(instagram|insta|redes sociais|social media)/.test(t)) {
    reply = STATIC[lang].instagram;
  } else if (/(trabalho|portfoli|projeto|exemplo|work|portfolio|project|example)/.test(t)) {
    reply = STATIC[lang].portfolio;
  } else if (/(onde|localiza|morada|address|location|lisboa|lisbon)/.test(t)) {
    reply = STATIC[lang].localizacao;
  } else if (/(contact|email|telefone|falar|phone)/.test(t)) {
    reply = STATIC[lang].contacto;
  } else if (/(cart|card|google|avalia|review)/.test(t)) {
    reply = STATIC[lang].cartoes;
  } else if (/(site|website|web)/.test(t)) {
    reply = STATIC[lang].sites;
  } else {
    reply = STATIC[lang].default;
  }

  res.json({ reply, lang });
});

module.exports = router;
