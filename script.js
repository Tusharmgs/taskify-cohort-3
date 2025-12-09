/* script.js - Taskify functionality
   - Add / Edit (same modal)
   - Delete
   - Drag & Drop
   - Render from in-memory state
*/

let activeSection = null; // when adding a new todo (holds addNew element id e.g. "normalTodo")
let editingTodoID = null; // when editing (holds uniqueID)
let editingCategory = null; // when editing (holds category key e.g. "normalTodo")

class TodoStructure {
  constructor({
    title,
    description,
    urgency,
    category,
    uniqueID,
    date,
    creationDate,
  }) {
    this.title = title;
    this.description = description;
    this.category = category;
    this.urgency = urgency;
    // allow passing a uniqueID (when editing) or create a new one
    this.uniqueID = uniqueID || crypto.randomUUID();
    this.date = date || new Date();
    this.creationDate =
      creationDate || new Date().toDateString().split(" ").splice(1).join(" ");
  }

  getInfo() {
    return {
      title: this.title,
      description: this.description,
      category: this.category,
      urgency: this.urgency,
      uniqueID: this.uniqueID,
      date: this.date,
      creationDate: this.creationDate,
    };
  }
}

/* ---------- State (simple object map) ---------- */
const state = {
  normalTodo: {},
  inProgressTodo: {},
  underReviewTodo: {},
  finishedTodo: {},
};

function setTodo(todoData) {
  // ensure category exists
  if (!state[todoData.category]) {
    console.error("Unknown category", todoData.category);
    return;
  }
  state[todoData.category][todoData.uniqueID] = todoData;
}

function removeTodo(category, id) {
  if (!state[category]) {
    console.error("Unknown category for remove", category);
    return;
  }
  delete state[category][id];
}

/* ---------- DOM helpers ---------- */
function component() {
  const todo = document.createElement("div");
  todo.className = "todo";
  todo.setAttribute("draggable", "true");

  const title = document.createElement("h4");
  title.style.fontWeight = 600;
  title.className = "title";

  const description = document.createElement("p");
  description.className = "description";

  const footer = document.createElement("div");
  footer.className = "footer";

  const urgency = document.createElement("span");
  urgency.className = "urgency";

  const time = document.createElement("span");
  time.className = "time";

  // Edit button (uses emoji so no external assets)
  const editBtn = document.createElement("button");
  editBtn.className = "editBtn";
  editBtn.title = "Edit";
  editBtn.style.marginLeft = "8px";
  editBtn.style.cursor = "pointer";
  editBtn.textContent = "✎";

  // Delete button
  const deleteBtn = document.createElement("button");
  deleteBtn.className = "deleteBtn";
  deleteBtn.title = "Delete";
  deleteBtn.style.marginLeft = "6px";
  deleteBtn.style.cursor = "pointer";
  deleteBtn.textContent = "🗑";

  footer.append(urgency, time, editBtn, deleteBtn);
  todo.append(title, description, footer);

  // dragstart - store id & category
  todo.addEventListener("dragstart", function (ev) {
    ev.dataTransfer.setData("text/id", todo.id);
    // save the category (e.g. "normalTodo")
    ev.dataTransfer.setData("text/category", todo.dataset.category);
  });

  return todo;
}

/* ---------- Render ---------- */
function render() {
  // map of boxes
  const map = {
    normalTodo: document.querySelector("#normalTodoBox"),
    inProgressTodo: document.querySelector("#inProgressTodoBox"),
    underReviewTodo: document.querySelector("#underReviewTodoBox"),
    finishedTodo: document.querySelector("#finishedTodoBox"),
  };

  // clear boxes
  Object.values(map).forEach((box) => (box.textContent = ""));

  // helper to render todos from a state object into a box
  function todoObjRender(todoObj, todoBox) {
    Object.keys(todoObj).forEach((key) => {
      const t = todoObj[key];
      if (!t || typeof t !== "object") return;
      const todoEl = component();
      todoEl.id = t.uniqueID;
      todoEl.dataset.category = t.category; // e.g. normalTodo
      todoEl.querySelector(".title").textContent = t.title;
      todoEl.querySelector(".description").textContent = t.description;
      todoEl.querySelector(".urgency").textContent = t.urgency;
      todoEl.querySelector(".urgency").classList.add(`${t.urgency}`);
      todoEl.querySelector(".time").textContent = ` • ${t.creationDate}`;
      todoBox.appendChild(todoEl);
    });
  }

  todoObjRender(state.normalTodo, map.normalTodo);
  todoObjRender(state.inProgressTodo, map.inProgressTodo);
  todoObjRender(state.underReviewTodo, map.underReviewTodo);
  todoObjRender(state.finishedTodo, map.finishedTodo);
}

