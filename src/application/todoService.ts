
/*
ЛАБОРАТОРНАЯ №10. APPLICATION — СЦЕНАРИИ ЗАДАЧ

Это главный файл сценариев — создание, редактирование, завершение и удаление задач.

Application отвечает за действия пользователя над задачами.

Здесь реализованы:
- Загрузка задач.
- Создание новой задачи.
- Редактирование существующей.
- Изменение состояния выполнения.
- Удаление задачи.

Главный принцип:
Application не обращается напрямую к localStorage
и не использует Vue или Pinia.

Он получает хранилище через интерфейс TodoRepository.

Перед сохранением применяются правила Domain.
*/

// Типы задачи и данных формы берём из Domain.
import type { Task, TaskDraft } from '../domain/todo'

// Функция проверяет название, даты, приоритет и метки.
import { validateDraft } from '../domain/todoRules'

// Используем контракт хранилища, а не конкретную реализацию.
import type { TodoRepository } from './TodoRepository'

// Функция создаёт сервис для работы с задачами.
//
// repository — переданное извне хранилище.
// createId — переданная извне функция создания ID.
//
// Такой подход называется внедрением зависимостей.
// Сервис не создаёт хранилище самостоятельно.
export function createTodoService(
  repository: TodoRepository,
  createId: () => string
) {

  // Вспомогательная функция для изменения
  // или удаления существующей задачи.
  function change(
    userId: string,
    id: string,
    update: (task: Task) => Task | undefined
  ) {

    // Загружаем задачи только текущего пользователя.
    const tasks = repository.load(userId)

    // findIndex ищет позицию задачи с указанным ID.
    // Если совпадения нет, возвращается -1.
    const index = tasks.findIndex((task) => task.id === id)

    // Получаем задачу по найденному индексу.
    const task = tasks[index]

    // Если задачи нет, сообщаем об ошибке.
    if (task === undefined) throw new Error('Задача не найдена')

    // Вызываем переданную функцию обновления.
    // Она возвращает изменённую задачу или undefined.
    const updated = update(task)

    if (updated === undefined) {

      // undefined означает, что задачу нужно удалить.
      // splice удаляет один элемент по индексу.
      tasks.splice(index, 1)

    } else {

      // Если вернулась обновлённая задача,
      // заменяем прежний элемент массива.
      tasks[index] = updated
    }

    // Сохраняем обновлённый список через репозиторий.
    repository.save(userId, tasks)

    // Возвращаем актуальный список задач.
    return tasks
  }

  // Возвращаем объект с публичными сценариями приложения.
  return {

    // Загружаем задачи определённого пользователя.
    load(userId: string) {
      return repository.load(userId)
    },

    // Получаем общее количество сохранённых задач.
    count() {
      return repository.count()
    },

    // СЦЕНАРИЙ СОЗДАНИЯ ЗАДАЧИ.
    add(userId: string, draft: TaskDraft) {

      // Проверяем введённые поля по правилам Domain.
      // Неверные даты или приоритет вызовут ошибку.
      const fields = validateDraft(draft)

      // Загружаем список задач пользователя.
      const tasks = repository.load(userId)

      // Добавляем новую задачу.
      //
      // createId() создаёт уникальный идентификатор.
      // userId указывает владельца.
      // done: false — новая задача ещё не выполнена.
      // ...fields добавляет проверенные поля формы.
      tasks.push({ id: createId(), userId, done: false, ...fields })

      // Сохраняем обновлённый список.
      repository.save(userId, tasks)

      return tasks
    },

    // СЦЕНАРИЙ РЕДАКТИРОВАНИЯ.
    edit(userId: string, id: string, draft: TaskDraft) {

      // Перед обновлением снова проверяем поля.
      // Это важно: проверка действует не только в форме.
      const fields = validateDraft(draft)

      // change находит задачу и заменяет её обновлённой.
      //
      // ...task копирует прежние поля.
      // ...fields заменяет поля, которые изменил пользователь.
      return change(userId, id, (task) => ({ ...task, ...fields }))
    },

    // СЦЕНАРИЙ ИЗМЕНЕНИЯ СОСТОЯНИЯ.
    toggle(userId: string, id: string) {

      // !task.done меняет состояние на противоположное:
      // false -> true, true -> false.
      return change(userId, id, (task) => ({ ...task, done: !task.done }))
    },

    // СЦЕНАРИЙ УДАЛЕНИЯ.
    remove(userId: string, id: string) {

      // Возвращаем undefined, чтобы change удалил задачу.
      return change(userId, id, () => undefined)
    }
  }
}
