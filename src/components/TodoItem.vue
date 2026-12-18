
<script setup lang="ts">
// ЛАБОРАТОРНАЯ №10. КОМПОНЕНТ ОДНОЙ ЗАДАЧИ.
// Этот компонент показывает одну задачу с приоритетом, датами, метками и кнопками управления.
// Отображает:
// - название задачи;
// - состояние выполнения;
// - приоритет с текстовой подписью и цветом;
// - начало и дедлайн;
// - метки;
// - кнопки редактирования и удаления.
//
// Компонент не сохраняет данные самостоятельно.
// При действиях отправляет события родителю.

import type { Task } from '../domain/todo'

// Получаем объект задачи через props.
const props = defineProps<{ task: Task }>()

// Описываем события компонента.
//
// toggle — изменение выполнения;
// edit — редактирование;
// delete — удаление.
//
// Каждое событие передаёт ID задачи.
const emit = defineEmits<{
  toggle: [id: string]
  edit: [id: string]
  delete: [id: string]
}>()

// Формируем уникальные ID элементов интерфейса.
// Они нужны для подписей, доступности и управления фокусом.
const checkboxId = 'task-checkbox-' + props.task.id
const titleId = 'task-title-' + props.task.id
const editId = 'task-edit-' + props.task.id
const deleteId = 'task-delete-' + props.task.id

// Текстовые названия четырёх приоритетов.
const priorities = ['Низкий', 'Обычный', 'Высокий', 'Очень высокий']

// Intl.DateTimeFormat форматирует даты для отображения.
// Используем русскую локаль, короткую дату и время.
const dateFormat = new Intl.DateTimeFormat('ru', {
  dateStyle: 'short',
  timeStyle: 'short'
})

// Обработка изменения чекбокса выполнения.
function toggle(event: Event) {

  // Проверяем, что событие пришло от HTML input.
  //
  // Пока основное состояние не обновилось через Pinia,
  // возвращаем checked к значению задачи из props.
  if (event.target instanceof HTMLInputElement)
    event.target.checked = props.task.done

  // Сообщаем родительскому компоненту,
  // что нужно изменить состояние задачи.
  emit('toggle', props.task.id)
}
</script>

<template>
  <!-- task--done добавляется для завершённой задачи. -->
  <li class="task" :class="{ 'task--done': task.done }">

    <!-- Чекбокс показывает состояние выполнения. -->
    <input
      :id="checkboxId"
      type="checkbox"
      class="task__checkbox"
      :checked="task.done"
      @change="toggle"
    />

    <div class="task__details">

      <!-- Название задачи связано с чекбоксом через for/id. -->
      <label :id="titleId" class="task__title" :for="checkboxId">{{
        task.title
      }}</label>

      <div class="task__meta">

        <!-- Цветовой класс зависит от приоритета 0–3. -->
        <!-- Текстовая подпись делает приоритет понятным без цвета. -->
        <span
          class="task__priority"
          :class="'task__priority--' + task.priority"
        >
          Приоритет: {{ priorities[task.priority] }}
        </span>

        <!-- Дата начала выводится, только если она указана. -->
        <span v-if="task.startDate">
          Начало:
          <time :datetime="task.startDate">{{
            dateFormat.format(new Date(task.startDate))
          }}</time>
        </span>

        <!-- Дедлайн также является необязательным полем. -->
        <span v-if="task.dueDate">
          Дедлайн:
          <time :datetime="task.dueDate">{{
            dateFormat.format(new Date(task.dueDate))
          }}</time>
        </span>

        <!-- Метки показываются только при наличии значений. -->
        <span v-if="task.tags.length">Метки: {{ task.tags.join(', ') }}</span>
      </div>
    </div>

    <div class="task__actions">

      <!-- Кнопка редактирования задачи. -->
      <!-- Отправляем событие edit с идентификатором. -->
      <button
        :id="editId"
        type="button"
        class="button button--icon"
        :aria-labelledby="editId + ' ' + titleId"
        @click="emit('edit', task.id)"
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
          <path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4z" />
          <path d="M13.5 6.5l4 4" />
        </svg>
        <span class="visually-hidden">Редактировать задачу</span>
      </button>

      <!-- Кнопка удаления задачи. -->
      <button
        :id="deleteId"
        type="button"
        class="button button--icon button--danger"
        :aria-labelledby="deleteId + ' ' + titleId"
        @click="emit('delete', task.id)"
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
          <path d="M4 7h16" />
          <path d="M10 11v6M14 11v6" />
          <path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12" />
          <path d="M9 7V4h6v3" />
        </svg>
        <span class="visually-hidden">Удалить задачу</span>
      </button>
    </div>
  </li>
</template>
