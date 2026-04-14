const project = process.argv[2] || process.env.PROJECT;
const reportUrl = process.argv[3];
const webhook = process.env.SLACK_HOOK;

const text = `Проверка ${project} выполнена. Ссылка на скачивание отчета: ${reportUrl}`;

const response = await fetch(webhook, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ text })
});

if (!response.ok) {
  const body = await response.text();
  throw new Error(`Slack webhook error: ${response.status} ${body}`);
}

console.log(text);