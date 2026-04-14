const project = process.argv[2] || process.env.PROJECT;
const reportUrl = process.argv[3];
const webhook = process.env.SLACK_HOOK;
const channel = '#page-speed-report';

if (!webhook) {
  throw new Error('SLACK_HOOK is not set');
}

const text = `Проверка ${project} выполнена. Ссылка на скачивание отчета: ${reportUrl}`;

const payload = {
  channel,
  text
};

const response = await fetch(webhook, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(payload)
});

if (!response.ok) {
  const body = await response.text();
  throw new Error(`Slack webhook error: ${response.status} ${body}`);
}

console.log(`Slack message sent to ${channel}: ${text}`);