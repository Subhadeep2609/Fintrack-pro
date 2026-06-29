const registerBtn = document.querySelector(".register");
const loginBtn = document.querySelector(".login");
const registerPage = document.querySelector("#register");
const loginPage = document.querySelector("#login");
const dashboard = document.querySelector("#dashboard");
const registerForm = document.querySelector("#register form");
const loginForm = document.querySelector("#login form");
const dashboardBtn = document.querySelector("#dashboard-btn");
const settingsBtn = document.querySelector("#settings-btn");
const dashboardSection = document.querySelector("#dashboard-section");
const settingsSection = document.querySelector("#settings-section");
const logoutBtn = document.querySelector("#logout");
const userName = document.querySelector("#user-name");
const addTransactionBtn = document.querySelector("#add-transaction");
const modal = document.querySelector("#transaction-modal");
const closeModalBtn = document.querySelector("#close-modal");
const transactionForm = document.querySelector("#transaction-form");
const transactionType = document.querySelector("#transaction-type");
const transactionDescription = document.querySelector("#transaction-description");
const transactionAmount = document.querySelector("#transaction-amount");
const transactionDate = document.querySelector("#transaction-date");
const transactionCategory = document.querySelector("#transaction-category");
const formError = document.querySelector("#form-error");
const balanceEl = document.querySelector("#balance");
const incomeEl = document.querySelector("#income");
const expenseEl = document.querySelector("#expense");
const transactionCountEl = document.querySelector("#transaction-count");
const transactionList = document.querySelector("#transaction-list");
const transactionSearch = document.querySelector("#transaction-search");
const transactionFilter = document.querySelector("#transaction-filter");
const displayName = document.querySelector("#display-name");
const currencySelect = document.querySelector("#currency");
const darkModeToggle = document.querySelector("#dark-mode");
const resetDataBtn = document.querySelector("#reset-data");
const saveSettingsBtn = document.querySelector("#save-settings");

const users = JSON.parse(localStorage.getItem("users")) || [];
const currencySymbols = { USD: "$", EUR: "€", GBP: "£", INR: "₹", JPY: "¥" };
let chart = null;
let activeUser = null;
let editingId = null;

function saveUsers() { localStorage.setItem("users", JSON.stringify(users)); }
function userKey(name, suffix) { return `fintrack:${name}:${suffix}`; }
function getTransactions() { return JSON.parse(localStorage.getItem(userKey(activeUser.username, "transactions"))) || []; }
function saveTransactions(transactions) { localStorage.setItem(userKey(activeUser.username, "transactions"), JSON.stringify(transactions)); }
function getCurrency() { return localStorage.getItem(userKey(activeUser.username, "currency")) || "USD"; }
function formatMoney(amount) { return `${currencySymbols[getCurrency()]}${Number(amount).toFixed(2)}`; }

function showSection(name) {
  dashboardSection.style.display = "none";
  settingsSection.style.display = "none";
  dashboardBtn.classList.remove("selected-btn");
  settingsBtn.classList.remove("selected-btn");
  if (name === "dashboard") {
    dashboardSection.style.display = "block";
    dashboardBtn.classList.add("selected-btn");
  } else {
    settingsSection.style.display = "block";
    settingsBtn.classList.add("selected-btn");
  }
}

function openModal(transaction) {
  transactionForm.reset();
  formError.textContent = "";
  editingId = transaction?.id || null;
  transactionType.value = transaction?.type || "expense";
  transactionDescription.value = transaction?.description || "";
  transactionAmount.value = transaction?.amount || "";
  transactionDate.value = transaction?.date || new Date().toISOString().slice(0, 10);
  transactionCategory.value = transaction?.category || "";
  modal.classList.add("show");
}

function closeModal() {
  modal.classList.remove("show");
  editingId = null;
}

function calculateTotals(transactions) {
  return transactions.reduce((totals, item) => {
    if (item.type === "income") totals.income += item.amount;
    if (item.type === "expense") totals.expense += item.amount;
    return totals;
  }, { income: 0, expense: 0 });
}

function updateCards(transactions) {
  const totals = calculateTotals(transactions);
  balanceEl.textContent = formatMoney(totals.income - totals.expense);
  incomeEl.textContent = formatMoney(totals.income);
  expenseEl.textContent = formatMoney(totals.expense);
  transactionCountEl.textContent = transactions.length;
}

function renderTable(transactions) {
  const query = transactionSearch.value.trim().toLowerCase();
  const filter = transactionFilter.value;
  const visible = transactions
    .filter(item => filter === "all" || item.type === filter)
    .filter(item => !query || item.description.toLowerCase().includes(query) || item.category.toLowerCase().includes(query));
  transactionList.innerHTML = "";
  if (!visible.length) {
    transactionList.innerHTML = '<tr><td class="empty-row" colspan="5">No transactions found.</td></tr>';
    return;
  }
  visible.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(item => {
    const row = document.createElement("tr");
    row.innerHTML = `
     <td>${item.date}</td>
     <td>${item.description}</td>
     <td><span class="category-badge">${item.category}</span></td>
     <td class="amount-${item.type}">${item.type === "income" ? "+" : "-"}${formatMoney(item.amount)}</td>
     <td><div class="action-cell"><button class="icon-btn edit-btn" data-id="${item.id}" aria-label="Edit transaction"><i class="ri-pencil-fill"></i></button><button class="icon-btn delete-btn" data-id="${item.id}" aria-label="Delete transaction"><i class="ri-delete-bin-fill"></i></button></div></td>
   `;
    transactionList.appendChild(row);
  });
}

