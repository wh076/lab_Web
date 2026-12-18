
/*
ЛАБОРАТОРНАЯ №10. INFRASTRUCTURE — ХРАНЕНИЕ В ПАМЯТИ

Это альтернативное хранилище, которое преподаватель отдельно требует реализовать.

MemoryTodoRepository — альтернативное хранилище задач.

Все данные хранятся в обычной коллекции Map.
localStorage и сервер не используются.

После перезагрузки приложения данные исчезнут,
потому что они хранятся только в оперативной памяти.

Этот адаптер реализует тот же контракт TodoRepository,
что и основное хранилище localStorage.

Задачи пользователей разделяются по userId.
*/

// Импортируем интерфейс хранилища.
import type { TodoRepository } from '../application/TodoRepository'

// Импортируем тип задачи.
import type { Task } from '../domain/todo'

// Создаём копию задачи.
//
// ...task копирует поля объекта.
// [...task.tags] отдельно копирует массив меток.
//
// Это позволяет не возвращать наружу
// прямую ссылку на внутренний массив меток.
function copyTask(task: Task): Task {
  return { ...task, tags: [...task.tags] }
}

// Функция создаёт хранилище в оперативной памяти.
export function createMemoryTodoRepository(): TodoRepository {

  // Map хранит данные по принципу "ключ — значение".
  //
  // Ключ — идентификатор пользователя.
  // Значение — массив его задач.
  const tasksByUser = new Map<string, Task[]>()

  // Реализуем методы общего интерфейса.
  return {

    // Загрузка задач конкретного пользователя.
    load: (userId) => (tasksByUser.get(userId) ?? []).map(copyTask),

    // Сохранение списка задач конкретного пользователя.
    save(userId, tasks) {

      // set записывает задачи под ключом пользователя.
      //
      // filter оставляет задачи указанного владельца.
      // map(copyTask) создаёт копии объектов задач.
      tasksByUser.set(
        userId,
        tasks.filter((task) => task.userId === userId).map(copyTask)
      )
    },

    // Подсчитываем количество задач всех пользователей.
    count() {

      // Начальное количество — ноль.
      let total = 0

      // values() возвращает массивы задач всех пользователей.
      for (const tasks of tasksByUser.values()) total += tasks.length

      // Возвращаем итоговое число.
      return total
    }
  }
}
