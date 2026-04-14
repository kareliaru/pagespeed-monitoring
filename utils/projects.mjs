import 'dotenv/config';

export function parseProjects(raw = process.env.PROJECTS) {
  if (!raw) {
    throw new Error('Переменная PROJECTS не найдена');
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(`PROJECTS должен быть валидным JSON. Текущее значение: ${raw}`);
  }
}

export function getProjectUrl(project, raw = process.env.PROJECTS) {
  const projects = parseProjects(raw);
  const url = projects[project];

  if (!url) {
    throw new Error(`Проект "${project}" не найден в PROJECTS`);
  }

  return url;
}

export function getProjectTitle(project) {
  if (!project) return '';
  return project.charAt(0).toUpperCase() + project.slice(1);
}