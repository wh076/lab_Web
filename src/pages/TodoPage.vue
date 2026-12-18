
<script setup lang="ts">
// ЛАБОРАТОРНАЯ №10. ГЛАВНАЯ СТРАНИЦА ЗАДАЧ.
//Это главный файл интерфейса задач. здесь находятся пять вкладок, поиск, сортировка, управление модальным окном и обработка действий пользователя.
// Presentation — слой пользовательского интерфейса.
//
// На этой странице реализованы:
// 1. Пять вкладок задач.
// 2. Поиск по названию и меткам.
// 3. Отбор задач на сегодня и текущую неделю.
// 4. Отображение выполненных задач.
// 5. Открытие формы создания и редактирования.
// 6. Изменение состояния и удаление задач.
// 7. Управление клавиатурным фокусом.
//
// Самостоятельно данные здесь не сохраняются.
// Для операций используется Pinia и сервис Application.

import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue'
import { useTodoStore } from '../stores/todo'
import type { TaskDraft } from '../domain/todo'

// Импортируем готовые правила из Domain.
import {
  calendarTasks,
  searchTasks,
  sortTasks,
  taskTags
} from '../domain/todoRules'

// Компоненты интерфейса.
import SearchBar from '../components/SearchBar.vue'
import TodoList from '../components/TodoList.vue'
import AddTodoModal from '../components/AddTodoModal.vue'

// Описываем пять вкладок.
// id используется в коде, label показывается на экране.
const tabs = [
  { id: 'search', label: 'Поиск' },
  { id: 'all', label: 'Все' },
  { id: 'today', label: 'На сегодня' },
  { id: 'week', label: 'Грядущие' },
  { id: 'done', label: 'Выполненные' }
] as const

// Создаём тип Tab из допустимых идентификаторов вкладок.
// as const позволяет сохранить точные строковые значения.
type Tab = (typeof tabs)[number]['id']

// Получаем Pinia-стор с задачами.
const todoStore = useTodoStore()

// По умолчанию показываем вкладку "Все".
const activeTab = ref<Tab>('all')

// Значения для поиска и фильтра по метке.
const searchText = ref('')
const selectedTag = ref('')

// Состояние чекбоксов показа выполненных задач.
const showDoneToday = ref(false)
const showDoneWeek = ref(false)

// Текущая дата для календарных вкладок.
const now = ref(new Date())

// ID задачи, которую сейчас редактируем.
// null означает, что создаётся новая задача.
const editingId = ref<string | null>(null)

// Ссылка на компонент модального окна.
const modal = ref<InstanceType<typeof AddTodoModal> | null>(null)

// Сообщения об ошибках.
const formError = ref('')
const actionError = ref('')

// Идентификатор таймера.
let clock: number | undefined

// При появлении компонента запускаем таймер.
//
// Раз в 30 секунд обновляем текущее время,
// чтобы календарные вкладки учитывали смену дня.
onMounted(() => {
  clock = window.setInterval(() => {
    now.value = new Date()
  }, 30_000)
})

// При закрытии страницы компонента останавливаем таймер.
onUnmounted(() => window.clearInterval(clock))

// computed автоматически получает метки из задач.
// taskTags удаляет повторы и сортирует метки.
const tags = computed(() => taskTags(todoStore.currentTasks))

// Следим за доступными метками.
// Если выбранной метки больше нет, сбрасываем фильтр.
watch(tags, (options) => {
  if (!options.includes(selectedTag.value)) selectedTag.value = ''
})

// computed формирует список задач для текущей вкладки.
//
// Когда меняется вкладка, задачи или фильтры,
// Vue автоматически пересчитывает visibleTasks.
const visibleTasks = computed(() => {

  // Берём задачи текущего пользователя из Pinia.
  const tasks = todoStore.currentTasks

  switch (activeTab.value) {

    // ПОИСК.
    // Показываем только невыполненные задачи,
    // подходящие по названию и выбранной метке.
    case 'search':
      return sortTasks(searchTasks(tasks, searchText.value, selectedTag.value))

    // НА СЕГОДНЯ.
    // Показываем задачи с дедлайном в текущий день.
    // Выполненные включаются отдельным чекбоксом.
    case 'today':
      return sortTasks(
        calendarTasks(tasks, 'today', now.value, showDoneToday.value)
      )

    // ГРЯДУЩИЕ.
    // Показываем дедлайны с понедельника по воскресенье
    // текущей календарной недели.
    case 'week':
      return sortTasks(
        calendarTasks(tasks, 'week', now.value, showDoneWeek.value)
      )

    // ВЫПОЛНЕННЫЕ.
    // Оставляем только задачи со значением done = true.
    case 'done':
      return sortTasks(tasks.filter((task) => task.done))

    // ВСЕ.
    // Показываем все задачи с общей сортировкой.
    default:
      return sortTasks(tasks)
  }
})

