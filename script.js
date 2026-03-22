const input = document.querySelector("#task-input")
const button = document.querySelector("#add-task-btn")

const todoColumn = document.querySelector("#todo .task-list")
const inProgressColumn = document.querySelector("#in-progress .task-list")
const doneColumn = document.querySelector("#done .task-list")

let draggedTask = null
let tasks = []

// ===========================
// INPUT HANDLER
// ===========================
input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") button.click()
})

// ===========================
// ADD TASK
// ===========================
button.addEventListener("click", () => {
    const taskText = input.value.trim()
    if (taskText === "") return

    // Prevent duplicates
    if (tasks.some(t => t.text === taskText)) {
        alert("Task already exists")
        return
    }
    
    const newTask = {
        text: taskText,
        status: "todo"
    }

    tasks.push(newTask)
    createTask(newTask)
    saveTasks()

    input.value = ""
})

// ===========================
// DRAG & DROP
// ===========================
const columns = document.querySelectorAll(".task-list")

columns.forEach(column => {
    column.addEventListener("dragover", (e) => {
        e.preventDefault()
        column.classList.add("drag-over")

        const afterElement = getDragAfterElement(column, e.clientY)
        if (afterElement == null) {
            column.appendChild(draggedTask)
        } else {
            column.insertBefore(draggedTask, afterElement)
        }
        
    })

    column.addEventListener("dragleave", () => {
        column.classList.remove("drag-over")
    })

    column.addEventListener("drop", () => {
        if (draggedTask) {
            updateTaskStatus(draggedTask)
            const leftBtn = draggedTask.querySelector("button:nth-child(1)")
            const rightBtn = draggedTask.querySelector("button:nth-child(2)")
            updateButtons(draggedTask, leftBtn, rightBtn)
        }
        column.classList.remove("drag-over")
    })
})

// ===========================
// LOAD TASKS ON START
// ===========================
loadTasks()

// ===========================
// FUNCTIONS
// ===========================

function createTask(taskData) {
    const task = document.createElement("div")
    task.classList.add("task")
    task.setAttribute("draggable", true)

    // attach data to DOM (VERY IMPORTANT)
    task.taskData = taskData

    const text = document.createElement("span")
    text.textContent = taskData.text

    // Edit feature
    text.addEventListener("dblclick", () => {
        startEditing(task, text, taskData)
    })
    
    const controls = document.createElement("div")

    const leftBtn = document.createElement("button")
    leftBtn.textContent = "⬅"
    leftBtn.classList.add("left-btn")

    const rightBtn = document.createElement("button")
    rightBtn.textContent = "➡"
    rightBtn.classList.add("right-btn")

    const deleteBtn = document.createElement("button")
    deleteBtn.textContent = "🗑"

    // =====================
    // BUTTON LOGIC
    // =====================

    leftBtn.addEventListener("click", () => {
        moveTask(taskData, task, "left")
        updateButtons(task, leftBtn, rightBtn)
    })

    rightBtn.addEventListener("click", () => {
        moveTask(taskData, task, "right")
        updateButtons(task, leftBtn, rightBtn)
    })

    deleteBtn.addEventListener("click", () => {
        task.remove()
        tasks = tasks.filter(t => t !== taskData)
        saveTasks()
    })

    // =====================
    // DRAG
    // =====================
    task.addEventListener("dragstart", () => {
        draggedTask = task
        task.classList.add("dragging")
    })

    task.addEventListener("dragend", () => {
        draggedTask.classList.remove("dragging")
        draggedTask = null
    })

    // =====================
    // BUILD TASK
    // =====================
    controls.append(leftBtn, rightBtn, deleteBtn)
    task.append(text, controls)

    // place in correct column
    if (taskData.status === "todo") {
        todoColumn.appendChild(task)
    } else if (taskData.status === "in-progress") {
        inProgressColumn.appendChild(task)
    } else {
        doneColumn.appendChild(task)
    }

    updateButtons(task, leftBtn, rightBtn)
}

function moveTask(taskData, task, direction) {
    if (direction === "right") {
        if (taskData.status === "todo") {
            taskData.status = "in-progress"
            inProgressColumn.appendChild(task)
        } else if (taskData.status === "in-progress") {
            taskData.status = "done"
            doneColumn.appendChild(task)
        }
    }

    if (direction === "left") {
        if (taskData.status === "in-progress") {
            taskData.status = "todo"
            todoColumn.appendChild(task)
        } else if (taskData.status === "done") {
            taskData.status = "in-progress"
            inProgressColumn.appendChild(task)
        }
    }

    saveTasks()
}

function updateButtons(task, leftBtn, rightBtn) {
    const parent = task.parentElement

    leftBtn.disabled = false
    rightBtn.disabled = false

    if (parent === todoColumn) {
        leftBtn.disabled = true
    } else if (parent === doneColumn) {
        rightBtn.disabled = true
    }
}

function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks))
}

function loadTasks() {
    const storedTasks = localStorage.getItem("tasks")

    if (storedTasks) {
        tasks = JSON.parse(storedTasks)
        tasks.forEach(task => createTask(task))
    }
}

// POLISH

input.addEventListener("focus", () => {
    input.placeholder = ""
})

input.addEventListener("blur", () => {
    input.placeholder = "Enter a task..."
})


function startEditing(task, textElement, taskData) {
    const input = document.createElement("input")
    input.type = "text"
    input.value = taskData.text
    input.classList.add("edit-input")

    // replace text with input
    task.replaceChild(input, textElement)

    input.focus()

    // SAVE on Enter
    input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            finishEditing(task, input, taskData)
        }
    })

    // SAVE on click outside (blur)
    input.addEventListener("blur", () => {
        finishEditing(task, input, taskData)
    })
}

function finishEditing(task, input, taskData) {
    const newText = input.value.trim()

    // prevent empty
    if (newText === "") {
        input.focus()
        return
    }

    // update data
    taskData.text = newText
    saveTasks()

    // create new text element
    const newTextElement = document.createElement("span")
    newTextElement.textContent = newText

    // reattach edit event
    newTextElement.addEventListener("dblclick", () => {
        startEditing(task, newTextElement, taskData)
    })

    task.replaceChild(newTextElement, input)
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll(".task:not(.dragging)")]
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect()
        const offset = y - box.top - box.height / 2
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child }
        } else {
            return closest
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element
}

function updateTaskStatus(task) {
    const taskData = task.taskData
    const parent = task.parentElement

    if (parent === todoColumn) taskData.status = "todo"
    else if (parent === inProgressColumn) taskData.status = "in-progress"
    else if (parent === doneColumn) taskData.status = "done"

    saveTasks()
}