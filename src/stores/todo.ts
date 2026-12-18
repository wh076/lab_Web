
/*
ЛАБОРАТОРНАЯ №10. PINIA — СОСТОЯНИЕ ЗАДАЧ

Это слой управления состоянием интерфейса. Здесь можно объяснить, как Vue получает задачи и вызывает сценарии.

Pinia — библиотека управления состоянием Vue-приложения.

В предыдущих лабораторных Pinia также сохраняла задачи.

В лабораторной №10 ответственность изменилась:
- Pinia хранит загруженные задачи для интерфейса.
- Application выполняет действия над задачами.
- Repository отвечает за постоянное сохранение.

Этот стор не обращается напрямую к localStorage.

Он также следит за сменой пользователя,
чтобы один пользователь не видел задачи другого.
*/

import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type { Task, TaskDraft } from '../domain/todo'

// Получаем сервис с готовыми сценариями приложения.
import { todoService } from '../setup/todo'

// Стор пользователей нужен для определения текущего владельца.
import { useUserStore } from './user'

// Создаём хранилище состояния задач в Pinia.
export const useTodoStore = defineStore('todo', () => {

  // Получаем состояние авторизованного пользователя.
  const userStore = useUserStore()

  // Реактивный массив задач текущего пользователя.
  // ref позволяет Vue обновлять интерфейс при изменениях.
  const currentTasks = ref<Task[]>([])

  // Общее число задач всех пользователей.
  const totalTasks = ref(0)

  // Текст ошибки при проблемах с загрузкой.
  const loadError = ref('')

  // Перезагружаем задачи из репозитория.
  function refresh() {

    // Перед чтением очищаем старое состояние.
    // Это исключает показ задач прежнего пользователя.
    currentTasks.value = []
    totalTasks.value = 0
    loadError.value = ''

    try {

      // Получаем ID текущего пользователя.
      // ?. — безопасное обращение к необязательному значению.
      const userId = userStore.currentUser?.id

      // Если пользователь вошёл, загружаем его задачи.
      if (userId !== undefined) currentTasks.value = todoService.load(userId)

      // Получаем общее количество задач.
      totalTasks.value = todoService.count()

    } catch {

      // При ошибке чтения показываем сообщение в интерфейсе.
      loadError.value =
        'Не удалось загрузить задачи. Проверьте доступ к хранилищу браузера.'
    }
  }

  // watch следит за изменением ID текущего пользователя.
  //
  // При входе и выходе refresh вызывается автоматически.
  // immediate: true запускает проверку сразу.
  // flush: 'sync' выполняет обновление синхронно.
  watch(() => userStore.currentUser?.id, refresh, {
    immediate: true,
    flush: 'sync'
  })

  // Общая функция для операций с задачами.
  //
  // action — переданная функция, выполняющая сценарий.
  // Она получает userId и возвращает новый список задач.
  function update(action: (userId: string) => Task[]) {

    // Проверяем, вошёл ли пользователь в приложение.
    const userId = userStore.currentUser?.id

    if (userId === undefined) throw new Error('Войдите, чтобы изменить задачи')

    // Вызываем нужный сценарий Application.
    const tasks = action(userId)

    // Обновляем общее число задач с учётом изменения длины.
    totalTasks.value += tasks.length - currentTasks.value.length

    // Обновляем реактивный список.
    // Vue автоматически перерисует связанные компоненты.
    currentTasks.value = tasks

    // После успешного действия сбрасываем ошибку.
    loadError.value = ''
  }

  // Возвращаем состояние и операции, доступные компонентам.
  return {
    currentTasks,
    totalTasks,
    loadError,
    refresh,

    // Добавление задачи через todoService.add.
    add: (draft: TaskDraft) =>
      update((userId) => todoService.add(userId, draft)),

    // Редактирование через todoService.edit.
    edit: (id: string, draft: TaskDraft) =>
      update((userId) => todoService.edit(userId, id, draft)),

    // Изменение состояния выполнения.
    toggle: (id: string) => update((userId) => todoService.toggle(userId, id)),

    // Удаление задачи.
    remove: (id: string) => update((userId) => todoService.remove(userId, id))
  }
})
