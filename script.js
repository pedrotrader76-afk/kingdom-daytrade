// JavaScript to handle the trading journal interactions

// Array to hold operations in memory
let operations = [];
let balanceChart;
let calendar;

// Utility to format currency for Brazilian Real
function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Load operations from localStorage on page load
function loadOperations() {
  const stored = localStorage.getItem('kd_operations');
  operations = stored ? JSON.parse(stored) : [];
  // Convert date strings back to Date objects for sorting and charts
  operations.forEach(op => {
    op.date = new Date(op.date);
  });
  renderOperationsTable();
  updateSummary();
  drawBalanceChart();
  updateCalendar();
}

// Save operations to localStorage
function saveOperations() {
  // Convert Date objects back to ISO strings for storage
  const toStore = operations.map(op => ({ ...op, date: op.date.toISOString() }));
  localStorage.setItem('kd_operations', JSON.stringify(toStore));
}

// Render operations table
function renderOperationsTable() {
  const tbody = document.querySelector('#operationsTable tbody');
  tbody.innerHTML = '';
  // Sort operations by date ascending
  const sorted = operations.slice().sort((a, b) => a.date - b.date);
  sorted.forEach(op => {
    const tr = document.createElement('tr');
    const dateTd = document.createElement('td');
    dateTd.textContent = op.date.toLocaleString('pt-BR');
    const marketTd = document.createElement('td');
    marketTd.textContent = op.market;
    const assetTd = document.createElement('td');
    assetTd.textContent = op.asset;
    const resultTd = document.createElement('td');
    resultTd.textContent = formatCurrency(op.result);
    resultTd.style.color = op.result >= 0 ? '#00cf72' : '#e55353';
    const notesTd = document.createElement('td');
    notesTd.textContent = op.notes || '-';
    const screenshotTd = document.createElement('td');
    if (op.screenshot) {
      const img = document.createElement('img');
      img.src = op.screenshot;
      img.alt = 'Print da Operação';
      img.className = 'thumbnail';
      screenshotTd.appendChild(img);
    } else {
      screenshotTd.textContent = '-';
    }
    tr.appendChild(dateTd);
    tr.appendChild(marketTd);
    tr.appendChild(assetTd);
    tr.appendChild(resultTd);
    tr.appendChild(notesTd);
    tr.appendChild(screenshotTd);
    tbody.appendChild(tr);
  });
  // After rendering table, update calendar events
  updateCalendar();
}

// Update summary metrics
function updateSummary() {
  const totalBalance = operations.reduce((acc, op) => acc + op.result, 0);
  const totalProfit = operations.filter(op => op.result > 0).reduce((acc, op) => acc + op.result, 0);
  const totalOps = operations.length;
  const correctOps = operations.filter(op => op.result > 0).length;
  const accuracy = totalOps > 0 ? (correctOps / totalOps * 100) : 0;
  document.getElementById('totalBalance').textContent = formatCurrency(totalBalance);
  document.getElementById('totalProfit').textContent = formatCurrency(totalProfit);
  document.getElementById('totalOperations').textContent = totalOps;
  document.getElementById('accuracyRate').textContent = `${accuracy.toFixed(1)}%`;
}

// Draw or update the balance evolution chart
function drawBalanceChart() {
  const ctx = document.getElementById('balanceChart').getContext('2d');
  // Prepare data: accumulate balance over time
  const sorted = operations.slice().sort((a, b) => a.date - b.date);
  const labels = [];
  const data = [];
  let runningBalance = 0;
  sorted.forEach(op => {
    runningBalance += op.result;
    labels.push(op.date.toLocaleDateString('pt-BR'));
    data.push(runningBalance);
  });
  // Destroy previous chart if exists
  if (balanceChart) {
    balanceChart.destroy();
  }
  balanceChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Saldo (R$)',
          data: data,
          borderColor: '#00cf72',
          backgroundColor: 'rgba(0, 207, 114, 0.1)',
          tension: 0.3,
          fill: true
        }
      ]
    },
    options: {
      scales: {
        x: {
          ticks: { color: '#7e87a9' },
          grid: { color: '#1f253d' }
        },
        y: {
          ticks: { color: '#7e87a9' },
          grid: { color: '#1f253d' }
        }
      },
      plugins: {
        legend: { labels: { color: '#7e87a9' } }
      }
    }
  });
}

// Build event objects for FullCalendar based on operations
function buildCalendarEvents() {
  return operations.map(op => {
    const title = `${op.asset}: ${formatCurrency(op.result)}`;
    // FullCalendar expects ISO date strings or Date objects
    return {
      title: title,
      start: op.date, // Date object; FC will convert
      allDay: false,
      extendedProps: {
        market: op.market,
        notes: op.notes,
        result: op.result
      }
    };
  });
}

// Update calendar events
function updateCalendar() {
  if (!calendar) return;
  const events = buildCalendarEvents();
  calendar.removeAllEvents();
  events.forEach(evt => calendar.addEvent(evt));
}

// Show the modal to register a new operation
function showModal() {
  document.getElementById('operationModal').classList.remove('hidden');
  // Prefill the datetime input with current date/time
  const dateInput = document.getElementById('date');
  const now = new Date();
  // Format to YYYY-MM-DDTHH:MM for datetime-local input
  const iso = now.toISOString().slice(0, 16);
  dateInput.value = iso;
}

// Hide modal and reset form
function hideModal() {
  const modal = document.getElementById('operationModal');
  const form = document.getElementById('operationForm');
  form.reset();
  modal.classList.add('hidden');
}

// Handle form submission
function handleFormSubmit(event) {
  event.preventDefault();
  const dateInput = document.getElementById('date');
  const marketInput = document.getElementById('market');
  const assetInput = document.getElementById('asset');
  const resultInput = document.getElementById('result');
  const notesInput = document.getElementById('notes');
  const screenshotInput = document.getElementById('screenshot');
  const op = {
    date: new Date(dateInput.value),
    market: marketInput.value,
    asset: assetInput.value,
    result: parseFloat(resultInput.value),
    notes: notesInput.value.trim(),
    screenshot: null
  };
  // Handle screenshot if provided
  const file = screenshotInput.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      op.screenshot = e.target.result;
      operations.push(op);
      saveOperations();
      renderOperationsTable();
      updateSummary();
      drawBalanceChart();
      hideModal();
    };
    reader.readAsDataURL(file);
  } else {
    operations.push(op);
    saveOperations();
    renderOperationsTable();
    updateSummary();
    drawBalanceChart();
    hideModal();
  }
  // After adding operation, update calendar
  updateCalendar();
}

// Initialization function
function init() {
  loadOperations();
  document.getElementById('openNewOperation').addEventListener('click', showModal);
  document.getElementById('cancelModal').addEventListener('click', hideModal);
  document.getElementById('operationForm').addEventListener('submit', handleFormSubmit);
  // Close modal when clicking outside modal-content
  document.getElementById('operationModal').addEventListener('click', function(event) {
    if (event.target.id === 'operationModal') {
      hideModal();
    }
  });

  // Initialize FullCalendar
  const calendarEl = document.getElementById('calendar');
  calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    // Theme styling to match dark mode
    contentHeight: 500,
    events: buildCalendarEvents(),
    eventColor: '#00cf72',
    eventTextColor: '#0f1324',
    dayMaxEvents: true, // allow "more" link when too many events
  });
  calendar.render();
}

// Run init when DOM is fully loaded
document.addEventListener('DOMContentLoaded', init);