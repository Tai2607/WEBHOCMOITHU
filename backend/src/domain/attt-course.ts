import type { CourseSeed } from './lessons-seed';

export const ATTT_COURSE: CourseSeed = {
  title: 'Nhập Môn An Toàn & Bảo Mật Thông Tin',
  description:
    'Giáo trình Bộ môn Mạng và An toàn thông tin (ThS Phạm Thanh Bình — Khoa CNTT, ĐH Thủy Lợi): 5 chương từ bộ ba CIA, mật mã đối xứng (cổ điển, Feistel, DES, AES), mật mã khoá công khai (RSA, Hash/SHA, MAC, chữ ký số, giao thức chứng thực) đến an ninh mạng (PKI/X.509, SSL, SET) và an ninh hệ thống.',
  status: 'published',
  lessons: [
    {
      slug: 'attt-1-1',
      han: '密',
      title: 'Bài 1.1 — Các mối đe doạ & Bộ ba CIA',
      category: 'Chương 1 · Tổng quan',
      minutes: 25,
      exp: 180,
      tier: 1,
      description: 'Tổng quan môn học, 3 mục tiêu bảo mật cốt lõi (Bí mật, Toàn vẹn, Sẵn sàng) và các mối đe doạ tương ứng.',
      content: `## Tổng quan môn học
- **Giảng viên:** ThS Phạm Thanh Bình — Bộ môn Mạng và An toàn thông tin, Khoa CNTT.
- **Giáo trình chính:** *Khoa học mật mã và An ninh mạng máy tính*.
- **Nội dung 5 chương:** Giới thiệu chung · Mật mã đối xứng · Mật mã khoá công khai và ứng dụng · Các ứng dụng trong an ninh mạng · An ninh hệ thống.
- **Đánh giá:** Điểm quá trình **50%** (1 bài kiểm tra giữa kì + chấm bài tập + điểm chuyên cần) và Thi cuối kì **50%**.

## Mục tiêu an toàn thông tin & Mối đe doạ (Bộ ba CIA)

| Mục tiêu | Mối đe doạ tương ứng |
|---|---|
| **Sự bí mật của dữ liệu** (Confidentiality) | Lộ bí mật |
| **Sự toàn vẹn của dữ liệu** (Integrity) | Sai lệch, mất mát dữ liệu |
| **Sự sẵn sàng của hệ thống** (Availability) | Từ chối dịch vụ (DoS) |

### 1. Sự bí mật của dữ liệu
- Dữ liệu thường chỉ phục vụ cho một số người cụ thể.
- Những người không đủ thẩm quyền sẽ **không được phép truy nhập** và **không thể đọc** được dữ liệu.

### 2. Sự toàn vẹn của dữ liệu
- Những người dùng không đủ thẩm quyền sẽ **không thể sửa đổi** được dữ liệu.
- Sửa đổi dữ liệu không chỉ là thay đổi hay xoá nội dung, mà còn bao gồm **di chuyển dữ liệu** và **thêm vào các dữ liệu giả**.

### 3. Sự sẵn sàng của hệ thống
- Hệ thống luôn sẵn sàng hoạt động, không ai ngoài quản trị viên (admin) có thể làm hệ thống ngừng hoạt động.
- **DoS (Denial of Service — Từ chối dịch vụ)** là hình thức tấn công nhằm đe doạ sự sẵn sàng của hệ thống.`
    },
    {
      slug: 'attt-1-2',
      han: '侵',
      title: 'Bài 1.2 — Những kẻ xâm nhập',
      category: 'Chương 1 · Tổng quan',
      minutes: 20,
      exp: 150,
      tier: 1,
      description: 'Nhận diện 5 nhóm đối tượng xâm nhập để thiết kế giải pháp và phân bổ công sức bảo mật phù hợp.',
      content: `## Nguyên tắc thiết kế hệ thống phòng thủ
- Khi thiết kế một hệ thống để chống lại những kẻ xâm nhập, điều quan trọng hàng đầu là phải **hiểu rõ loại đối thủ** mà ta muốn chống lại.
- **Công sức và chi phí** bỏ ra để thực hiện bảo mật phụ thuộc trực tiếp vào đối tượng xâm nhập mục tiêu.

## Một số đối tượng xâm nhập điển hình
1. **Người dùng tò mò, không có chuyên môn:** Thích đọc trộm dữ liệu của người khác.
2. **Chuyên gia kỹ thuật muốn thử thách bản thân:** Sinh viên, lập trình viên hệ thống, người vận hành hệ thống...
3. **Kẻ tấn công vì tiền:** Ví dụ nhân viên hoặc lập trình viên của ngân hàng lợi dụng quyền hạn/kỹ năng để trục lợi.
4. **Gián điệp:** Do thám thông tin thương mại hoặc quân sự.
5. **Virus máy tính:** Mã độc tự động xâm nhập và phá hoại hệ thống.`
    },
    {
      slug: 'attt-1-3',
      han: '災',
      title: 'Bài 1.3 — Mất dữ liệu do sự cố & Giải pháp tổng thể',
      category: 'Chương 1 · Tổng quan',
      minutes: 18,
      exp: 140,
      tier: 1,
      description: 'Các nguyên nhân gây mất mát dữ liệu ngoài tấn công chủ đích và yêu cầu về giải pháp bảo mật tổng thể.',
      content: `## Các nguyên nhân gây mất dữ liệu do sự cố
- **Tai nạn ngẫu nhiên:** Hoả hoạn, lũ lụt, động đất, chiến tranh, bạo loạn...
- **Phần cứng hoặc phần mềm bị lỗi:** Hỏng ổ cứng, lỗi hệ điều hành, lỗi ứng dụng gây mất/hỏng dữ liệu.
- **Lỗi do con người:** Nhập (entry) dữ liệu không chính xác, lắp nhầm băng hoặc đĩa, chạy nhầm chương trình, làm mất đĩa hoặc băng lưu trữ...

## Kết luận Chương 1
> **Cần có một giải pháp tổng thể (gồm cả chiến lược và kỹ thuật) để đảm bảo an toàn cho toàn bộ hệ thống.**`
    },
    {
      slug: 'attt-2-1',
      han: '鑰',
      title: 'Bài 2.1 — Những vấn đề cơ bản của mật mã',
      category: 'Chương 2 · Mật mã đối xứng',
      minutes: 25,
      exp: 200,
      tier: 2,
      description: 'Khái niệm Plaintext, Ciphertext, Key, sơ đồ mã hoá/giải mã và phân biệt mật mã đối xứng với bất đối xứng.',
      content: `## Vai trò của mật mã
- Là công cụ cơ bản để bảo vệ **sự bí mật** và **tính toàn vẹn** của dữ liệu.
- Biến đổi dữ liệu từ dạng ban đầu sang dạng khó đọc hơn nhằm bảo vệ bí mật.
- Một số kỹ thuật mật mã giúp **chứng minh nguồn gốc** và tính toàn vẹn của dữ liệu.
- Được ứng dụng rộng rãi trong các **giao thức mạng** để bảo vệ dữ liệu khi lưu thông.

## Các khái niệm cốt lõi
- **Bản rõ (Plaintext — P):** Chuỗi dữ liệu ban đầu.
- **Bản mã (Ciphertext — C):** Chuỗi dữ liệu sau khi mã hoá.
- **Khoá (Key — K):** Tham số bí mật dùng để mã hoá và giải mã (muốn khôi phục bản rõ cần biết \`K\`).
- **Thuật toán mã hoá (E):** Cách thức biến bản rõ thành bản mã.
- **Thuật toán giải mã (D):** Cách thức biến bản mã trở về bản rõ.

## Sơ đồ & Công thức mã hoá — giải mã
\`\`\`
Plaintext (P) ──► [ E (K_E) ] ──► Ciphertext (C) ──► [ D (K_D) ] ──► Plaintext (P)

Mã hoá:   C = E(P, K_E)
Giải mã:  P = D(C, K_D)
\`\`\`
- Nếu **\`K_D = K_E\`** (khoá giải mã và khoá mã hoá giống nhau): gọi là **mật mã đối xứng** — khoá này bắt buộc phải được giữ bí mật.
- Nếu **\`K_D ≠ K_E\`**: gọi là **mật mã bất đối xứng** (mật mã khoá công khai).

## Bài tập thực hành (Mã Caesar)
1. **Bài tập 1:** Lập trình nhập một chuỗi kí tự từ bàn phím, cộng mỗi phần tử của chuỗi với \`3\`, in chuỗi mới ra màn hình. Viết chương trình khôi phục lại chuỗi ban đầu.
2. **Bài tập 2:** Tổng quát hoá với khoá \`K\` là số nguyên nhập từ bàn phím (cộng mỗi phần tử với \`K\`) và khôi phục lại chuỗi ban đầu.`
    },
    {
      slug: 'attt-2-2a',
      han: '替',
      title: 'Bài 2.2a — Mật mã thay thế: Playfair & Hill',
      category: 'Chương 2 · Mật mã đối xứng',
      minutes: 40,
      exp: 300,
      tier: 2,
      description: 'Kỹ thuật thay thế đơn/đa kí tự: ma trận 5×5 Playfair và đại số ma trận modulo 26 trong mật mã Hill.',
      content: `## Phân loại kỹ thuật thay thế
- Thay thế mỗi kí tự (hoặc nhóm kí tự) trong bản rõ bằng kí tự khác: **Caesar, Affine, Monoalphabetic, Polyalphabetic**.
- **Mã hoá đa kí tự tiêu biểu:** Mật mã **Playfair** và Mật mã **Hill**.

## 1. Mật mã Playfair (Charles Wheatstone, 1854)
Được sử dụng rộng rãi trong quân đội Anh, Mỹ và Đồng minh trong Thế chiến II. Thay thế từng **cặp 2 kí tự** dựa trên **ma trận khoá 5×5** (gộp \`I\` và \`J\` làm một ô).

### Cách lập ma trận khoá (ví dụ từ khoá \`monarchy\`)
Viết từng kí tự của khoá từ trái sang phải, trên xuống dưới (bỏ kí tự trùng), sau đó điền các chữ cái còn lại theo thứ tự bảng chữ cái:
\`\`\`
M   O   N   A   R
C   H   Y   B   D
E   F   G  I/J  K
L   P   Q   S   T
U   V   W   X   Z
\`\`\`

### Quy tắc mã hoá từng cặp kí tự
- **Tách kí tự trùng:** Nếu 2 kí tự giống nhau trong cùng cặp thì chèn kí tự đại diện \`x\`. Ví dụ: \`balloon\` → \`ba lx lo on\`.
- **Khác hàng, khác cột:** Mỗi kí tự đổi thành kí tự **cùng hàng với nó và cùng cột với kí tự kia** (hình chữ nhật). Ví dụ: \`HS → BP\`.
- **Cùng hàng:** Thay bằng kí tự **bên phải** (cột cuối vòng về cột đầu). Ví dụ: \`AR → RM\`.
- **Cùng cột:** Thay bằng kí tự **ngay bên dưới** (hàng cuối vòng về hàng đầu). Ví dụ: \`MU → CM\`.
- **Nhận xét:** Không gian khoá lớn nên khó brute-force; che giấu được một phần tần suất chữ cái đơn nhờ mã hoá theo cặp.

## 2. Mật mã Hill (Lester Hill, 1929)
Thay thế từng nhóm \`m\` kí tự bản rõ bằng \`m\` kí tự bản mã qua hệ \`m\` phương trình tuyến tính trên \`Z_26\`:
\`\`\`
Mã hoá:   C = K · P mod 26
Giải mã:  P = K⁻¹ · C mod 26   (với K · K⁻¹ = K⁻¹ · K = I mod 26)
\`\`\`

### Ví dụ với \`m = 3\`
\`\`\`
      (17  17   5)            ( 4   9  15)
K  =  (21  18  21)     K⁻¹ =  (15  17   6)
      ( 2   2  19)            (24   0  17)

Kiểm chứng: K · K⁻¹ = (443 442 442; 858 495 780; 494 52 365) mod 26 = I
\`\`\`
- **Nhận xét:** Ma trận \`K\` càng lớn càng an toàn; che giấu hoàn toàn tần suất kí tự đơn; mạnh trước tấn công chỉ biết bản mã (ciphertext-only), **nhưng dễ bị bẻ gãy bởi tấn công biết bản rõ (known-plaintext)** vì giải được ma trận \`K\` từ các cặp \`P - C\`.

## Bài tập
1. Chọn một từ khoá bất kì, dựng ma trận 5×5 Playfair, mã hoá và giải mã bằng tay; sau đó lập trình hoàn chỉnh.
2. Mã hoá bản rõ \`"paymoremoney"\` bằng ma trận \`K\` ở trên theo thuật toán Hill, rồi nhân với \`K⁻¹\` để giải mã và kiểm chứng.`
    },
    {
      slug: 'attt-2-2b',
      han: '變',
      title: 'Bài 2.2b — Mật mã Vigenère & Mật mã Vernam (XOR)',
      category: 'Chương 2 · Mật mã đối xứng',
      minutes: 40,
      exp: 310,
      tier: 3,
      description: 'Mật mã đa bảng Vigenère trên Z_26 và mật mã nhị phân Vernam dùng phép XOR cùng các phép toán bit trong C.',
      content: `## 1. Mật mã Polyalphabetic & Vigenère
- **Monoalphabetic** chỉ dùng 1 bảng mã cố định nên làm lộ tần suất chữ cái.
- **Polyalphabetic** dùng nhiều bảng mã khác nhau (một kí tự bản rõ có thể biến thành nhiều kí tự bản mã khác nhau tuỳ vị trí khoá).

### Công thức Vigenère (khoá \`K = (k_1, k_2, ..., k_m) ∈ Z_26\`)
\`\`\`
Mã hoá:   C_i = (P_i + k_i) mod 26
Giải mã:  P_i = (C_i - k_i) mod 26
\`\`\`

### Ví dụ giải mẫu
- Khoá \`K = CIPHER\` → \`(2, 8, 15, 7, 4, 17)\` (\`m = 6\`).
- Plaintext: \`WEWILL / MEETAT / MIDNIG / HT\`
\`\`\`
Plaintext số:  22  4 22  8 11 11 | 12  4  4 19  0 19 | 12  8  3 13  8  6 |  7 19
Khoá K:         2  8 15  7  4 17 |  2  8 15  7  4 17 |  2  8 15  7  4 17 |  2  8
────────────────────────────────────────────────────────────────────────────────
Tổng mod 26:   24 12 11 15 15  2 | 14 12 19  0  4 10 | 14 16 18 20 12 23 |  9  1
Ciphertext:    YMLPPCOMTAEKOQSUMXJB
\`\`\`
- **Nhận xét:** Nếu \`k_1 = k_2 = ... = k_m\` thì Vigenère trở thành Caesar tổng quát. Tuy che giấu tần suất tốt hơn Playfair nhưng Vigenère **vẫn có thể bị phân tích** nếu khoá lặp chu kỳ → Giải pháp là chuyển sang hệ **nhị phân**.

## 2. Mật mã Vernam (Gilbert Vernam, AT&T — 1918)
Làm việc trực tiếp trên **chuỗi bit nhị phân** bằng phép **XOR (\`⊕\`)**:
\`\`\`
Mã hoá:   c_i = p_i ⊕ k_i
Giải mã:  p_i = c_i ⊕ k_i
\`\`\`

### Ví dụ nhị phân
\`\`\`
Plaintext  = 0001 0110 ...
Khoá K     = 0000 1101 ...
──────────────────────────
Ciphertext = 0001 1011 ...   (XOR lại với K thu đúng 0001 0110 ...)
\`\`\`
- **Nhận xét:** Với khoá \`K\` đủ dài và thực sự ngẫu nhiên, thống kê ngôn ngữ bị che giấu hoàn toàn (tiền đề cho mật mã hiện đại). Nếu \`K\` ngắn và lặp lại sẽ giảm tính ngẫu nhiên; nhược điểm là sinh và phân phối khoá dài thực sự ngẫu nhiên tốn nhiều công sức.

### Bảng phép toán thao tác bit trong C

| Phép toán | Toán tử trong C | Ví dụ |
|---|---|---|
| AND | \`&\` | \`a & b\` |
| OR | \`|\` | \`a | b\` |
| XOR | \`^\` | \`a ^ b\` |
| NOT | \`~\` | \`~a\` |
| Dịch trái | \`<<\` | \`a << 4\` |
| Dịch phải | \`>>\` | \`a >> 4\` |

## Bài tập
1. Lập trình mã hoá & giải mã **Vigenère** với chuỗi plaintext và khoá \`K\` nhập từ bàn phím.
2. **Làm bằng tay (Vernam):** Mã hoá & giải mã chuỗi \`"HA NOI"\` (theo mã ASCII nhị phân) với khoá 16-bit \`K = 10010011 01011110\`.
3. **BTVN:** Nhập khoá \`K\` 8-bit (rồi mở rộng thành chuỗi kí tự bất kỳ), mã hoá/giải mã bằng phép XOR theo Vernam và phân tích ưu nhược điểm.`
    },
    {
      slug: 'attt-2-2c',
      han: '移',
      title: 'Bài 2.2c — Kỹ thuật chuyển dịch & hoán vị',
      category: 'Chương 2 · Mật mã đối xứng',
      minutes: 28,
      exp: 220,
      tier: 3,
      description: 'Hoán đổi vị trí kí tự trong plaintext: kỹ thuật Rail-Fence và hoán vị cột theo khoá.',
      content: `## Nguyên lý kỹ thuật chuyển dịch — hoán vị
Thay vì đổi kí tự này sang kí tự khác, mật mã hoán vị **hoán đổi vị trí các kí tự** trong bản rõ để tạo thành bản mã.

## 1. Kỹ thuật Rail-Fence (hàng rào)
Viết bản rõ dịch xuống tuần tự theo các **đường chéo**, sau đó đọc trình tự theo **từng hàng**.

### Ví dụ: \`"meet me after the toga party"\` (2 hàng)
\`\`\`
Hàng 1:  m   e   m   a   t   r   h   t   g   p   r   y
Hàng 2:    e   t   e   f   e   t   e   o   a   a   t

Ciphertext: MEMATRHTGPRYETEFETEOAAT
\`\`\`

## 2. Hoán vị cột theo khoá
Viết bản rõ vào hình chữ nhật theo **từng hàng**, rồi đọc ra theo **từng cột theo thứ tự được quy định bởi khoá**.

### Ví dụ: \`"attack postponed until two am"\` với \`Key = 4 3 1 2 5 6 7\`
\`\`\`
Key:   4  3  1  2  5  6  7
       a  t  t  a  c  k  p
       o  s  t  p  o  n  e
       d  u  n  t  i  l  t
       w  o  a  m  x  y  z   (đệm x, y, z cho đủ hàng)

Đọc theo cột 1→7: TTNA APTM TSUO AODW COIX KNLY PETZ
Ciphertext:       TTNAAPTMTSUOAODWCOIXKNLYPETZ
\`\`\`

## Nhận xét
- Mật mã hoán vị thuần tuý rất dễ nhận ra vì **giữ nguyên tần suất xuất hiện của từng kí tự đơn** (chỉ thay đổi tần suất cặp/nhóm kí tự).
- Để tăng độ phức tạp, người ta **hoán vị nhiều lần** hoặc **kết hợp với các thuật toán thay thế**.

## Bài tập & Lưu ý kiểm tra giữa kì
1. Lập trình mã hoá & giải mã bằng **Rail-Fence**.
2. Nhập chuỗi plaintext (≤ 25 kí tự), xếp vào **ma trận 5×5** theo từng hàng, đọc theo từng cột để tạo ciphertext rồi lập trình giải mã.
3. **Định dạng kiểm tra giữa kì (1 tiết, viết giấy):** Câu 1 mã hoá/giải mã bằng tay; Câu 2 viết chương trình mã hoá và giải mã theo một thuật toán cổ điển.`
    },
    {
      slug: 'attt-2-3',
      han: '塊',
      title: 'Bài 2.3 — Mật mã khối, Cấu trúc Feistel & Chuẩn DES',
      category: 'Chương 2 · Mật mã đối xứng',
      minutes: 45,
      exp: 360,
      tier: 3,
      description: 'Mật mã luồng vs mật mã khối, nguyên lý xáo trộn & khuếch tán Feistel, bảng brute-force và chuẩn DES 64-bit/56-bit.',
      content: `## Mật mã luồng & Mật mã khối
- **Mật mã luồng (Stream cipher):** Mã hoá lần lượt từng bit hoặc từng byte của luồng dữ liệu.
- **Mật mã khối (Block cipher):** Mã hoá mỗi lần cả một khối plaintext (thường **64 bit** hoặc **128 bit**) và xuất ra khối ciphertext cùng độ dài.

## Mật mã khối Feistel
Cơ sở của nhiều mật mã khối hiện đại, kết hợp lặp lại nhiều vòng hai nguyên lý:
- **Thay thế → Xáo trộn (Confusion):** Làm phức tạp mối quan hệ thống kê giữa ciphertext và khoá, ngăn nỗ lực tìm khoá.
- **Hoán vị → Khuếch tán (Diffusion):** Pha loãng cấu trúc thống kê của plaintext ra phạm vi rộng hơn.

### Cấu trúc mỗi vòng (\`m = 2w\` bit, chia hai nửa \`L_0, R_0\`, lặp \`n\` vòng)
\`\`\`
Mã hoá (vòng i = 1..n):
  R_i = L_{i-1} ⊕ F(R_{i-1}, K_i)
  L_i = R_{i-1}

Giải mã (đi ngược từ vòng n về 1):
  L_{i-1} = R_i ⊕ F(L_i, K_i)
  R_{i-1} = L_i
\`\`\`

## Tham số thiết kế & Thời gian dò tìm brute-force
- **Kích thước khối (\`m\`):** Thường 64 hoặc 128 bit (lớn hơn an toàn hơn nhưng chậm hơn).
- **Kích thước khoá (\`k\`):** DES dùng 56 bit (đã không còn an toàn); ngày nay phổ biến ≥ 128 bit.
- **Số vòng (\`n\`):** Thường 16 vòng; **thuật toán sinh khoá con** và **hàm \`F\`** càng phức tạp càng khó phá mã.

| Kích thước khoá (bit) | Số khoá tối đa | Máy 1 phép giải mã / µs | Máy 10⁶ phép giải mã / µs |
|---|---|---|---|
| 32 | 2³² ≈ 4,3 × 10⁹ | 35,8 phút | 2,15 mili giây |
| 56 (DES) | 2⁵⁶ ≈ 7,2 × 10¹⁶ | 1142 năm | **10,01 giờ** |
| 128 (AES-128) | 2¹²⁸ ≈ 3,4 × 10³⁸ | 5,4 × 10²⁴ năm | 5,4 × 10¹⁸ năm |
| 168 | 2¹⁶⁸ ≈ 3,7 × 10⁵⁰ | 5,9 × 10³⁶ năm | 5,9 × 10³⁰ năm |
| 26 kí tự (hoán vị) | 26! ≈ 4 × 10²⁶ | 6,4 × 10¹² năm | 6,4 × 10⁶ năm |

## Chuẩn mã hoá dữ liệu DES (Data Encryption Standard)
- Thông qua năm **1977** bởi NBS (Hoa Kỳ); dùng rộng rãi hơn 20 năm cho đến khi bị phá bằng **brute-force năm 1998**.
- Dựa trên cấu trúc **Feistel**: khối \`m = 64\` bit, khoá hiệu dụng \`k = 56\` bit (từ 64 bit ban đầu qua *Hoán vị lựa chọn 1*).
- Quy trình: **Hoán vị ban đầu (IP)** → **16 vòng Feistel** (mỗi vòng dịch quay trái khoá 56 bit rồi qua *Hoán vị lựa chọn 2* sinh khoá con \`K_i\` 48 bit) → **Tráo đổi 32 bit** → **Hoán vị ban đầu nghịch đảo (IP⁻¹)** → 64 bit ciphertext.

## Bài tập mô phỏng Feistel 2 vòng
1. Nhập khối plaintext \`m = 2w = 16\` bit và khoá \`K\` dài \`8\` bit. Khoá con \`K_i\` sinh bằng cách dịch trái \`K\` đúng \`i\` lần; hàm \`F(R_{i-1}, K_i) = R_{i-1} + K_i\`. In ciphertext.
2. Mở rộng cho chuỗi plaintext bất kỳ (chia thành các khối 16 bit).
3. Lập trình giải mã chuỗi ciphertext thu được ở bài 2 bằng công thức giải mã ngược.`
    },
    {
      slug: 'attt-2-4',
      han: '盾',
      title: 'Bài 2.4 — Chuẩn mã hoá cải tiến AES',
      category: 'Chương 2 · Mật mã đối xứng',
      minutes: 35,
      exp: 300,
      tier: 3,
      description: 'Chuẩn AES (NIST 2001): bảng tham số 128/192/256-bit, 4 phép biến đổi mỗi vòng và ưu điểm vượt trội.',
      content: `## Giới thiệu AES (Advanced Encryption Standard)
- Ban hành bởi **NIST** năm **2001** nhằm thay thế DES trong các ứng dụng thương mại.
- Là mật mã khối với kích thước khối cố định **128 bit** và độ dài khoá **128, 192 hoặc 256 bit**.

## Bảng tham số của AES

| Tham số | AES-128 | AES-192 | AES-256 |
|---|---|---|---|
| Kích thước khoá (word/byte/bit) | 4 / 16 / 128 | 6 / 24 / 192 | 8 / 32 / 256 |
| Kích thước khối plaintext (word/byte/bit) | 4 / 16 / 128 | 4 / 16 / 128 | 4 / 16 / 128 |
| **Số vòng** | **10** | **12** | **14** |
| Kích thước khoá mỗi vòng (word/byte/bit) | 4 / 16 / 128 | 4 / 16 / 128 | 4 / 16 / 128 |
| Kích thước khoá mở rộng (word/byte) | 44 / 176 | 52 / 208 | 60 / 240 |

## Cấu trúc mỗi vòng của AES
AES **không** mang cấu trúc Feistel. Mở đầu bằng bước *Thêm khoá vòng*, sau đó mỗi vòng chuẩn thực hiện **4 hàm phân biệt** (vòng cuối bỏ bước *Trộn cột*):
1. **Thay thế byte (SubBytes):** Phép thay thế từng byte cho khối.
2. **Dịch chuyển hàng (ShiftRows):** Phép hoán vị đơn giản dịch các hàng.
3. **Trộn cột (MixColumns):** Phép thay thế sử dụng các phép số học trên **trường hữu hạn**.
4. **Thêm khoá vòng (AddRoundKey):** Phép **XOR bit** đơn giản giữa khối hiện tại với một phần khoá mở rộng (\`w[4i..4i+3]\`).

*Quá trình giải mã* thực hiện các phép biến đổi nghịch đảo (Đảo dịch chuyển hàng, Đảo thay thế byte, Thêm khoá vòng, Đảo trộn cột) theo thứ tự khoá ngược từ vòng cuối về vòng đầu.

## Các đặc trưng nổi bật của AES
- Có khả năng chống lại tất cả các cuộc tấn công đã biết.
- Đảm bảo tốc độ thực hiện cao trên nhiều nền tảng kiến trúc (phần cứng & phần mềm).
- Thiết kế gọn gàng, đơn giản.`
    },
    {
      slug: 'attt-3-1',
      han: '公',
      title: 'Bài 3.1 — Giới thiệu Mật mã khoá công khai',
      category: 'Chương 3 · Khoá công khai & Hash',
      minutes: 30,
      exp: 260,
      tier: 4,
      description: 'Cuộc cách mạng Diffie-Hellman (1976), hai ứng dụng bảo mật & xác thực, hàm một chiều và hàm cửa lật một chiều.',
      content: `## Ra đời & Điểm khác biệt cốt lõi
- Ý tưởng khoá công khai do **Diffie và Hellman** đề xuất năm **1976**, tạo nên cuộc cách mạng trong ngành mật mã.
- **Mật mã đối xứng:** Dùng chung 1 khoá, dựa chủ yếu trên phép **thay thế và hoán vị**.
- **Mật mã khoá công khai (bất đối xứng):** Dùng **2 khoá riêng biệt** \`(K_1, K_2)\` cho mã hoá và giải mã, dựa chủ yếu trên **các hàm toán học**. Mở ra ứng dụng mới trong bảo mật, phân phối khoá và xác thực.

## Hai ứng dụng cơ bản của cặp khoá \`(K_1 công khai, K_2 bí mật)\`

### 1. Ứng dụng trong Bảo mật (Confidentiality)
- Người nhận (ví dụ Alice) công bố **khoá công khai \`K_1\`** trong danh bạ và giữ bí mật **khoá riêng \`K_2\`**.
- Người gửi dùng **\`K_1\` của Alice** để mã hoá thông điệp → Chỉ Alice có **\`K_2\`** mới giải mã đọc được.

### 2. Ứng dụng trong Xác thực (Authentication)
- Người gửi (ví dụ Bob) muốn khẳng định thông điệp thật sự do mình gửi → mã hoá bằng **khoá bí mật \`K_2\` của Bob**.
- Người nhận dùng **khoá công khai \`K_1\` của Bob** để giải mã. Nếu giải mã hợp lệ thì chứng tỏ thông điệp đúng là từ Bob.

## Yêu cầu toán học: Hàm một chiều & Hàm cửa lật một chiều
Yêu cầu sống còn: **Không thể suy ra khoá bí mật dù biết thuật toán và khoá công khai.**

- **Hàm một chiều (One-way function):** Tính \`y = f(x)\` rất dễ, nhưng tính ngược \`x = f⁻¹(y)\` tốn thời gian vô cùng lớn (coi như không giải được).
  - *Ví dụ:* \`f(x) = x² mod n\` với \`n = p · q\` là tích hai số nguyên tố lớn (dài hàng trăm chữ số thập phân).
- **Hàm cửa lật một chiều (Trapdoor one-way function):** Tính \`y = f(x)\` dễ, tính \`x = f⁻¹(y)\` rất khó, **nhưng nếu biết "cửa lật" \`z\` thì tính \`x = f_z⁻¹(y)\` lại rất dễ**.
  - *Ví dụ:* \`f(x) = x^a mod n\` (\`n = p · q\`): chỉ biết \`n, a\` thì tìm ngược cực khó; nhưng nếu biết cửa lật là **hai thừa số \`p, q\`** thì tính ngược khá dễ dàng.

## Bài toán sự an toàn & tốc độ
Kích thước khoá cần đủ lớn để vô hiệu hoá brute-force, nhưng khoá quá lớn lại khiến tốc độ mã hoá và giải mã trở nên rất chậm.`
    },
    {
      slug: 'attt-3-2',
      han: '算',
      title: 'Bài 3.2 — Thuật toán mã hoá RSA',
      category: 'Chương 3 · Khoá công khai & Hash',
      minutes: 40,
      exp: 340,
      tier: 4,
      description: 'Nguyên lý toán học RSA, 5 bước sinh cặp khoá công khai/bí mật, ví dụ số chi tiết và ứng dụng thực tế.',
      content: `## Giới thiệu thuật toán RSA
- Ra đời năm **1977** bởi **Ron Rivest, Adi Shamir và Len Adleman** tại MIT.
- Là thuật toán mã hoá khối trên số nguyên \`P ∈ Z_n\`; kích thước điển hình là **1024 bit** (~309 chữ số thập phân, \`0 ≤ P < 2¹⁰²⁴\`).

## Công thức & Chứng minh điều kiện giải mã
\`\`\`
Mã hoá (1):   C = P^a mod n
Giải mã (2):  P = C^b mod n    với n = p · q (p, q là 2 số nguyên tố lớn)
\`\`\`
Thay (1) vào (2): \`P = (P^a)^b mod n = P^(ab) mod n\`. Để luôn khôi phục được \`P\`, cần:
\`\`\`
Φ(n) = (p - 1)(q - 1)
ƯSCLN(Φ, a) = 1
a · b mod Φ = 1   ⇔   b = a⁻¹ mod Φ
\`\`\`

## 5 bước tạo khoá RSA
1. Chọn hai số nguyên tố lớn \`p, q\`.
2. Tính \`n = p · q\`.
3. Tính \`Φ = (p - 1)(q - 1)\`.
4. Chọn \`a < Φ\` sao cho \`ƯSCLN(Φ, a) = 1\`.
5. Tính \`b = a⁻¹ mod Φ\` (dùng thuật toán Ơclit mở rộng).
- **Khoá công khai:** \`K1 = (a, n)\` — dùng để mã hoá.
- **Khoá bí mật:** \`K2 = (b, n)\` — dùng để giải mã.

## Ví dụ tính tay đầy đủ
- Chọn \`p = 17\`, \`q = 11\` → \`n = 17 × 11 = 187\`, \`Φ = 16 × 10 = 160\`.
- Chọn \`a = 7\` (nguyên tố cùng nhau với 160).
- Tìm \`b = 23\` vì \`23 × 7 = 161 ≡ 1 (mod 160)\`.
- Kết quả: \`K1 = (7, 187)\`, \`K2 = (23, 187)\`.
- Với bản rõ \`P = 88\`:
\`\`\`
Mã hoá:   C = 88^7  mod 187 = 11
Giải mã:  P = 11^23 mod 187 = 88
\`\`\`

## Độ an toàn & Ứng dụng thực tế
- Độ an toàn dựa trên bài toán khó **phân tích số nguyên lớn \`n\` thành tích \`p · q\`**. Với \`n\` dài 1024 bit, mỗi thừa số \`p, q\` cần lớn từ \`10⁷⁵\` đến \`10¹⁰⁰\`.
- **Nhận xét:** Do tính toán luỹ thừa số rất lớn nên **tốc độ RSA rất chậm**, khó mã hoá trực tiếp dữ liệu lớn. Trong thực tế RSA dùng để: **bảo mật thông điệp ngắn**, **chuyển giao khoá phiên cho mật mã đối xứng**, và **tạo chữ ký số**.

## Bài tập
Chọn một cặp số nguyên tố \`p, q\` bất kỳ rồi tự tay thực hiện đủ 5 bước tạo khoá, mã hoá một giá trị \`P\` và giải mã kiểm chứng.`
    },
    {
      slug: 'attt-3-3',
      han: '印',
      title: 'Bài 3.3 — Các hàm Hash (SHA) và Mã chứng thực MAC',
      category: 'Chương 3 · Khoá công khai & Hash',
      minutes: 45,
      exp: 360,
      tier: 4,
      description: 'Hàm băm H(M), 4 sơ đồ chứng thực kết hợp mật mã, họ thuật toán SHA/SHA-512 và mã chứng thực thông điệp MAC.',
      content: `## 1. Các hàm Hash (Hàm băm)
- Tác động lên thông điệp \`M\` kích thước bất kỳ để sinh khối dữ liệu nhỏ \`H(M)\` kích thước cố định gọi là **mã hash** (message digest).
- **3 đặc điểm cốt lõi:**
  1. Phụ thuộc tất cả bit của \`M\` (đổi 1 bit ở \`M\` làm thay đổi hoàn toàn \`H(M)\`).
  2. Kháng va chạm: cực khó tìm \`N ≠ M\` sao cho \`H(N) = H(M)\`.
  3. Một chiều: không thể tính ngược ra \`M\` từ \`H(M)\`.

### Kết hợp Hash với Mật mã
- **Với mật mã đối xứng (khoá \`K\`):**
  - *(a)* \`E(K, [M || H(M)])\`: Đảm bảo cả **bí mật** lẫn **chứng thực/toàn vẹn**.
  - *(b)* \`M || E(K, H(M))\`: Giảm chi phí tính toán, đảm bảo chứng thực nhưng **không giữ bí mật** \`M\`.
- **Với mật mã khoá công khai (\`PR_a, PU_a\`):**
  - *(c)* \`M || E(PR_a, H(M))\`: Cơ sở của **chữ ký số** (chứng thực nguồn gốc & toàn vẹn, không bí mật).
  - *(d)* \`E(K, [M || E(PR_a, H(M))])\`: Kết hợp thêm mật mã đối xứng để có cả **chữ ký số + bảo mật**.

### Hai ví dụ hàm hash đơn giản (chỉ dùng phát hiện lỗi, không đủ an toàn bảo mật)
- **Ví dụ 1 (XOR khối):** Chia \`M\` thành \`N\` khối dài \`m\` bit → \`H_i = b_{i1} ⊕ b_{i2} ⊕ ... ⊕ b_{iN}\`.
- **Ví dụ 2 (Quay phải + XOR):** Đặt \`hash = 0\`; lặp \`i = 0..N-1\`: quay phải 1 bit giá trị hash hiện tại rồi XOR với khối thứ \`i\`.

## 2. Họ thuật toán SHA (Secure Hash Algorithm — NIST)
- **1993:** FIPS 180 · **1995:** FIPS 180-1 (**SHA-1**, đã bị phá vỡ năm 2005 bởi nhóm nghiên cứu ĐH Shandong) · **2002:** FIPS 180-2 (**SHA-256, SHA-384, SHA-512**).

| Tham số (bit) | SHA-1 | SHA-256 | SHA-384 | SHA-512 |
|---|---|---|---|---|
| Kích thước giá trị hash | 160 | 256 | 384 | 512 |
| Kích thước thông điệp tối đa | < 2⁶⁴ | < 2⁶⁴ | < 2¹²⁸ | < 2¹²⁸ |
| Kích thước khối | 512 | 512 | 1024 | 1024 |
| Kích thước word | 32 | 32 | 64 | 64 |
| Số bước (vòng xử lý) | 80 | 64 | 80 | 80 |
| Độ an toàn (\`2^{n/2}\`) | 2⁸⁰ | 2¹²⁸ | 2¹⁹² | 2²⁵⁶ |

### 5 bước thực hiện SHA-512
1. **Nối bit đệm:** Độn bit (\`100..0\`) để chiều dài chia 1024 dư **896**.
2. **Nối giá trị chiều dài:** Nối số nguyên không dấu **128 bit** biểu diễn độ dài gốc → tổng độ dài \`N × 1024\` bit (\`M_1..M_N\`).
3. **Khởi tạo bộ đệm 512 bit:** 8 thanh ghi 64-bit \`a..h\` với hằng số thập lục phân chuẩn (\`a = 6A09E667F3BCC908\`, ...).
4. **Xử lý từng khối 1024-bit qua module F (80 vòng):** Mỗi vòng dùng word \`W_t\` (64-bit trích từ khối) và hằng số \`K_t\` (64-bit), sau 80 vòng cộng từng word \`mod 2⁶⁴\` với \`H_{i-1}\`.
5. **Đầu ra:** Sau khối thứ \`N\` thu được mã hash **512 bit** (\`H_N\`).

## 3. Mã chứng thực thông điệp MAC (Message Authentication Code)
\`\`\`
MAC = C(K, M)
\`\`\`
- Khác biệt cơ bản với Hash: **MAC sử dụng mật khoá chia sẻ \`K\`** giữa bên gửi và bên nhận. Kẻ tấn công không biết \`K\` sẽ không thể tạo mã MAC giả.
- **Kết hợp với mã hoá bí mật (dùng 2 khoá \`K_1, K_2\`):**
  - \`E(K_2, [M || C(K_1, M)])\` (MAC-then-Encrypt).
  - \`E(K_2, M) || C(K_1, E(K_2, M))\` (Encrypt-then-MAC).

## Bài tập
Nhập chuỗi kí tự từ bàn phím, chia khối **8 bit** (1 kí tự) và **64 bit** (8 kí tự, có chèn đệm nếu thiếu) rồi cài đặt tính mã hash theo cả Ví dụ 1 và Ví dụ 2.`
    },
    {
      slug: 'attt-3-4',
      han: '簽',
      title: 'Bài 3.4 — Chữ kí số & Các giao thức chứng thực',
      category: 'Chương 3 · Khoá công khai & Hash',
      minutes: 45,
      exp: 380,
      tier: 4,
      description: 'Chữ ký số trực tiếp & trọng tài (4 mô hình), giao thức KDC Needham-Schroeder, Denning đối xứng/công khai và chứng thực một chiều.',
      content: `## 1. Chữ kí số (Digital Signature)
Cơ chế gắn đoạn mã (tạo từ mã hash của thông điệp được mã hoá bằng **khoá riêng** tác giả) vào thông điệp để đảm bảo **nguồn gốc** và **tính toàn vẹn**.
- **3 tính chất bắt buộc:** (1) Xác minh tác giả & thời gian ký; (2) Chứng thực nội dung tại thời điểm ký; (3) Bên thứ ba có thể kiểm tra để giải quyết tranh chấp.

### Chữ kí số trực tiếp (chỉ có 2 bên nguồn & đích)
- *(a)* \`M || E(PR_a, M)\` hoặc *(b)* \`M || E(PR_a, H(M))\` (không mã hoá bí mật).
- Tăng bảo mật bằng cách bọc thêm mật mã đối xứng *(c)* \`E(K, ...)\` hoặc khoá công khai người nhận *(d)* \`E(PU_b, ...)\`.
- **Nhược điểm:** Chưa ghi thời gian phát sinh chữ ký; thiếu cơ chế xử lý tranh chấp; người gửi có thể phủ nhận chữ ký của mình.

### Chữ kí số trọng tài (qua bên thứ ba tin cậy \`A\`, gắn nhãn thời gian \`T\`)
1. **Ví dụ 1 (Đối xứng, A thấy M):**
   \`X → A: ID_X || M || E(K_xa, [ID_X || H(M)])\`
   \`A → Y: E(K_ay, [ID_X || M || E(K_xa, [ID_X || H(M)]) || T])\`
   *Nhược điểm:* Phải tin tuyệt đối \`A\` — nếu không công tâm, \`A\` có thể sửa \`M\`, thông đồng với \`X\` phủ nhận hoặc với \`Y\` giả chữ ký.
2. **Ví dụ 2 (Đối xứng, A không thấy M — dùng thêm \`K_xy\`):**
   \`X → A: ID_X || E(K_xy, M) || E(K_xa, [ID_X || H(E(K_xy, M))])\`
   \`A → Y: E(K_ay, [ID_X || E(K_xy, M)] || E(K_xa, [ID_X || H(E(K_xy, M))]) || T])\`
   *Nhận xét:* \`A\` không đọc/sửa được \`M\`, nhưng vẫn có thể thông đồng phủ nhận hoặc giả chữ ký.
3. **Ví dụ 3 (Khoá công khai, A thấy M):**
   \`X → A: ID_X || M || E(PR_x, [ID_X || H(M)])\`
   \`A → Y: E(PR_a, [ID_X || M || E(PR_x, [ID_X || H(M)]) || T])\`
   *Nhận xét:* \`A\` không thể sửa \`M\` hay giả chữ ký của \`X\`, nhưng đọc được \`M\`.
4. **Ví dụ 4 (Khoá công khai, A không thấy M):**
   \`X → A: ID_X || E(PR_x, [ID_X || E(PU_y, E(PR_x, M))])\`
   \`A → Y: E(PR_a, [ID_X || E(PU_y, E(PR_x, M)) || T])\`
   *Nhận xét:* \`A\` vừa không thấy nội dung, vừa không thể sửa hay giả chữ ký.

## 2. Các giao thức chứng thực & trao đổi khoá phiên
Giúp hai bên \`A, B\` tự nhận dạng lẫn nhau và thiết lập khoá phiên \`K_s\`.

### Giao thức Needham-Schroeder (Đối xứng qua KDC)
\`\`\`
1. A → KDC:  ID_A || ID_B || N_1
2. KDC → A:  E(K_a, [K_s || ID_B || N_1 || E(K_b, [K_s || ID_A])])
3. A → B:    E(K_b, [K_s || ID_A])
4. B → A:    E(K_s, N_2)
5. A → B:    E(K_s, f(N_2))
\`\`\`
- \`N_1, N_2\` là các giá trị **nonce** chống giả mạo.
- **Lỗ hổng:** Không có thời hạn cho \`K_s\`. Nếu kẻ tấn công \`X\` có được một \`K_s\` cũ và bản sao gói bước 3, hắn có thể **tấn công nhại (replay attack)** bước 3 gửi cho \`B\`, chặn bước 4 lấy \`N_2\` và giả danh \`A\`.

### Giao thức Denning (Đối xứng — gắn nhãn thời gian \`T\`)
\`\`\`
1. A → KDC:  ID_A || ID_B
2. KDC → A:  E(K_a, [K_s || ID_B || T || E(K_b, [K_s || ID_A || T])])
3. A → B:    E(K_b, [K_s || ID_A || T])
4. B → A:    E(K_s, N_1)
5. A → B:    E(K_s, f(N_1))
\`\`\`
- \`B\` chỉ chấp nhận nếu nhãn thời gian \`T\` đủ gần đồng hồ hiện hành → đòi hỏi **đồng bộ đồng hồ** giữa các bên.

### Chứng thực một chiều (khi A, B không đồng thời online — ví dụ Email)
\`\`\`
1. A → KDC:  ID_A || ID_B || N_1
2. KDC → A:  E(K_a, [K_s || ID_B || N_1 || E(K_b, [K_s || ID_A])])
3. A → B:    E(K_b, [K_s || ID_A]) || E(K_s, M)
\`\`\`

### Giao thức Denning dùng mã hoá khoá công khai (qua AS)
\`AS\` (Authentication Server) không sinh \`K_s\` mà phát hành **chứng chỉ khoá công khai** có thời hạn \`T\`; \`A\` tự chọn \`K_s\` và mã hoá **2 lần**: lần 1 bằng \`PR_a\` (chứng thực), lần 2 bằng \`PU_b\` (bí mật):
\`\`\`
1. A → AS:   ID_A || ID_B
2. AS → A:   E(PR_as, [ID_A || PU_a || T]) || E(PR_as, [ID_B || PU_b || T])
3. A → B:    Cert_A || Cert_B || E(PU_b, E(PR_a, [K_s || T]))
\`\`\`

## Bài tập
Vẽ sơ đồ biểu diễn quá trình thực hiện chữ kí số trọng tài trong 4 ví dụ trên và đề xuất cách khắc phục nhược điểm của từng mô hình.`
    },
    {
      slug: 'attt-4-1',
      han: '證',
      title: 'Bài 4.1 — Chứng chỉ khoá công khai, X.509 & PKI',
      category: 'Chương 4 · An ninh mạng',
      minutes: 35,
      exp: 310,
      tier: 5,
      description: 'Phân phối khoá công khai qua CA, tiêu chuẩn chứng chỉ X.509, danh sách thu hồi CRL và kiến trúc hạ tầng PKIX.',
      content: `## 1. Ba phương pháp phân phối khoá công khai
- **Yết thị công khai:** Người sở hữu tự gửi/công bố \`PU\`. *Nhược điểm:* Không có xác thực, ai cũng có thể giả mạo gửi khoá giả.
- **Đặt trong thư mục công cộng:** Tổ chức tin cậy quản lý danh bạ khoá. *Nhược điểm:* Nếu kẻ tấn công chiếm quyền truy cập thư mục, hắn có thể thay thế khoá giả.
- **Dùng Chứng chỉ khoá công khai (Certificate):** Tổ chức thẩm quyền **CA (Certificate Authority)** ký cấp chứng chỉ chứa \`PU_a\`, \`ID_A\`, thời hạn \`T\`:
\`\`\`
C_A = E(PR_auth, [T || ID_A || PU_a])

Đối tác kiểm tra bằng PU_auth của CA:
D(PU_auth, C_A) = [T || ID_A || PU_a]
\`\`\`

## 2. Dịch vụ chứng thực X.509
- Tiêu chuẩn toàn cầu về chứng chỉ khoá công khai (đề nghị năm **1988**, sửa đổi **1993, 1995, 2000** tạo ra các phiên bản v1, v2, v3).
- **Quá trình sinh chứng chỉ X.509:** Lấy chứng chỉ chưa ký (\`ID_a || PU_a || T || ...\`) → băm qua hàm \`H\` → mã hoá mã hash bằng **khoá riêng của CA** tạo chữ ký số gắn vào cuối chứng chỉ.
- **Cấu trúc chứng chỉ X.509:**
  - *Phiên bản 1:* Phiên bản, Số hiệu chứng chỉ, Định danh thuật toán chữ ký, Tên CA, Thời gian hiệu lực, Tên chủ sở hữu, Thông tin khoá công khai, Chữ ký số của CA.
  - *Phiên bản 2:* Bổ sung Định danh duy nhất của CA và chủ sở hữu.
  - *Phiên bản 3:* Bổ sung **Các trường mở rộng (Extensions)**.

### Thu hồi chứng chỉ & CRL
- Khi nghi lộ khoá riêng hoặc chứng chỉ mất tin cậy trước hạn, CA thu hồi và công bố **CRL (Certificate Revocation List)** có chữ ký xác nhận của CA (chứa ngày cập nhật, ngày cập nhật tiếp theo, danh sách số hiệu chứng chỉ & ngày thu hồi).
- Người nhận chứng chỉ còn hạn vẫn phải tra CRL để chắc chắn chứng chỉ chưa bị thu hồi.

## 3. Hạ tầng khoá công khai (PKI / PKIX)
- **PKI (Public Key Infrastructure):** Tập hợp phần cứng, phần mềm, con người, chính sách và thủ tục để tạo, quản lý, lưu trữ, phân phối và thu hồi chứng chỉ số. PKI theo chuẩn X.509 ký hiệu là **PKIX**.
- **4 thực thể chính trong kiến trúc PKIX:**
  - **CA (Certification Authority):** Cấp phát, quản lý, thu hồi chứng chỉ và công bố CRL.
  - **RA (Registration Authority):** Tiếp nhận và xác minh yêu cầu xin cấp chứng chỉ rồi chuyển cho CA.
  - **Thực thể cuối (End Entity):** Người dùng/dịch vụ gửi yêu cầu tới CA trực tiếp hoặc qua RA.
  - **Bên ban hành CRL (CRL issuer):** Cơ quan công bố danh sách CRL (do CA trực tiếp làm hoặc uỷ quyền).

## Bài tập
1. Biểu diễn quá trình sinh chứng chỉ X.509 bằng công thức toán học.
2. Khi A gửi chứng chỉ X.509 cho B, hãy mô tả các bước B thực hiện để kiểm tra tính hợp lệ của chứng chỉ đó.`
    },
    {
      slug: 'attt-4-2',
      han: '網',
      title: 'Bài 4.2 — An ninh Web & Giao thức SSL/HTTPS',
      category: 'Chương 4 · An ninh mạng',
      minutes: 25,
      exp: 240,
      tier: 5,
      description: 'Nguy cơ trên kết nối client/server Web, cơ chế hoạt động 4 bước của SSL và cách nhận biết website tin cậy.',
      content: `## Nguy cơ an ninh trên World Wide Web
- WWW hoạt động theo mô hình **client (trình duyệt) / server (máy chủ Web)** trên Internet.
- Kẻ tấn công có thể nghe lén giao vận mạng để đánh cắp dữ liệu, giả mạo máy chủ hoặc lừa người dùng truy cập trang không an toàn.
- Giải pháp tiêu chuẩn phổ biến là **SSL (Secure Socket Layer)** (tiền thân của TLS/HTTPS).

## SSL cung cấp hai bảo đảm chính
1. **Sự bảo mật:** Toàn bộ dữ liệu truyền giữa trình duyệt và máy chủ Web được mã hoá, đảm bảo tính riêng tư và toàn vẹn.
2. **Khả năng chứng thực:** Mỗi chứng chỉ số SSL được cơ quan uy tín (CA) xác thực danh tính và cấp riêng cho một Website duy nhất.

## Quy trình 4 bước thiết lập kết nối an toàn bằng SSL
1. **Trình duyệt → Website:** Yêu cầu Website cung cấp thông tin xác thực độ tin cậy.
2. **Website → Trình duyệt:** Gửi chứng chỉ số SSL đã được CA cấp.
3. **Trình duyệt kiểm tra chứng chỉ:** Nếu hợp lệ, thông báo chấp nhận và gửi cho Website **khoá phiên** dùng để mã hoá/giải mã trong các giao dịch tiếp theo.
4. **Truyền dữ liệu an toàn:** Toàn bộ dữ liệu trao đổi giữa trình duyệt và Website được mã hoá bằng khoá phiên.

## Cách nhận biết một Website tin cậy
- Địa chỉ bắt đầu bằng **\`https://...\`**.
- Có **biểu tượng ổ khoá an toàn** trên thanh địa chỉ, có thể bấm xem thông tin đơn vị sở hữu và tên tổ chức xác thực CA uy tín (ví dụ GlobalSign, Symantec, GeoTrust...).`
    },
    {
      slug: 'attt-4-3',
      han: '交',
      title: 'Bài 4.3 — An ninh giao dịch điện tử (SET)',
      category: 'Chương 4 · An ninh mạng',
      minutes: 35,
      exp: 300,
      tier: 5,
      description: 'Giao thức SET bảo vệ thanh toán thẻ tín dụng: 4 đặc điểm, 6 thành phần tham gia và 10 bước thực hiện giao dịch.',
      content: `## Giới thiệu giao thức SET (Secure Electronic Transaction)
- Ra đời tháng **2/1996** theo chuẩn an ninh của **MasterCard và Visa** (phát triển cùng IBM, Microsoft, Netscape, RSA, Terisa, Verisign; công bố rộng rãi năm **1998**).
- Cho phép thanh toán bằng thẻ tín dụng trên mạng mở Internet một cách an toàn.

### 3 dịch vụ & 4 đặc điểm chính của SET
1. **Tính tin cậy thông tin:** Bảo vệ bằng mã hoá **DES**. Đặc biệt, **người bán không thể đọc số thẻ tín dụng** — thông tin thẻ chỉ ngân hàng/cổng thanh toán giải mã được.
2. **Tính toàn vẹn dữ liệu:** Đảm bảo thông tin đặt hàng và lệnh chi trả không bị sửa đổi nhờ **chữ ký số RSA dùng mã hash SHA-1**.
3. **Chứng thực tài khoản chủ thẻ:** Nhà bán hàng xác minh khách sở hữu thẻ hợp pháp qua chứng chỉ số **X.509v3** ký RSA.
4. **Chứng thực nhà bán hàng:** Khách xác minh cửa hàng có quan hệ hợp lệ với cơ quan tài chính qua chứng chỉ **X.509v3**.

## 6 thành phần tham gia giao dịch điện tử
- **Người sở hữu thẻ (Cardholder):** Khách hàng mua sắm trực tuyến bằng thẻ thanh toán.
- **Bên phát hành thẻ (Issuer):** Ngân hàng cấp thẻ và chịu trách nhiệm thanh toán nợ của chủ thẻ.
- **Người bán hàng (Merchant):** Cá nhân/tổ chức bán hàng qua Web/email, có quan hệ hợp pháp với cơ quan tài chính.
- **Cơ quan tài chính (Acquirer):** Thiết lập tài khoản cho người bán, xử lý đối soát và chuyển khoản giao dịch.
- **Cổng thanh toán (Payment gateway):** Cầu nối trao đổi thông điệp SET với người bán qua Internet và kết nối trực tiếp hệ thống tài chính.
- **Bên cấp chứng chỉ (CA):** Hệ thống CA đa cấp phát hành chứng chỉ X.509v3 cho chủ thẻ, người bán và cổng thanh toán.

## 10 bước thực hiện một giao dịch SET
1. **Khách mở tài khoản** thẻ tín dụng tại ngân hàng hỗ trợ SET.
2. **Khách nhận chứng chỉ X.509v3** do ngân hàng ký (gắn cặp khoá với thẻ tín dụng).
3. **Nhà bán hàng sở hữu 2 chứng chỉ:** một cặp khoá để **ký thông điệp** và một cặp để **trao đổi khoá**.
4. **Khách đặt đơn hàng** → người bán trả lại danh mục hàng hoá, số lượng, đơn giá, tổng tiền.
5. **Xác minh người bán:** Người bán gửi kèm bản sao chứng chỉ để khách xác thực cửa hàng hợp lệ.
6. **Gửi đơn hàng & thông tin thanh toán** kèm chứng chỉ khách hàng (phần thẻ tín dụng mã hoá sao cho người bán không đọc được).
7. **Người bán yêu cầu cấp phép thanh toán** từ cổng an ninh thanh toán.
8. **Người bán xác nhận đơn hàng** cho khách.
9. **Người bán cung cấp hàng hoá hoặc dịch vụ.**
10. **Người bán gửi yêu cầu thanh toán** tới cổng an ninh thanh toán để hoàn tất thủ tục tài chính.`
    },
    {
      slug: 'attt-5-1',
      han: '防',
      title: 'Bài 5.1 — Xâm nhập hệ thống, Tràn bộ đệm & IDS',
      category: 'Chương 5 · An ninh hệ thống',
      minutes: 38,
      exp: 340,
      tier: 6,
      description: '8 kỹ thuật đánh cắp mật khẩu, cơ chế khai thác lỗi tràn bộ đệm (Buffer Overflow) trên C/Stack và 2 phương pháp phát hiện xâm nhập.',
      content: `## 1. Các kỹ thuật xâm nhập hệ thống
Ba hướng tấn công chính: **Tìm cách lấy mật khẩu người dùng**, **Khai thác lỗ hổng an ninh hệ thống** (như tràn bộ đệm), và **Mua chuộc, dụ dỗ (Social Engineering)**.

### 8 kỹ thuật lấy mật khẩu phổ biến
1. Thử mật khẩu mặc định gắn liền với tài khoản chuẩn của hệ thống.
2. Thử vét cạn mọi mật khẩu ngắn (1–3 kí tự).
3. Tấn công từ điển (dùng từ điển trực tuyến hoặc danh sách mật khẩu phổ biến).
4. Thu thập thông tin cá nhân (tên đầy đủ, vợ/chồng/con, sở thích, sách/tranh trong văn phòng...).
5. Thử số điện thoại, số an sinh xã hội, số phòng ở/làm việc.
6. Thử biển số xe hợp pháp tại địa phương.
7. Dùng **Trojan horse** để ăn cắp mật khẩu.
8. Đấu nối/nghe lén đường truyền giữa người dùng từ xa và host hệ thống.

## 2. Lỗi tràn bộ đệm (Buffer Overflow)
Hầu hết hệ điều hành và chương trình hệ thống viết bằng ngôn ngữ **C**, nhưng trình biên dịch C **không kiểm tra giới hạn mảng**:
\`\`\`c
int i;
char c[1024];
i = 12000;
c[i] = 0;   // Ghi đè ô nhớ nằm cách mảng c tới 10976 byte!
\`\`\`

### Cơ chế hacker khai thác tràn bộ đệm trên Stack
- Khi gọi hàm \`A\`, ngăn xếp (Stack) lưu biến cục bộ của \`Main\`, **địa chỉ trở về (\`Return addr\`)**, rồi tới biến cục bộ và bộ đệm \`B\` của hàm \`A\`.
- Hacker chuẩn bị một chuỗi đặc biệt chứa mã độc và địa chỉ trỏ tới mã độc đặt đúng vị trí tính toán trước.
- Khi nạp chuỗi vượt kích thước bộ đệm \`B\`, dữ liệu tràn sẽ **ghi đè lên \`Return addr\`**.
- Khi hàm \`A\` kết thúc, quyền điều khiển không quay về chương trình gốc mà nhảy sang **thực thi chương trình của hacker**.

## 3. Phát hiện xâm nhập (Intrusion Detection)
Theo dõi, ghi nhật ký hoạt động người dùng để phát hiện hành vi khác biệt với người dùng hợp pháp (khó vì vùng phân bố xác suất giữa hai nhóm có **phần trùng hợp**). Hai phương pháp chính:
- **Phát hiện bất thường bằng thống kê:** Thu thập hồ sơ hoạt động bình thường của người dùng hợp pháp trong một giai đoạn, sau đó giám sát và cảnh báo khi tần suất hành động vượt quá **"ngưỡng" trung bình**.
- **Phát hiện bất thường bằng quy tắc:** Định nghĩa tập quy tắc phân loại hành động hợp lệ / không hợp lệ / đáng ngờ; người dùng thường xuyên có hành động vi phạm quy tắc sẽ bị đưa vào diện nghi ngờ.`
    },
    {
      slug: 'attt-5-2',
      han: '毒',
      title: 'Bài 5.2 — Phần mềm gây hại (Virus, Worm) & Phòng tránh',
      category: 'Chương 5 · An ninh hệ thống',
      minutes: 40,
      exp: 360,
      tier: 6,
      description: 'Phân loại Virus (Boot, File, Macro), kỹ thuật lây lan & ngụy trang, cơ chế sâu mạng Worm và 6 nguyên tắc phòng tránh.',
      content: `## 1. Phân loại phần mềm gây hại (Malware)
- **Có khả năng tự lây lan, nhân bản:** **Virus**, **Worm**.
- **Không tự lây lan** (thực hiện hành động định trước như đánh cắp dữ liệu, phá hoại): **Trojan horse**, **Logic bomb**...

## 2. Virus máy tính
Đoạn mã chương trình lây nhiễm bằng cách **gắn bản sao của nó vào các chương trình/tài liệu khác**.

### 3 loại Virus chính
- **Virus Boot:** Lây vào đoạn mã khởi động trên *Boot sector* hoặc *MBR* của đĩa; kích hoạt ngay khi khởi động máy, thường trú trong bộ nhớ để lây sang đĩa mới.
- **Virus File thi hành:** Lây vào file nhị phân (\`.EXE\`, \`.COM\`, \`.DLL\`, \`.BIN\`, \`.SYS\`...); gắn mã virus vào **đầu file**, **cuối file** hoặc **rải rác trong các vùng trống** của file.
- **Virus Macro:** Lây vào các macro tự động chạy (khi mở/lưu file) trong tài liệu Microsoft Office (Word, Excel...).

### Kỹ thuật lây lan & kích hoạt
- Gắn virus vào phần mềm miễn phí chia sẻ trên web; đính kèm qua email.
- **Đóng giả** thư mục, file Word/Excel bằng cách đổi icon nhưng giữ đuôi thực thi \`.exe\` (ví dụ \`Tailieu.exe\`, \`HoSo.exe\`, \`DeNghi.exe\`).
- Lợi dụng tính năng **AutoRun** của USB, CD.

### Kỹ thuật ngụy trang né diệt virus
- Sửa lại ngày giờ, thuộc tính file về như chưa nhiễm.
- **Nén** chương trình gốc để giữ nguyên kích thước file sau khi gắn virus.
- Giấu mã lệnh vào vùng an toàn trên đĩa và đánh dấu giả là **bad sector** (virus boot/lai).
- **Mã hoá virus** và liên tục biến đổi mã lệnh (**virus đa hình**) để tránh nhận dạng chữ ký.

## 3. Sâu mạng (Worm)
Khác với virus ở 2 điểm cơ bản: (1) Là một **chương trình hoàn chỉnh độc lập** (không cần bám vào file khác); (2) Lây lan giữa các máy qua **lỗ hổng bảo mật mạng** (chạy shell từ xa không xác thực, đoán mật khẩu từ xa, tràn bộ đệm như *Worm Morris* khai thác \`finger\`, lỗi hệ thống email).
- **3 bước lây lan của Worm:** (1) Tìm kiếm máy mục tiêu qua bảng host/địa chỉ mạng → (2) Thiết lập kết nối tới hệ thống từ xa → (3) Tự sao chép sang và kích hoạt tự thi hành.

## 4. Sáu biện pháp phòng tránh phần mềm gây hại
1. Chọn hệ điều hành an toàn cao, tách biệt rõ chế độ **kernel** và **user**, đặt mật khẩu riêng cho người dùng và quản trị viên.
2. Chỉ cài đặt phần mềm chính thống từ nhà sản xuất tin cậy; không tải phần mềm không rõ nguồn gốc.
3. Sử dụng chương trình diệt virus uy tín và **cập nhật thường xuyên**.
4. Tuyệt đối không bấm mở file thi hành lạ đính kèm email hoặc tự xuất hiện trên USB.
5. **Sao lưu (backup)** định kỳ các tệp quan trọng ra thiết bị lưu trữ ngoài.
6. Thường xuyên cập nhật **bản vá lỗi (patch)** của hệ điều hành, trình duyệt web và ứng dụng.

## Ôn tập thi cuối kì
- **Dạng đề thường gặp:** Giải thích công thức giao thức truyền tin (ví dụ: \`M || E(PR_a, H(M))\` — bên gửi làm gì, bên nhận làm gì, hệ thống đảm bảo được mục tiêu nào trong CIA và xác thực?), 2 câu lý thuyết + 1 câu lập trình thuật toán mật mã.`
    }
  ]
};
