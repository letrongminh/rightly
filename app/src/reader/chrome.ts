/** Chuỗi khởi động chạy trước khi vẽ: áp chế độ sáng/tối đã chọn (DESIGN §3). */
export const THEME_INIT_SCRIPT =
  "(function(){try{var t=localStorage.getItem('rightly-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();";
