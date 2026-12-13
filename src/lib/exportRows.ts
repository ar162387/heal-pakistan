export function exportRows(name: string, rows: string[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          const text = value ?? "";
          const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
          return '"' + safe.replace(/"/g, '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  link.download = name + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
