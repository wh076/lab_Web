
/*
ЛАБОРАТОРНАЯ №10. DOMAIN — ПРАВИЛА ЗАДАЧ

Это важнейший файл для объяснения проверки дат, сортировки, поиска и календарных вкладок.

Этот модуль содержит правила предметной области.

Здесь реализованы:
1. Проверка приоритета и дат.
2. Проверка данных формы.
3. Проверка ранее сохранённых записей.
4. Сортировка задач.
5. Поиск по названию и метке.
6. Получение списка меток.
7. Отбор задач на сегодня и текущую неделю.

Функции не используют Vue, Pinia и localStorage.
Благодаря этому правила можно проверять отдельно.

Сортировка и фильтрация не изменяют входной список.
*/

import type { Task, TaskDraft } from './todo'

// Проверяем четыре допустимых значения приоритета.
//
// Запись value is Task['priority'] означает функцию-сторож.
// Если результат true, значение имеет тип приоритета Task.
function isPriority(value: unknown): value is Task['priority'] {
  return value === 0 || value === 1 || value === 2 || value === 3
}

// Преобразуем сохранённую дату в местное время для формы.
//
// Date использует часовой пояс пользователя.
// Результат соответствует формату поля datetime-local.
export function toLocalDateTime(value?: string): string {

  // Если дата отсутствует, поле формы остаётся пустым.
  if (value === undefined) return ''

  // Создаём объект Date из сохранённого значения.
  const date = new Date(value)

  // pad добавляет ведущий ноль для однозначного формата.
  const pad = (number: number) => String(number).padStart(2, '0')

  // Получаем год, месяц и день по местному времени.
  const day = [
    String(date.getFullYear()).padStart(4, '0'),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ]

  // Получаем часы, минуты и секунды.
  const time = [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ]

  // Объединяем дату и время, например:
  // 2026-12-18T14:30:00.
  return day.join('-') + 'T' + time.join(':')
}

// Проверяем дату, введённую пользователем.
//
// Дата может отсутствовать.
// Если указана — она должна быть корректной.
//
// После проверки дата преобразуется в UTC ISO-строку,
// чтобы хранение не зависело от способа отображения.
function parseLocalDateTime(
  value: string | undefined,
  field: string
): string | undefined {

  // Пустая строка означает отсутствие даты.
  if (value === undefined || value === '') return undefined

  // Создаём Date из локального значения.
  const date = new Date(value)

  // Если отсутствуют секунды, добавляем ":00".
  const fullValue = value.length === 16 ? value + ':00' : value

  // Проверяем, что дата существует и не преобразовалась
  // в другое значение из-за неправильного ввода.
  if (
    !Number.isFinite(date.getTime()) ||
    toLocalDateTime(date.toISOString()) !== fullValue
  ) {

    // Ошибка содержит название поля: начало или дедлайн.
    throw new Error('Укажите корректные дату и время: ' + field)
  }

  // Сохраняем дату как ISO-строку в UTC.
  return date.toISOString()
}

// Проверяем данные создания или редактирования задачи.
export function validateDraft(draft: TaskDraft) {

  // trim удаляет пробелы по краям названия.
  const title = draft.title.trim()

  // Пустое название запрещено.
  if (!title) throw new Error('Введите название задачи')

  // Если приоритет не задан, используем 0.
  const priority = draft.priority === undefined ? 0 : draft.priority

  // Проверяем диапазон 0–3.
  if (!isPriority(priority))
    throw new Error('Приоритет должен быть целым числом от 0 до 3')

  // Проверяем и преобразуем обе даты независимо.
  const startDate = parseLocalDateTime(draft.startDate, 'начало')
  const dueDate = parseLocalDateTime(draft.dueDate, 'дедлайн')

  // Если обе даты есть, дедлайн не должен быть раньше начала.
  //
  // Равенство допустимо.
  // ISO-строки в одинаковом формате можно сравнивать.
  if (startDate !== undefined && dueDate !== undefined && dueDate < startDate) {
    throw new Error('Дедлайн не может быть раньше начала')
  }

  // Обрабатываем метки.
  //
  // trim удаляет пробелы.
  // filter(Boolean) удаляет пустые строки.
  // Set удаляет повторяющиеся метки.
  const tags = [
    ...new Set((draft.tags ?? []).map((tag) => tag.trim()).filter(Boolean))
  ]

  // Возвращаем проверенные поля задачи.
  return { title, startDate, dueDate, priority, tags }
}

// Проверяем дату, которая была сохранена в хранилище.
//
// undefined означает, что дата не была задана.
// Иначе ожидаем корректную ISO-строку.
function isSavedDate(value: unknown): value is string | undefined {
  if (value === undefined) return true
  if (typeof value !== 'string') return false

  const date = new Date(value)

  return (
    value.length === 24 &&
    Number.isFinite(date.getTime()) &&
    date.toISOString() === value
  )
}

