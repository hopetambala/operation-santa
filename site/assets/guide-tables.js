// On phones, repeat the column labels beside each value in a wide reference table.
// Keep the original column headers for screen readers and for printing.
document.querySelectorAll(".main-content table").forEach((table) => {
  const headers = table.tHead?.rows[0]?.cells;
  if (!headers || headers.length < 3) return;
  for (const row of table.tBodies[0].rows) {
    for (const cell of row.cells) {
      const label = document.createElement("span");
      label.className = "column-label";
      label.setAttribute("aria-hidden", "true");
      label.textContent = headers[cell.cellIndex].textContent.trim();
      cell.prepend(label);
    }
  }
  table.classList.add("stack-on-phone");
});
