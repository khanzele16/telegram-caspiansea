startWelcome = 👋 Добро пожаловать в проект «Карта чистоты Каспийского побережья»!
startAlready = С возвращением! Используйте /newtask для создания задачи.

# Язык
langSelect = Выберите язык:
langChanged = Язык изменён на русский 🇷🇺
languageSuccess = ✅ Отлично! Язык выбран
languageWrong = ❌ Язык не был выбран
languageAlreadySet = 😁 Этот язык уже установлен

# Создание задачи
taskStart = 📝 Начинаем создание новой задачи. Используйте /cancel для отмены в любой момент.
taskTitle = Введите название задачи (3-120 символов):
taskTitleInvalid = ❌ Название должно содержать от 3 до 120 символов. Попробуйте снова:
taskTitleReceived = ✅ Название: {$title}
taskDescription = Введите описание задачи (до 1000 символов) или нажмите /skip для пропуска:
taskDescriptionInvalid = ❌ Описание не должно превышать 1000 символов. Попробуйте снова:
taskDescriptionReceived = ✅ Описание сохранено
taskDescriptionSkipped = ⏭ Описание пропущено
taskPhotos = 📸 Отправьте до 5 фотографий или нажмите "Далее":
taskPhotosLimit = ❌ Максимум 5 фотографий. Нажмите "Далее" для продолжения.
taskPhotosReceived = ✅ Фото {$count} добавлено
taskPhotosNext = Далее ➡️
taskLocation = 📍 Отправьте геолокацию точки загрязнения:
taskLocationInvalid = ❌ Некорректная геолокация. Попробуйте снова:
taskLocationReceived = ✅ Геолокация получена
taskLocationButton = 📍 Отправить местоположение
taskCategories = 🗂 Выберите категории (можно выбрать несколько):
taskCategoriesNone = ❌ Категории не найдены. Сначала создайте их через /addcategory
taskCategoriesRequired = ❌ Выберите хотя бы одну категорию
taskCategoriesDone = Готово ✅
taskPreview = 📋 Предпросмотр задачи:
📌 Название: {$title}
📝 Описание: {$description}
📍 Координаты: {$lat}, {$lng}
🗂 Категории: {$categories}
📸 Фото: {$photos}
taskConfirm = ✅ Подтвердить
taskCancelBtn = ❌ Отменить
taskCreated = ✅ Задача создана! ID: {$id}
Задача отправлена на модерацию активистам и администраторам.
taskCancelled = ❌ Создание задачи отменено

# Уведомления админам
adminNewTask = 🆕 Новая задача #{$id}
👤 Автор: @{$username}
📌 {$title}
📍 {$lat}, {$lng}
adminAccept = ✅ Принять
adminIgnore = ⏭ Пропустить
taskAccepted = ✅ Задача #{$id} принята
taskCompleted = ✅ Задача #{$id} отмечена как выполненная

# Список задач
mytasksEmpty = У вас пока нет созданных задач
mytasksTitle = 📋 Ваши задачи:
listtasksEmpty = Задач не найдено
listtasksTitle = 📋 Список задач:
taskItem = #{$id} - {$title}
Status: {$status}

# Категории
categoriesTitle = 🗂 Категории:
categoriesEmpty = Категории не найдены
categoryAdded = ✅ Категория "{$name}" добавлена
categoryExists = ❌ Категория уже существует
categoryNameRequired = Использование: /addcategory <название>

# Ошибки
errorGeneric = ❌ Произошла ошибка. Попробуйте позже.
errorPermission = ❌ У вас нет прав для выполнения этой команды
errorBanned = ❌ Вы заблокированы

# Разное
cancelCommand = Операция отменена
skipCommand = /skip