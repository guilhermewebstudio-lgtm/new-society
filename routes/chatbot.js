const express = require('express');
const router = express.Router();

const PT_WORDS = ['ola','olá','preço','preco','quanto','como','site','sites','cartão','cartao','cartões','cartoes','obrigado','ajuda','quero','fazer','negócio','negocio','é','não','nao','você','voce','sim','bom','dia','tarde'];
const EN_WORDS = ['hello','hi','price','how','much','website','sites','card','cards','thanks','help','want','make','business','yes','no','good','morning','afternoon','the','is'];

function detectLang(text) {
  const t = text.toLowerCase();
  let pt = 0, en = 0;
  PT_WORDS.forEach(w => { if (t.includes(w)) pt++; });
  EN_WORDS.forEach(w => { if (t.includes(w)) en++; });
  if (/[ãõáéíóúâêô]/.test(t)) pt += 2;
  return en > pt ? 'en' : 'pt';
}

const RESPONSES = {
  pt: {
    greeting: 'Olá! Sou o assistente da New Society. Posso ajudar-te a perceber os nossos sites ou os cartões Google de avaliações. Sobre o que queres saber?',
    sites: 'Criamos sites profissionais e à medida para negócios locais — design personalizado, gestão de conteúdo, e alojamento incluído. Queres ver o portfólio na página "Sites" ou pedir um orçamento?',
    cartoes: 'Os nossos cartões Google permitem que os teus clientes deixem uma avaliação em segundos, só com um toque (NFC) ou a ler um QR code. Ótimo para subir a reputação online. Queres saber preços?',
    preco: 'Os preços variam consoante o projeto. Preenche o formulário de contacto e entramos em contacto contigo com uma proposta.',
    default: 'Boa pergunta! Podes explorar as páginas "Sites" e "Cartões Google" no menu, ou preencher o formulário de contacto para falar diretamente connosco.'
  },
  en: {
    greeting: "Hi! I'm New Society's assistant. I can help you learn about our websites or our Google review cards. What would you like to know?",
    sites: 'We build professional, custom websites for local businesses — personalized design, content management, and hosting included. Want to check the "Sites" portfolio or request a quote?',
    cartoes: 'Our Google cards let your customers leave a review in seconds, with just a tap (NFC) or a QR code scan. Great for boosting your online reputation. Want to know pricing?',
    preco: 'Pricing depends on the project. Fill in the contact form and we\'ll get back to you with a proposal.',
    default: 'Good question! You can explore the "Sites" and "Google Cards" pages in the menu, or fill in the contact form to talk to us directly.'
  }
};

router.post('/chat', (req, res) => {
  const { message } = req.body;
  if (!message || !message.trim()) {
    return res.json({ reply: RESPONSES.pt.greeting, lang: 'pt' });
  }

  const lang = detectLang(message);
  const t = message.toLowerCase();
  let key = 'default';

  if (/(ola|olá|hi|hello|bom dia|boa tarde)/.test(t) && t.length < 25) key = 'greeting';
  else if (/(cart|card|google|avalia|review)/.test(t)) key = 'cartoes';
  else if (/(site|website|web)/.test(t)) key = 'sites';
  else if (/(preç|preco|price|custa|cost|valor)/.test(t)) key = 'preco';

  res.json({ reply: RESPONSES[lang][key], lang });
});

module.exports = router;