// Переключаем вкладку.
function selectTab(tab: Tab) {

  // Обновляем текущую дату при переключении.
  now.value = new Date()

  // Сохраняем выбранную вкладку.
  activeTab.value = tab

  // Убираем сообщение о предыдущей ошибке.
  actionError.value = ''
}

// Обработка клавиатуры для доступности вкладок.
function onTabKey(event: KeyboardEvent, index: number) {
  let next: number

  switch (event.key) {

    // Стрелка вправо — следующая вкладка.
    case 'ArrowRight':
      next = (index + 1) % tabs.length
      break

    // Стрелка влево — предыдущая вкладка.
    case 'ArrowLeft':
      next = (index + tabs.length - 1) % tabs.length
      break

    // Home — первая вкладка.
    case 'Home':
      next = 0
      break

    // End — последняя вкладка.
    case 'End':
      next = tabs.length - 1
      break

    // Другие клавиши не обрабатываем.
    default:
      return
  }

  const tab = tabs[next]

  if (tab) {

    // Отменяем стандартное действие клавиши.
    event.preventDefault()

    // Переключаем активную вкладку.
    selectTab(tab.id)

    // Переносим фокус на новую вкладку.
    document.getElementById('todo-tab-' + tab.id)?.focus()
  }
}

// Устанавливаем фокус по идентификатору элемента.
//
// Если нужный элемент отсутствует, пытаемся
// установить фокус на кнопку добавления задачи.
function focusById(id: string) {
  ;(
    document.getElementById(id) ?? document.getElementById('add-button')
  )?.focus()
}

// Открываем форму создания новой задачи.
function openAddModal() {

  // null означает режим добавления.
  editingId.value = null

  // Сбрасываем старую ошибку формы.
  formError.value = ''

  // Открываем компонент модального окна.
  modal.value?.open()
}

// Открываем редактирование существующей задачи.
function openEditModal(id: string) {

  // Ищем задачу по её идентификатору.
  const task = todoStore.currentTasks.find((task) => task.id === id)

  if (task && modal.value) {

    // Запоминаем ID редактируемой задачи.
    editingId.value = id
    formError.value = ''

    // Открываем форму с заполненными полями задачи.
    modal.value.open(task)
  }
}

// Сохраняем данные, полученные из модального окна.
function saveTask(draft: TaskDraft) {
  try {

    if (editingId.value === null) {

      // Если ID нет, создаём новую задачу.
      todoStore.add(draft)

    } else {

      // Если ID есть, обновляем существующую задачу.
      todoStore.edit(editingId.value, draft)
    }

    // Очищаем сообщение об ошибке.
    actionError.value = ''

    // После успешного сохранения закрываем окно.
    modal.value?.close()

  } catch (error) {

    // Если проверка данных или сохранение не удались,
    // показываем пользователю понятное сообщение.
    formError.value =
      error instanceof Error ? error.message : 'Не удалось сохранить задачу'
  }
}

// После закрытия модального окна возвращаем фокус.
//
// nextTick ожидает завершения обновления интерфейса.
async function onModalClose() {
  await nextTick()

  focusById(
    editingId.value === null ? 'add-button' : 'task-edit-' + editingId.value
  )
}

// Выполнение или удаление задачи.
async function changeTask(id: string, action: 'toggle' | 'remove') {

  // Получаем отображаемый список.
  const list = visibleTasks.value

  // Ищем позицию изменяемой задачи.
  const index = list.findIndex((task) => task.id === id)

  // Определяем соседнюю задачу для восстановления фокуса,
  // если текущая исчезнет после выполнения или удаления.
  const neighbour = index < 0 ? undefined : (list[index + 1] ?? list[index - 1])

  // Определяем нужный элемент интерфейса.
  const prefix = action === 'toggle' ? 'task-checkbox-' : 'task-delete-'

  actionError.value = ''

  try {

    // Вызываем соответствующее действие Pinia:
    // toggle или remove.
    todoStore[action](id)

    // Ждём обновления интерфейса.
    await nextTick()

    if (visibleTasks.value.some((task) => task.id === id)) {

      // Если задача осталась в списке,
      // возвращаем фокус на её элемент.
      focusById(prefix + id)

    } else {

      // Если задача исчезла, переносим фокус
      // на соседнюю задачу или кнопку добавления.
      focusById(neighbour ? prefix + neighbour.id : 'add-button')
    }

  } catch (error) {

    // Показываем ошибку изменения задачи.
    actionError.value =
      error instanceof Error ? error.message : 'Не удалось изменить задачу'
  }
}
</script>