function renderChart(transactions) {
  const canvas = document.querySelector("#cash-flow-chart");
  if (!canvas || !window.Chart) return;
  const totals = calculateTotals(transactions);
  if (chart) chart.destroy();
  chart = new Chart(canvas, {
    type: "bar", data: {
      labels: ["Income vs Expenses"], datasets: [
        { label: "Income", data: [totals.income], backgroundColor: "#166534", barThickness: 250 },
        { label: "Expenses", data: [totals.expense], backgroundColor: "#991b1b", barThickness: 250 }
      ]
    }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "top", labels: { boxWidth: 40 } } }, scales: { y: { beginAtZero: true, grid: { color: "#e5e7eb" }, ticks: { color: "#808792" } }, x: { grid: { display: false }, ticks: { color: "#808792" } } } }
  });
}

function refreshDashboard() {
  if (!activeUser) return;
  const transactions = getTransactions();
  updateCards(transactions);
  renderTable(transactions);
  renderChart(transactions);
}

function savePreferences() {
  localStorage.setItem(userKey(activeUser.username, "displayName"), displayName.value.trim());
  localStorage.setItem(userKey(activeUser.username, "currency"), currencySelect.value);
  localStorage.setItem(userKey(activeUser.username, "darkMode"), darkModeToggle.checked ? "yes" : "no");
  document.body.classList.toggle("dark", darkModeToggle.checked);
  userName.textContent = displayName.value.trim() || activeUser.username;
  refreshDashboard();
}

function loadPreferences() {
  displayName.value = localStorage.getItem(userKey(activeUser.username, "displayName")) || activeUser.username;
  currencySelect.value = getCurrency();
  darkModeToggle.checked = localStorage.getItem(userKey(activeUser.username, "darkMode")) === "yes";
  document.body.classList.toggle("dark", darkModeToggle.checked);
  userName.textContent = displayName.value.trim() || activeUser.username;
}

registerBtn.onclick = () => { loginPage.style.display = "none"; registerPage.style.display = "flex"; }
loginBtn.onclick = () => { registerPage.style.display = "none"; loginPage.style.display = "flex"; }

registerForm.onsubmit = (e) => {
  e.preventDefault();
  const username = document.querySelector("#new-username").value.trim();
  const password = document.querySelector("#new-password").value.trim();
  if (users.find(u => u.username === username)) { alert("Username exists"); return; }
  users.push({ username, password });
  saveUsers();
  alert("Registered!");
  registerForm.reset();
  registerPage.style.display = "none";
  loginPage.style.display = "flex";
};

loginForm.onsubmit = (e) => {
  e.preventDefault();
  const username = document.querySelector("#username").value.trim();
  const password = document.querySelector("#password").value.trim();
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) { alert("Invalid credentials"); return; }
  localStorage.setItem("currentUser", JSON.stringify(user));
  loadDashboard(user);
};

function loadDashboard(user) {
  activeUser = user;
  loginPage.style.display = "none";
  registerPage.style.display = "none";
  dashboard.style.display = "block";
  loadPreferences();
  showSection("dashboard");
  refreshDashboard();
}

dashboardBtn.onclick = () => showSection("dashboard");
settingsBtn.onclick = () => showSection("settings");
addTransactionBtn.onclick = () => openModal();
closeModalBtn.onclick = closeModal;
modal.onclick = (event) => { if (event.target === modal) closeModal(); };
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });

transactionForm.onsubmit = (e) => {
  e.preventDefault();
  const type = transactionType.value;
  const description = transactionDescription.value.trim();
  const amount = Number(transactionAmount.value);
  const date = transactionDate.value;
  const category = transactionCategory.value;
  if (!type || !description || !amount || amount <= 0 || !date || !category) {
    formError.textContent = "Please fill every field with a valid amount.";
    return;
  }
  const transactions = getTransactions();
  if (editingId) {
    const index = transactions.findIndex(item => item.id === editingId);
    if (index > -1) transactions[index] = { id: editingId, type, description, amount, date, category };
  } else {
    transactions.push({ id: Date.now(), type, description, amount, date, category });
  }
  saveTransactions(transactions);
  closeModal();
  refreshDashboard();
};

transactionList.onclick = (event) => {
  const editBtn = event.target.closest(".edit-btn");
  const deleteBtn = event.target.closest(".delete-btn");
  if (editBtn) {
    const transaction = getTransactions().find(item => String(item.id) === editBtn.dataset.id);
    if (transaction) openModal(transaction);
    return;
  }
  if (deleteBtn) {
    saveTransactions(getTransactions().filter(item => String(item.id) !== deleteBtn.dataset.id));
    refreshDashboard();
  }
};

transactionSearch.oninput = () => renderTable(getTransactions());
transactionFilter.onchange = () => renderTable(getTransactions());
darkModeToggle.onchange = savePreferences;
saveSettingsBtn.onclick = savePreferences;

resetDataBtn.onclick = () => {
  if (!confirm("Reset all saved transactions and preferences?")) return;
  localStorage.removeItem(userKey(activeUser.username, "transactions"));
  localStorage.removeItem(userKey(activeUser.username, "displayName"));
  localStorage.removeItem(userKey(activeUser.username, "currency"));
  localStorage.removeItem(userKey(activeUser.username, "darkMode"));
  loadPreferences();
  refreshDashboard();
};

logoutBtn.onclick = () => {
  localStorage.removeItem("currentUser");
  activeUser = null;
  dashboard.style.display = "none";
  loginPage.style.display = "flex";
};

const current = JSON.parse(localStorage.getItem("currentUser"));
if (current) { loadDashboard(current); }
else { loginPage.style.display = "flex"; }
