// Netlify сам запускает эту функцию после каждой принятой заявки и передаёт её сюда.
// Токен и ID чата хранятся в Netlify (Environment variables), в коде их нет.
export function format(d) {
  const row = (k, v) => v && String(v).trim() ? `${k}: ${String(v).trim()}` : '';
  return ['Новая заявка с сайта Armstrong.by', '',
    row('Имя', d.name), row('Телефон', d.phone), row('Как связаться', d.contact), row('Комментарий', d.message),
    d.calc && String(d.calc).trim() ? '\n' + String(d.calc).trim() : ''].filter((s, i) => s || i === 1).join('\n').slice(0, 4000);
}

export default async req => {
  const { payload } = await req.json();
  if (payload?.form_name && payload.form_name !== 'zayavka') return;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chats = (process.env.TELEGRAM_CHAT_ID || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!token || !chats.length) { console.error('Telegram не настроен: нужны TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID'); return; }
  const text = format(payload?.data || {});
  await Promise.all(chats.map(async chat_id => {
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id, text }) });
      if (!r.ok) console.error('Telegram не принял сообщение', chat_id, r.status, (await r.json().catch(() => ({}))).description || '');
    } catch { console.error('Нет связи с Telegram', chat_id); }
  }));
};
