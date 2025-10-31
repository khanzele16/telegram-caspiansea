startWelcome = 👋 Welcome to the "Caspian Coast Cleanliness Map" project!
startAlready = Welcome back! Use /newtask to create a new task.

# Language
langSelect = Select language:
langChanged = Language changed to English 🇬🇧
languageSuccess = ✅ Great! Language selected
languageWrong = ❌ Language was not selected
languageAlreadySet = 😁 This language is already set

# Task creation
taskStart = 📝 Starting a new task. Use /cancel to abort anytime.
taskTitle = Enter task title (3-120 characters):
taskTitleInvalid = ❌ Title must be 3-120 characters. Try again:
taskTitleReceived = ✅ Title: {$title}
taskDescription = Enter task description (up to 1000 characters) or press /skip to skip:
taskDescriptionInvalid = ❌ Description must not exceed 1000 characters. Try again:
taskDescriptionReceived = ✅ Description saved
taskDescriptionSkipped = ⏭ Description skipped
taskPhotos = 📸 Send up to 5 photos or press "Next":
taskPhotosLimit = ❌ Maximum 5 photos. Press "Next" to continue.
taskPhotosReceived = ✅ {$count} photo(s) added
taskPhotosNext = Next ➡️
taskLocation = 📍 Send the location of the pollution point:
taskLocationInvalid = ❌ Invalid location. Try again:
taskLocationReceived = ✅ Location received
taskLocationButton = 📍 Send location
taskCategories = 🗂 Select categories (multiple allowed):
taskCategoriesNone = ❌ No categories found. Create them first using /addcategory
taskCategoriesRequired = ❌ Select at least one category
taskCategoriesDone = Done ✅
taskPreview = 📋 Task preview:
📌 Title: {$title}
📝 Description: {$description}
📍 Coordinates: {$lat}, {$lng}
🗂 Categories: {$categories}
📸 Photos: {$photos}
taskConfirm = ✅ Confirm
taskCancelBtn = ❌ Cancel
taskCreated = ✅ Task created! ID: {$id}
Task sent for moderation to activists and admins.
taskCancelled = ❌ Task creation cancelled

# Admin notifications
adminNewTask = 🆕 New task #{$id}
👤 Author: @{$username}
📌 {$title}
📍 {$lat}, {$lng}
adminAccept = ✅ Accept
adminIgnore = ⏭ Skip
taskAccepted = ✅ Task #{$id} accepted
taskCompleted = ✅ Task #{$id} marked as completed

# Task list
mytasksEmpty = You have no created tasks yet
mytasksTitle = 📋 Your tasks:
listtasksEmpty = No tasks found
listtasksTitle = 📋 Task list:
taskItem = #{$id} - {$title}
Status: {$status}

# Categories
categoriesTitle = 🗂 Categories:
categoriesEmpty = No categories found
categoryAdded = ✅ Category "{$name}" added
categoryExists = ❌ Category already exists
categoryNameRequired = Usage: /addcategory <name>

# Errors
errorGeneric = ❌ An error occurred. Try again later.
errorPermission = ❌ You do not have permission to perform this command
errorBanned = ❌ You are banned

# Misc
cancelCommand = Operation cancelled
skipCommand = /skip
