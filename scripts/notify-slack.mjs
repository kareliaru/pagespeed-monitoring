const project = process.argv[2] || process.env.PROJECT;
const reportUrl = process.argv[3];
const webhook = process.env.SLACK_HOOK;
const channel = '#page-speed-report';

const text = `Проверка ${project} выполнена. Ссылка на скачивание отчета: ${reportUrl}`;

const payload = {
  channel,
  text
};

try {
  if (!webhook) {
    throw new Error('переменная SLACK_HOOK не задана');
  }

  const response = await fetch(webhook, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Slack вернул HTTP ${response.status} ${body.trim()}`.trimEnd());
  }

  console.log(`Slack message sent to ${channel}: ${text}`);
} catch (error) {
  // Ошибка fetch может содержать URL вебхука, поэтому выводим только код причины.
  const reason = error instanceof TypeError
    ? `ошибка запроса к вебхуку (${error.cause?.code ?? 'код недоступен'})`
    : error.message;
  console.error(`Уведомление Slack для ${project} не отправлено. Причина: ${reason}`);
  process.exitCode = 1;
}
