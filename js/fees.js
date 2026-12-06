
const FEES_KEY = "feeRecords";

const feesForm = document.getElementById("feesForm");
const studentSelect = document.getElementById("studentSelect");
const feesTableBody = document.getElementById("feesTableBody");
const feesSearch = document.getElementById("feesSearch");

let students = JSON.parse(localStorage.getItem("students")) || [];
let feeRecords = JSON.parse(localStorage.getItem(FEES_KEY)) || [];

const money = amount =>
  "₹" + Number(amount || 0).toLocaleString("en-IN");

function loadStudents() {
  studentSelect.innerHTML =
    '<option value="">Select Student</option>';

  students.forEach(student => {
    const option = document.createElement("option");

    option.value = student.id;
    option.textContent =
      `${student.name || student.fullName || student.studentName || "Unnamed"} (${student.roll || student.rollNumber || "No Roll"})`;

    studentSelect.appendChild(option);
  });

  if (students.length === 0) {
    studentSelect.innerHTML =
      '<option value="">Please add students first</option>';
  }
}

function updateSummary() {
  let total = 0;
  let collected = 0;
  let pending = 0;

  feeRecords.forEach(record => {
    total += Number(record.totalFee || 0);
    collected += Number(record.paidAmount || 0);

    pending += Math.max(
      0,
      Number(record.totalFee || 0) -
      Number(record.paidAmount || 0)
    );
  });

  document.getElementById("totalFees").textContent = money(total);
  document.getElementById("collectedFees").textContent = money(collected);
  document.getElementById("pendingFees").textContent = money(pending);
}

function renderFees(searchText = "") {
  feesTableBody.innerHTML = "";

  const filtered = feeRecords.filter(record => {
    const text =
      `${record.studentName} ${record.roll}`.toLowerCase();

    return text.includes(searchText.toLowerCase());
  });

  if (filtered.length === 0) {
    feesTableBody.innerHTML =
      '<tr><td colspan="7">No fee records found.</td></tr>';

    updateSummary();
    return;
  }

  filtered.forEach(record => {
    const pending = Math.max(
      0,
      Number(record.totalFee) - Number(record.paidAmount)
    );

    const isPaid = pending === 0;

    const row = document.createElement("tr");

    const values = [
      record.studentName,
      record.roll || "-",
      money(record.totalFee),
      money(record.paidAmount),
      money(pending)
    ];

    values.forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    const statusCell = document.createElement("td");
    const badge = document.createElement("span");

    badge.className =
      `fees-status ${isPaid ? "fees-paid" : "fees-pending"}`;

    badge.textContent = isPaid ? "Paid" : "Pending";

    statusCell.appendChild(badge);
    row.appendChild(statusCell);

    const actionCell = document.createElement("td");
    const receiptButton = document.createElement("button");

    receiptButton.className = "fees-btn fees-action";
    receiptButton.textContent = "Print Receipt";

    receiptButton.addEventListener("click", () => {
      printReceipt(record);
    });

    actionCell.appendChild(receiptButton);
    row.appendChild(actionCell);

    feesTableBody.appendChild(row);
  });

  updateSummary();
}

feesForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const studentId = studentSelect.value;
  const totalFee = Number(document.getElementById("totalFee").value);
  const paidAmount = Number(document.getElementById("paidAmount").value);
  const paymentDate = document.getElementById("paymentDate").value;
  const paymentMode = document.getElementById("paymentMode").value;

  const student = students.find(
    s => String(s.id) === String(studentId)
  );

  if (!student) {
    alert("Please select a valid student.");
    return;
  }

  if (totalFee <= 0 || paidAmount <= 0) {
    alert("Please enter valid fee amounts.");
    return;
  }

  const studentName =
    student.name || student.fullName || student.studentName || "Unnamed";

  const roll = student.roll || student.rollNumber || "-";

  let record = feeRecords.find(
    item => String(item.studentId) === String(studentId)
  );

  if (record) {
    if (Number(record.totalFee) !== totalFee) {
      const confirmChange = confirm(
        "Total course fees changed. Do you want to update the total fees?"
      );

      if (!confirmChange) return;

      record.totalFee = totalFee;
    }

    if (Number(record.paidAmount) + paidAmount > totalFee) {
      alert("Payment cannot be greater than the remaining pending fees.");
      return;
    }

    record.paidAmount =
      Number(record.paidAmount) + paidAmount;

    if (!Array.isArray(record.payments)) {
      record.payments = [];
    }

    record.payments.push({
      amount: paidAmount,
      paymentDate,
      paymentMode
    });

  } else {
    if (paidAmount > totalFee) {
      alert("Payment cannot be greater than total fees.");
      return;
    }

    record = {
      id: Date.now().toString(),
      studentId,
      studentName,
      roll,
      totalFee,
      paidAmount,
      payments: [{
        amount: paidAmount,
        paymentDate,
        paymentMode
      }]
    };

    feeRecords.push(record);
  }

  localStorage.setItem(
    FEES_KEY,
    JSON.stringify(feeRecords)
  );

  feesForm.reset();

  document.getElementById("paymentDate").value =
    new Date().toISOString().split("T")[0];

  renderFees();

  alert("Fees payment saved successfully!");
});

function printReceipt(record) {
  const payments = Array.isArray(record.payments)
    ? record.payments
    : [];

  const latestPayment = payments[payments.length - 1] || {
    amount: 0,
    paymentDate: "-",
    paymentMode: "-"
  };

  const pending = Math.max(
    0,
    Number(record.totalFee) - Number(record.paidAmount)
  );

  const receiptWindow = window.open("", "_blank");

  if (!receiptWindow) {
    alert("Please allow pop-ups to print the receipt.");
    return;
  }

  receiptWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Fee Receipt - EduManage</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 30px;
          color: #222;
        }

        .receipt {
          max-width: 650px;
          margin: auto;
          border: 2px solid #142b50;
          padding: 25px;
        }

        h1 {
          color: #142b50;
          text-align: center;
        }

        h3 {
          text-align: center;
          color: #d97706;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 25px;
        }

        td {
          padding: 12px;
          border: 1px solid #ddd;
        }

        .footer {
          margin-top: 35px;
          text-align: center;
        }

        @media print {
          button { display: none; }
        }
      </style>
    </head>

    <body>
      <div class="receipt">

        <h1>EduManage</h1>
        <h3>STUDENT FEE RECEIPT</h3>

        <p><b>Receipt ID:</b> ${escapeHTML(record.id)}</p>
        <p><b>Student Name:</b> ${escapeHTML(record.studentName)}</p>
        <p><b>Roll Number:</b> ${escapeHTML(record.roll)}</p>

        <table>
          <tr>
            <td>Total Course Fees</td>
            <td>${money(record.totalFee)}</td>
          </tr>

          <tr>
            <td>Latest Payment</td>
            <td>${money(latestPayment.amount)}</td>
          </tr>

          <tr>
            <td>Payment Date</td>
            <td>${escapeHTML(latestPayment.paymentDate)}</td>
          </tr>

          <tr>
            <td>Payment Mode</td>
            <td>${escapeHTML(latestPayment.paymentMode)}</td>
          </tr>

          <tr>
            <td>Total Paid</td>
            <td>${money(record.paidAmount)}</td>
          </tr>

          <tr>
            <td>Remaining Balance</td>
            <td>${money(pending)}</td>
          </tr>
        </table>

        <div class="footer">
          <p>Thank you!</p>
          <p>Authorized Signature</p>
        </div>

        <button onclick="window.print()">Print Receipt</button>

      </div>
    </body>
    </html>
  `);

  receiptWindow.document.close();
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

feesSearch.addEventListener("input", () => {
  renderFees(feesSearch.value);
});

document.getElementById("paymentDate").value =
  new Date().toISOString().split("T")[0];

loadStudents();
renderFees();