// Проверяем старый формат задачи из предыдущих лабораторных.
//
// Старые задачи содержали id, userId, title и done,
// но ещё не имели дат, приоритета и меток.
export function isLegacyTask(
  value: unknown
): value is Pick<Task, 'id' | 'userId' | 'title' | 'done'> {
  return (
    value !== null &&
    typeof value === 'object' &&
    'id' in value &&
    typeof value.id === 'string' &&
    value.id !== '' &&
    'userId' in value &&
    typeof value.userId === 'string' &&
    value.userId !== '' &&
    'title' in value &&
    typeof value.title === 'string' &&
    value.title.trim() !== '' &&
    'done' in value &&
    typeof value.done === 'boolean'
  )
}

// Проверяем новый формат задачи.
//
// Здесь требуются приоритет, массив меток,
// корректные даты и поля старой модели.
export function isTask(value: unknown): value is Task {

  // Проверяем обязательные поля.
  if (
    !isLegacyTask(value) ||
    !('priority' in value) ||
    !isPriority(value.priority) ||
    !('tags' in value) ||
    !Array.isArray(value.tags) ||
    !value.tags.every(
      (tag: unknown) => typeof tag === 'string' && tag.trim() !== ''
    )
  )
    return false

  // Получаем даты, если они присутствуют.
  const startDate = 'startDate' in value ? value.startDate : undefined
  const dueDate = 'dueDate' in value ? value.dueDate : undefined

  // Обе даты должны быть корректными.
  // Если заданы обе, начало не может быть позже дедлайна.
  return (
    isSavedDate(startDate) &&
    isSavedDate(dueDate) &&
    (startDate === undefined || dueDate === undefined || startDate <= dueDate)
  )
}

// Сравниваем две необязательные даты.
//
// Если даты одинаковые, возвращается 0.
// Если одна отсутствует, задача без даты идёт позже.
// Иначе первее идёт более ранняя дата.
function compareDates(first?: string, second?: string) {
  if (first === second) return 0
  if (first === undefined) return 1
  if (second === undefined) return -1
  return first < second ? -1 : 1
}

// Сортируем список задач.
//
// [...tasks] создаёт новый массив.
// Поэтому исходный массив не меняется.
export function sortTasks(tasks: readonly Task[]) {
  return [...tasks].sort(

    // Оператор || переходит к следующему критерию,
    // только если предыдущий вернул 0.
    (first, second) =>

      // Сначала невыполненные, затем выполненные.
      Number(first.done) - Number(second.done) ||

      // Затем по приоритету: от высокого к низкому.
      second.priority - first.priority ||

      // Далее по ближайшему дедлайну.
      compareDates(first.dueDate, second.dueDate) ||

      // Последний критерий — более раннее начало.
      compareDates(first.startDate, second.startDate)
  )
}

// Поиск по названию и метке.
//
// Показываются только невыполненные задачи.
// Оба фильтра действуют одновременно.
export function searchTasks(
  tasks: readonly Task[],
  title: string,
  tag: string
) {

  // Приводим строку поиска к нижнему регистру.
  const query = title.trim().toLowerCase()

  // filter возвращает новый массив подходящих задач.
  return tasks.filter(
    (task) =>
      !task.done &&
      task.title.toLowerCase().includes(query) &&
      (tag === '' || task.tags.includes(tag))
  )
}

// Собираем все метки из задач текущего пользователя.
export function taskTags(tasks: readonly Task[]) {

  // flatMap объединяет массивы меток.
  // Set удаляет повторяющиеся значения.
  // sort сортирует метки по алфавиту.
  return [...new Set(tasks.flatMap((task) => task.tags))].sort(
    (first, second) => first.localeCompare(second, 'ru')
  )
}

// Выбираем задачи на сегодня или на текущую неделю.
//
// period определяет нужный период.
// now — текущая дата, переданная извне.
// showDone — отображать ли выполненные задачи.
export function calendarTasks(
  tasks: readonly Task[],
  period: 'today' | 'week',
  now: Date,
  showDone: boolean
) {

  // Создаём копию текущей даты.
  const start = new Date(now)

  // Для недели находим понедельник текущей недели.
  //
  // getDay() возвращает:
  // воскресенье — 0, понедельник — 1 и так далее.
  //
  // Формула ((day + 6) % 7) переводит отсчёт
  // на неделю с понедельника.
  if (period === 'week')
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))

  // Устанавливаем начало периода на 00:00 местного времени.
  start.setHours(0, 0, 0, 0)

  // Создаём дату окончания периода.
  const end = new Date(start)

  // Для недели добавляем 7 календарных дней,
  // для сегодняшнего дня — один день.
  end.setDate(end.getDate() + (period === 'week' ? 7 : 1))
  end.setHours(0, 0, 0, 0)

  // Оставляем только задачи с дедлайном в нужном периоде.
  return tasks.filter((task) => {

    // Без дедлайна задача в календарные вкладки не входит.
    // Выполненные также скрываем, если showDone равно false.
    if (task.dueDate === undefined || (!showDone && task.done)) return false

    // Преобразуем сохранённый дедлайн в объект Date.
    const dueDate = new Date(task.dueDate)

    // Начало периода включается, конец не включается.
    // Так правильно учитываются границы дней и недель.
    return dueDate >= start && dueDate < end
  })
}
