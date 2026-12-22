// One place for the "file too big" wording shown in the admin before a file is sent.
// The limits mirror what the server accepts (see MediaService / MediaLibraryController).
export const MB = 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const formatMb = (bytes) => `${(bytes / MB).toFixed(1)} MB`;

/** Returns a Thai message when the picture cannot be uploaded, or '' when it is fine. */
export function imageProblem(file, maxMb) {
  if (!file) return '';
  if (!IMAGE_TYPES.includes(file.type)) return 'รองรับเฉพาะไฟล์ภาพ JPG, PNG หรือ WebP';
  if (file.size < 1) return 'ไฟล์ว่างเปล่า กรุณาเลือกไฟล์ใหม่';
  if (file.size > maxMb * MB) {
    return `ไฟล์มีขนาด ${formatMb(file.size)} ใหญ่เกินกำหนด ต้องไม่เกิน ${maxMb} MB กรุณาลดขนาดรูปแล้วลองใหม่`;
  }
  return '';
}