<template>
  <h1 class="page-title">Список задач</h1>

  <!-- Навигация по пяти вкладкам. -->
  <!-- role="tablist" указывает назначение группе кнопок. -->
  <div class="todo-tabs" role="tablist" aria-label="Представления задач">
    <button
      v-for="(tab, index) in tabs"
      :id="'todo-tab-' + tab.id"
      :key="tab.id"
      type="button"
      class="button"
      role="tab"
      :aria-selected="activeTab === tab.id"
      :tabindex="activeTab === tab.id ? 0 : -1"
      :aria-controls="'todo-panel-' + tab.id"
      @click="selectTab(tab.id)"
      @keydown="onTabKey($event, index)"
    >
      {{ tab.label }}
    </button>
  </div>

  <!-- Каждая вкладка имеет собственную область содержимого. -->
  <!-- v-show управляет видимостью выбранной области. -->
  <section
    v-for="tab in tabs"
    v-show="activeTab === tab.id"
    :id="'todo-panel-' + tab.id"
    :key="tab.id"
    role="tabpanel"
    :aria-labelledby="'todo-tab-' + tab.id"
  >
    <template v-if="activeTab === tab.id">
      <div class="toolbar">

        <!-- Строка поиска отображается только во вкладке "Поиск". -->
        <SearchBar v-if="activeTab === 'search'" v-model="searchText" />

        <!-- Выпадающий фильтр по меткам. -->
        <div v-if="activeTab === 'search'">
          <label class="visually-hidden" for="todo-tag-filter"
            >Фильтр по метке</label
          >
          <select
            id="todo-tag-filter"
            v-model="selectedTag"
            class="todo-filter"
          >
            <option value="">Все метки</option>
            <option v-for="tag in tags" :key="tag" :value="tag">
              {{ tag }}
            </option>
          </select>
        </div>

        <!-- Кнопка открытия модального окна. -->
        <button
          id="add-button"
          type="button"
          class="button button--primary"
          @click="openAddModal"
        >
          <svg
            class="button__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>Добавить задачу</span>
        </button>
      </div>

      <!-- На сегодня: можно включить выполненные задачи. -->
      <label v-if="activeTab === 'today'" class="todo-option">
        <input v-model="showDoneToday" type="checkbox" />
        Показать выполненные
      </label>

      <!-- Грядущие: отдельный чекбокс показа выполненных. -->
      <label v-if="activeTab === 'week'" class="todo-option">
        <input v-model="showDoneWeek" type="checkbox" />
        Показать выполненные
      </label>

      <!-- Показываем ошибки загрузки или действий. -->
      <p
        v-if="todoStore.loadError || actionError"
        class="form__error"
        role="alert"
      >
        {{ todoStore.loadError || actionError }}
      </p>

      <!-- Если у пользователя вообще нет задач. -->
      <p v-if="!todoStore.loadError && !todoStore.currentTasks.length">
        Задач пока нет
      </p>

      <!-- Если задачи есть, но фильтр ничего не нашёл. -->
      <p v-else-if="!todoStore.loadError && !visibleTasks.length">
        Ничего не найдено
      </p>

      <!-- Отображаем найденные задачи. -->
      <!-- События дочернего компонента обрабатываются здесь. -->
      <TodoList
        v-if="visibleTasks.length"
        :tasks="visibleTasks"
        @toggle="changeTask($event, 'toggle')"
        @edit="openEditModal"
        @delete="changeTask($event, 'remove')"
      />
    </template>
  </section>

  <!-- Модальное окно добавления и редактирования. -->
  <!-- Через ref родитель может вызывать его методы open/close. -->
  <AddTodoModal
    ref="modal"
    :error="formError"
    @save="saveTask"
    @close="onModalClose"
  />
</template>
