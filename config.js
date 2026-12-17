'use strict';

// Cấu hình cá nhân hóa cho thiệp Giáng sinh của Nguyệt (Nhỏ).
// Operator có thể sửa trực tiếp lời chúc, lá thư hoặc thêm ảnh kỷ niệm tại đây.
window.CARD_CONFIG = {
  recipientName: 'Nguyệt',
  recipientNickname: 'Nhỏ',
  senderName: 'Hù',

  pageTitle: 'Merry Christmas, Nguyệt ❄',
  dedication: 'Gửi em · Nguyệt (Nhỏ)',

  intro: {
    eyebrow: 'Giáng sinh 2026',
    title: 'Gửi em, Nguyệt',
    subtitle: 'Có một món quà nhỏ từ anh đang chờ em mở',
    buttonLabel: 'Chạm để mở quà',
    soundHint: 'Mở âm thanh để nghe nhạc hộp nhé'
  },

  loveCounter: {
    startDate: '2024-04-04',
    displayStartDate: '04.04.2024',
    inclusiveDayCount: true, // Tính cả ngày bắt đầu (kiểu Been Love Memory)
    timezoneOffsetMinutes: 420 // Giờ Việt Nam (UTC+7)
  },

  // Phương án 1: Nhật ký mùa đông đồng bộ timeline animation 0s -> 13s
  story: {
    title: 'Nhật ký mùa đông',
    beats: [
      [0, '04.04.2024 — ngày anh và em bắt đầu'],
      [0, 'Thêm một mùa đông nữa bên nhau'],
      [0, ''],
      [0.03, 'Hộp quà nhỏ giữa đêm tuyết mở ra...'],
      [0.85, 'Ánh sáng xanh băng khẽ xoay vòng'],
      [2.01, 'Hàng vạn hạt tuyết tan vào màn đêm'],
      [3.66, 'Rồi lặng lẽ hội tụ lại'],
      [4.36, ''],
      [4.72, 'Kết thành cây thông dành riêng cho em'],
      [7.05, ''],
      [7.50, 'Một dải băng lấp lánh quấn quanh tán tuyết'],
      [9.62, 'Và một trái tim pha lê sáng trên đỉnh'],
      [10.88, 'Chúc em một mùa Giáng sinh thật ấm áp'],
      [12.45, 'Thương em nhiều — từ anh, Hù ❄']
    ]
  },

  letter: {
    buttonLabel: 'Mở lá thư nhỏ',
    badge: 'Giáng sinh 2026',
    salutation: 'Gửi em,',
    paragraphs: [
      'Vậy là anh và em lại đón thêm một mùa Giáng sinh nữa bên nhau rồi. Từ ngày 04/04/2024 đến hôm nay đã đi cùng nhau gần chạm mốc 1.000 ngày — thời gian trôi nhanh thật, nhưng cũng đủ dài để có em ở bên trở thành điều bình yên và quen thuộc nhất trong cuộc sống của anh.',
      'Cảm ơn em vì suốt chặng đường vừa qua đã luôn dịu dàng, kiên nhẫn và ở cạnh anh qua đủ mọi ngày nắng lẫn ngày mưa. Đôi lúc anh vẫn còn vụng về hay bận rộn, nhưng chỉ cần thấy em cười là mọi mệt mỏi đều nhẹ đi hết.',
      'Giáng sinh này anh làm tặng em một cây thông tuyết nhỏ ở đây — chẳng lớn lao gì, chỉ mong lúc mở ra em sẽ thấy thật ấm áp. Chúc em luôn khỏe mạnh, bình an, lúc nào cũng vui vẻ và tiếp tục nắm tay anh đi qua thật nhiều mùa Giáng sinh nữa nhé.'
    ],
    closing: 'Giáng sinh an lành nhé, em. Thương em nhiều lắm! ❄',
    signature: '— Anh, Hù',
    closeLabel: 'Gấp thư lại'
  },

  // Chờ ảnh kỷ niệm đợt sau: thả ảnh vào thư mục assets/photos/ rồi khai báo tại đây.
  // Ví dụ: { src: 'assets/photos/01.jpg', caption: 'Chuyến đi đầu tiên', date: '04/2024' }
  photos: []
};
