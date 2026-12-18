
<script setup lang="ts">
// ЛАБОРАТОРНАЯ №10. ФОРМА СОЗДАНИЯ И РЕДАКТИРОВАНИЯ.
// Это модальное окно, где пользователь вводит название, даты, приоритет и метки.
// Этот компонент отвечает за модальное окно.
//
// Пользователь может:
// - ввести название задачи;
// - указать начало и дедлайн;
// - выбрать приоритет от 0 до 3;
// - добавить несколько меток через запятую.
//
// Компонент собирает данные формы и передаёт их наружу.
// Основная проверка значений выполняется в Domain.
//
// script setup — синтаксис Composition API в Vue 3.
// lang="ts" означает использование TypeScript.

import { nextTick, ref } from 'vue'
import type { Task, TaskDraft } from '../domain/todo'
import { toLocalDateTime } from '../domain/todoRules'

// defineProps описывает входные свойства компонента.
//
// Родительская страница передаёт текст ошибки,
// который нужно показать пользователю.
defineProps<{ error: string }>()

// defineEmits описывает события, которые отправляет компонент.
//
// save передаёт родителю данные задачи TaskDraft.
// close сообщает, что модальное окно закрылось.
const emit = defineEmits<{ save: [draft: TaskDraft]; close: [] }>()

// ref хранит ссылку на HTML-элемент dialog.
const dialog = ref<HTMLDialogElement | null>(null)

// Ссылка на поле названия нужна для установки фокуса.
const input = ref<HTMLInputElement | null>(null)

// Реактивные значения полей формы.
const heading = ref('Новая задача')
const title = ref('')
const startDate = ref('')
const dueDate = ref('')

// По умолчанию самый низкий приоритет — 0.
const priority = ref(0)

// Метки вводятся одной строкой через запятую.
const tags = ref('')

// Открываем модальное окно.
//
// task? — необязательный аргумент.
// Если задача передана, открывается редактирование.
// Если отсутствует, открывается создание новой задачи.
async function open(task?: Task) {

  // Устанавливаем соответствующий заголовок.
  heading.value = task ? 'Редактировать задачу' : 'Новая задача'

  // Заполняем форму текущими значениями задачи.
  // ?? задаёт значение по умолчанию.
  title.value = task?.title ?? ''

  // Преобразуем сохранённые ISO-даты в местный формат.
  startDate.value = toLocalDateTime(task?.startDate)
  dueDate.value = toLocalDateTime(task?.dueDate)

  priority.value = task?.priority ?? 0

  // join(', ') объединяет массив меток в одну строку.
  tags.value = task?.tags.join(', ') ?? ''

  // showModal открывает встроенное HTML-модальное окно.
  dialog.value?.showModal()

  // nextTick ожидает обновления интерфейса Vue.
  await nextTick()

  // Переводим клавиатурный фокус на название задачи.
  input.value?.focus()
}

// Вызывается при отправке формы.
function onSubmit() {

  // Отправляем событие save родительскому компоненту.
  //
  // split(',') разделяет строку меток на массив.
  // Очистку пробелов и удаление повторений
  // затем выполняет validateDraft в Domain.
  emit('save', {
    title: title.value,
    startDate: startDate.value,
    dueDate: dueDate.value,
    priority: priority.value,
    tags: tags.value.split(',')
  })
}

// Закрываем модальное окно.
function close() {
  dialog.value?.close()
}

// Разрешаем родительской странице вызывать open и close.
// Это нужно для открытия формы кнопками интерфейса.
defineExpose({ open, close })
</script>

<template>
  <!-- HTML dialog — встроенный элемент модального окна. -->
  <dialog
    ref="dialog"
    class="modal"
    aria-labelledby="modal-title"
    @close="emit('close')"
  >
    <!-- prevent не даёт браузеру перезагрузить страницу. -->
    <form @submit.prevent="onSubmit">

      <h2 id="modal-title" class="modal__title">{{ heading }}</h2>

      <!-- Название задачи: обязательное поле. -->
      <label for="modal-input" class="modal__label">Название задачи</label>
      <input
        id="modal-input"
        ref="input"
        v-model="title"
        type="text"
        class="modal__input"
        required
        autofocus
        autocomplete="off"
      />

      <div class="modal__fields">
        <div>
          <!-- Необязательная дата начала. -->
          <label for="todo-start" class="modal__label"
            >Дата и время начала</label
          >
          <input
            id="todo-start"
            v-model="startDate"
            class="modal__input"
            type="datetime-local"
            step="1"
          />
        </div>

        <div>
          <!-- Необязательная дата окончания задачи. -->
          <label for="todo-due" class="modal__label">Дедлайн</label>
          <input
            id="todo-due"
            v-model="dueDate"
            class="modal__input"
            type="datetime-local"
            step="1"
          />
        </div>

        <div>
          <!-- Выбор одного из четырёх приоритетов. -->
          <label for="todo-priority" class="modal__label">Приоритет</label>
          <select id="todo-priority" v-model="priority" class="modal__input">
            <option :value="0">Низкий</option>
            <option :value="1">Обычный</option>
            <option :value="2">Высокий</option>
            <option :value="3">Очень высокий</option>
          </select>
        </div>

        <div>
          <!-- Можно указать несколько меток через запятую. -->
          <label for="todo-tags" class="modal__label"
            >Метки через запятую</label
          >
          <input
            id="todo-tags"
            v-model="tags"
            class="modal__input"
            type="text"
          />
        </div>
      </div>

      <!-- v-if показывает ошибку только при наличии текста. -->
      <!-- role="alert" помогает озвучить ошибку скринридеру. -->
      <p v-if="error" class="form__error modal__error" role="alert">
        {{ error }}
      </p>

      <div class="modal__actions">
        <!-- Сохраняем введённые данные. -->
        <button type="submit" class="button button--primary">Сохранить</button>

        <!-- Закрываем окно без сохранения. -->
        <button type="button" class="button" @click="close">Отмена</button>
      </div>
    </form>
  </dialog>
</template>
