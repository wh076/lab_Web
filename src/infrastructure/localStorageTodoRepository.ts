
/*
ЛАБОРАТОРНАЯ №10. INFRASTRUCTURE — LOCALSTORAGE

Это основное хранилище приложения. Здесь важно показать перенос старых задач из предыдущих лабораторных.

LocalStorageTodoRepository — основное хранилище задач.

localStorage — встроенное хранилище браузера.
Данные в нём сохраняются после перезагрузки страницы.

В этой лабораторной мы перенесли сохранение задач
из Pinia в отдельный репозиторий.

Основные возможности:
1. Загрузка и сохранение задач.
2. Разделение задач пользователей.
3. Перенос старых записей из лабораторной №9.
4. Проверка сохранённых данных.
5. Защита от повторного импорта и дубликатов.

Интерфейс TodoRepository позволяет использовать
это хранилище без изменения сценариев Application.
*/

import type { TodoRepository } from '../application/TodoRepository'
import type { Task } from '../domain/todo'
import { isLegacyTask, isTask } from '../domain/todoRules'

// Ключ нового хранилища лабораторной №10.
const tasksKey = 'lab10-tasks'

// Старый ключ, который использовался предыдущими версиями.
// Данные из него читаются при первом запуске новой версии.
const legacyKey = 'lab7-tasks'

// Функция безопасно читает сохранённые записи.
//
// В localStorage данные находятся в виде строк.
// JSON.parse преобразует строку обратно в объект.
function readEntries(raw: string | null): unknown[] {

  // Если данных нет, возвращаем пустой массив.
  if (raw === null) return []

  try {

    // unknown означает, что структура ещё не проверена.
    const value: unknown = JSON.parse(raw)

    // Проверяем, что получили объект,
    // в котором существует массив tasks.
    //
    // Array.isArray проверяет, что значение является массивом.
    if (
      value !== null &&
      typeof value === 'object' &&
      'tasks' in value &&
      Array.isArray(value.tasks)
    ) {
      return value.tasks
    }

  } catch {

    // Если JSON повреждён или имеет неверный синтаксис,
    // приложение не падает, а возвращает пустой массив.
    return []
  }

  // Данные неправильного формата тоже отклоняются.
  return []
}

// Создаём репозиторий с реализацией TodoRepository.
//
// storage получает методы чтения и записи.
// Pick выбирает из типа Storage только getItem и setItem.
export function createLocalStorageTodoRepository(
  storage: Pick<Storage, 'getItem' | 'setItem'>
): TodoRepository {

  // Вспомогательная функция записи.
  function write(tasks: readonly Task[]) {

    // JSON.stringify превращает объект в строку.
    //
    // Сохраняем задачи под новым ключом lab10-tasks.
    storage.setItem(tasksKey, JSON.stringify({ tasks }))
  }

  // Основная функция загрузки данных.
  function read() {

    // Пытаемся прочитать новое хранилище.
    const saved = storage.getItem(tasksKey)

    // Если нового ключа ещё нет, выполняем миграцию
    // из старого хранилища lab7-tasks.
    //
    // Если новый ключ существует, используем только его.
    // Это не позволяет восстановить ранее удалённые задачи.
    const tasks: Task[] =
      saved === null
        ? readEntries(storage.getItem(legacyKey))

            // Оставляем только старые записи правильного формата.
            .filter(isLegacyTask)

            // Переводим их в новую модель Task.
            // Сохраняем ID, владельца, название и состояние.
            // Новые поля получают значения по умолчанию.
            .map(({ id, userId, title, done }) => ({
              id,
              userId,
              title,
              done,
              priority: 0,
              tags: []
            }))

        // Если новый ключ существует, читаем новые задачи.
        // isTask проверяет структуру каждой записи.
        : readEntries(saved).filter(isTask)

    // Map хранит набор идентификаторов для каждого пользователя.
    // Это необходимо для удаления дубликатов.
    const idsByUser = new Map<string, Set<string>>()

    // Оставляем только уникальные задачи.
    const uniqueTasks = tasks.filter((task) => {

      // Получаем уже встреченные ID задач этого пользователя.
      const ids = idsByUser.get(task.userId) ?? new Set<string>()

      // Повторную запись с тем же ID пропускаем.
      if (ids.has(task.id)) return false

      // Запоминаем ID текущей задачи.
      ids.add(task.id)
      idsByUser.set(task.userId, ids)

      return true
    })

    // Если новой записи ещё не было, сохраняем результат миграции.
    //
    // Даже пустой массив записывается под новым ключом.
    // Поэтому следующая загрузка не импортирует старые задачи снова.
    if (saved === null) write(uniqueTasks)

    return uniqueTasks
  }

  // Методы интерфейса TodoRepository.
  return {

    // Загружаем только задачи указанного пользователя.
    load: (userId) => read().filter((task) => task.userId === userId),

    // Сохраняем задачи конкретного пользователя.
    save(userId, tasks) {

      // Сначала сохраняем задачи всех остальных пользователей.
      const otherTasks = read().filter((task) => task.userId !== userId)

      // Объединяем их с обновлёнными задачами текущего пользователя.
      // Таким образом действия одного человека
      // не удаляют данные других пользователей.
      write([...otherTasks, ...tasks.filter((task) => task.userId === userId)])
    },

    // Возвращаем общее количество сохранённых задач.
    count: () => read().length
  }
}
