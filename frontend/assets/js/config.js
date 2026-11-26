/* Cấu hình IMMORTAL ACADEMY (tiền sảnh).
   Địa chỉ API đến từ runtime-config.js (sinh khi build từ VITE_API_BASE_URL).
   Tuyệt đối không đặt khoá bí mật hoặc thông tin kết nối cơ sở dữ liệu ở bất kỳ tệp frontend nào. */
window.IA = window.IA || {};

IA.config = {
  appName: 'IMMORTAL ACADEMY',
  appSub: 'Học Viện Bất Tử',
  storageKeys: {
    sound: 'ia.sound.v1',
    views: 'ia.admin.views.v1',
    activity: 'ia.activity.v1'
  }
};
