const slackHook = process.env.SLACK_HOOK;
const project = process.env.PAGESPEED_TARGET;
const artifactUrl = process.env.ARTIFACT_URL;

if (!slackHook) {
  console.log('SLACK_HOOK не задан. Сообщение в Slack пропущено.');
  process.exit(0);
}

if (!project) {
  console.error('PAGESPEED_TARGET не задан');
  process.exit(1);
}

if (!artifactUrl) {
  console.error('ARTIFACT_URL не задан');
  process.exit(1);
}

const text = `Проверка ${project} выполнена. Ссылка на скачивание отчета: ${artifactUrl}`;

const response = await fetch(slackHook, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ text }),
});

if (!response.ok) {
  const body = await response.text();
  throw new Error(`Slack webhook error: ${response.status} ${body}`);
}

console.log('Slack message sent');
