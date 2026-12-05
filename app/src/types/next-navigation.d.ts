/**
 * Next 16 không có `exports` map; `next/navigation.d.ts` lại re-export đường dẫn
 * nội bộ không kèm phần mở rộng nên `moduleResolution: nodenext` của app không
 * đọc được. App đọc chỉ dùng `notFound()`; khai báo đúng phần đó, không tự bịa
 * thêm API khác của Next.
 */
declare module 'next/navigation' {
  export function notFound(): never;
}
