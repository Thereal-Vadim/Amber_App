export const MAX_PDF_BYTES = 700 * 1024;

export function fileToPdfDataUrl(file: File): Promise<string> {
  if (file.size > MAX_PDF_BYTES) {
    return Promise.reject(new Error("Файл больше 700 КБ — уменьшите размер PDF для синхронизации между устройствами"));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Не удалось прочитать PDF"));
    reader.readAsDataURL(file);
  });
}
