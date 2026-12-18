
/*
ЛАБОРАТОРНАЯ №10. SETUP — ПОДКЛЮЧЕНИЕ ЗАВИСИМОСТЕЙ

Вот единственное место, где подключается конкретная реализация хранилища. Сценарии используют интерфейс и не зависят от того, какой адаптер выбран

Этот файл связывает Application и Infrastructure.

В приложении две реализации TodoRepository:
- localStorage;
- оперативная память.

В опубликованной версии используется localStorage.

Главный принцип:
сервис получает готовый репозиторий снаружи,
а не создаёт его внутри своих функций.

Если выбрать другой адаптер с тем же контрактом,
сценарии работы с задачами менять не потребуется.
*/

// Импортируем функцию создания сценариев приложения.
import { createTodoService } from '../application/todoService'

// Импортируем основное хранилище задач.
import { createLocalStorageTodoRepository } from '../infrastructure/localStorageTodoRepository'

// Создаём конкретный репозиторий задач.
const repository = createLocalStorageTodoRepository({

  // Метод чтения из браузерного localStorage.
  getItem(key) {
    try {

      // Получаем строковое значение по ключу.
      return localStorage.getItem(key)

    } catch {

      // Например, браузер может запретить доступ к хранилищу.
      throw new Error('Не удалось прочитать задачи из хранилища браузера')
    }
  },

  // Метод записи в localStorage.
  setItem(key, value) {
    try {

      // Сохраняем строковое значение под указанным ключом.
      localStorage.setItem(key, value)

    } catch {

      // Если запись невозможна, показываем понятную ошибку.
      throw new Error('Не удалось сохранить задачи в хранилище браузера')
    }
  }
})

// Создаём сервис задач.
//
// Передаём ему две зависимости:
// 1. repository — выбранное хранилище.
// 2. () => crypto.randomUUID() — создание уникальных ID.
//
// Сам сервис не зависит от браузерных API.
export const todoService = createTodoService(repository, () =>
  crypto.randomUUID()
)
