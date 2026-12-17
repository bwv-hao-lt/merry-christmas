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

  // Cột bên trái: lời nhắn ngắn đồng bộ nhịp mở quà -> dựng cây thông -> hiện lời chúc
  story: {
    title: 'Gửi em · Noel 2026',
    beats: [
      [0, '04.04.2024 → Noel 2026'],
      [0, 'Lại thêm một mùa lạnh nữa có em.'],
      [0, ''],
      [0.15, 'Không có tuyết thật ngoài kia,'],
      [1.40, 'nên anh tự dựng tạm một cây ở đây.'],
      [3.50, ''],
      [3.65, 'Đợi xíu nhé...'],
      [5.35, 'xong rồi đó.'],
      [7.00, ''],
      [7.15, 'Năm nay có lúc anh bận,'],
      [8.15, 'có lúc cũng hơi vụng về,'],
      [9.20, 'nhưng cảm ơn em vẫn ở cạnh anh.'],
      [11.30, ''],
      [11.45, 'Giáng sinh vui vẻ nhé, em.'],
      [12.60, '— Anh, Hù ❄']
    ]
  },

  letter: {
    buttonLabel: 'Mở lá thư nhỏ',
    badge: 'Giáng sinh 2026',
    salutation: 'Gửi em,',
    paragraphs: [
      'Vậy là từ 04/04/2024 tới giờ anh với em đã đi cùng nhau qua thêm một mùa Giáng sinh nữa rồi. Nghĩ lại thấy thời gian trôi nhanh thật — mới đó mà có em bên cạnh đã thành thói quen mỗi ngày của anh lúc nào không hay.',
      'Cảm ơn em vì thời gian qua vẫn luôn chịu khó hiểu và nhường anh nhiều thứ. Anh biết có nhiều lúc mình hơi bận, hơi ít nói hoặc làm em bực mình, nhưng mấy chuyện nhỏ nhặt mỗi ngày có em vẫn là thứ làm anh thấy dễ chịu nhất.',
      'Noel năm nay không có gì cầu kỳ, anh tự làm cái thiệp nhỏ này gửi em xem cho vui. Chúc em luôn khỏe, ăn ngon ngủ kỹ, bớt suy nghĩ lung tung cho đỡ mệt, và cứ ở cạnh anh lâu lâu như bây giờ nhé.'
    ],
    closing: 'Giáng sinh vui vẻ nhé, em. Thương em nhiều ❄',
    signature: '— Anh, Hù',
    closeLabel: 'Gấp thư lại'
  },

  // Chờ ảnh kỷ niệm đợt sau: thả ảnh vào thư mục assets/photos/ rồi khai báo tại đây.
  // Ví dụ: { src: 'assets/photos/01.jpg', caption: 'Chuyến đi đầu tiên', date: '04/2024' }
  photos: []
};