/* ---------- Modal open/close ---------- */
function openModal() {
  document.querySelector(".modal").classList.remove("hidden");
}
function closeModal() {
  document.querySelector(".modal").classList.add("hidden");
  // reset editing state
  editingTodoID = null;
  editingCategory = null;
  // also reset activeSection so next add is explicit (optional)
  activeSection = null;
  form.reset();
}

/* ---------- Event wiring ---------- */
document.addEventListener("click", function (ev) {
  // OPEN modal by clicking Add New (handles clicks on .text or .sign inside the addNew too)
  if (
    ev.target.classList.contains("addNew") ||
    ev.target.classList.contains("text") ||
    ev.target.classList.contains("sign")
  ) {
    // if the click target is addNew or inside it, find the correct id
    activeSection = ev.target.id ? ev.target.id : ev.target.parentNode.id;
    // activeSection should be one of: normalTodo, inProgressTodo, underReviewTodo, finishedTodo
    editingTodoID = null;
    editingCategory = null;
    // open add modal
    openModal();
    return;
  }

  // EDIT button (delegation) - uses closest .editBtn
  if (ev.target.closest(".editBtn")) {
    const todoEl = ev.target.closest(".todo");
    if (!todoEl) return;
    editingTodoID = todoEl.id;
    editingCategory = todoEl.dataset.category; // e.g. normalTodo

    // get the todo data from state
    const todoData = state[editingCategory][editingTodoID];
    if (!todoData) {
      console.error(
        "Todo data not found for edit",
        editingCategory,
        editingTodoID
      );
      return;
    }

    // prefill form
    titleInput.value = todoData.title || "";
    textArea.value = todoData.description || "";
    const radio = document.querySelector(
      `input[name="priority"][value="${todoData.urgency}"]`
    );
    if (radio) radio.checked = true;

    // open modal
    openModal();
    return;
  }

  // DELETE button (delegation)
  if (ev.target.closest(".deleteBtn")) {
    const todoEl = ev.target.closest(".todo");
    if (!todoEl) return;
    const id = todoEl.id;
    const category = todoEl.dataset.category;
    removeTodo(category, id);
    render();
    return;
  }
});

// close modal when clicking the close icon
document.querySelector("#closeModal").addEventListener("click", closeModal);

/* ---------- Form submit (add or edit) ---------- */
const form = document.querySelector("form");
const titleInput = document.querySelector("#titleInput");
const textArea = document.querySelector("#descriptionArea");

form.addEventListener("submit", function (ev) {
  ev.preventDefault();
  const selected = document.querySelector('input[name="priority"]:checked');
  if (!selected) {
    // radio is required in HTML; this is just a guard
    alert("Please select priority");
    return;
  }

  if (editingTodoID && editingCategory) {
    // Update existing todo
    // remove old entry
    removeTodo(editingCategory, editingTodoID);

    // create updated object (keep uniqueID & creationDate)
    const updated = new TodoStructure({
      title: titleInput.value.trim(),
      urgency: selected.value,
      description: textArea.value.trim(),
      category: editingCategory,
      uniqueID: editingTodoID,
      // keep original creationDate if available
      creationDate:
        state[editingCategory] && state[editingCategory][editingTodoID]
          ? state[editingCategory][editingTodoID].creationDate
          : undefined,
    }).getInfo();

    setTodo(updated);

    // reset editing flags
    editingTodoID = null;
    editingCategory = null;
  } else {
    // Add new todo (activeSection should be set when user clicked Add New)
    const categoryToUse = activeSection || "normalTodo"; // default fallback

    const newTodo = new TodoStructure({
      title: titleInput.value.trim(),
      urgency: selected.value,
      description: textArea.value.trim(),
      category: categoryToUse,
    }).getInfo();

    setTodo(newTodo);
  }

  render();
  closeModal();
});

/* ---------- Drag & Drop on sections ---------- */

// Attach dragover and drop on the section containers (the area to drop into)
// Your HTML has .sections elements with ids: "normal", "inProgress", "underReview", "finished"
// We'll map a drop into section.id => targetCategory = section.id + "Todo" (e.g. "normal" -> "normalTodo")

document.querySelectorAll(".sections").forEach((section) => {
  section.addEventListener("dragover", function (ev) {
    ev.preventDefault();
  });

  section.addEventListener("drop", function (ev) {
    ev.preventDefault();
    const id = ev.dataTransfer.getData("text/id");
    const sourceCategory = ev.dataTransfer.getData("text/category"); // e.g. normalTodo
    const targetCategory = section.id + "Todo"; // e.g. normal -> normalTodo

    if (!id || !sourceCategory) return;

    // find the todo object from source
    const todoObj = state[sourceCategory] && state[sourceCategory][id];
    if (!todoObj) {
      console.error("Dropped todo not found", sourceCategory, id);
      return;
    }

    // remove from source
    removeTodo(sourceCategory, id);

    // change its category and save to target
    todoObj.category = targetCategory;
    setTodo(todoObj);

    render();
  });
});

render();
