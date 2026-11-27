import type { CourseSeed } from './lessons-seed';

export const OOP_COURSE: CourseSeed = {
  title: 'Nguyên Lý Lập Trình Hướng Đối Tượng (CSE224)',
  description:
    'Giáo trình TS. Lý Anh Tuấn (ĐH Thủy Lợi — CSE224, 3 tín chỉ): Hàm & nạp chồng hàm, Cấu trúc & Lớp, Đóng gói, Hàm tạo, inline/static và Nạp chồng toán tử trong C++.',
  status: 'published',
  lessons: [
    {
      slug: 'oop-00',
      han: '序',
      title: 'Giới thiệu môn học CSE224',
      category: 'Tổng quan',
      minutes: 15,
      exp: 120,
      tier: 1,
      description: 'Thông tin chung về học phần Nguyên lý Lập trình Hướng đối tượng (CSE224), cách đánh giá và tài liệu học tập.',
      content: `## Thông tin chung
- **Tên môn học:** Nguyên lý lập trình hướng đối tượng (**CSE224**).
- **Giảng viên:** TS. Lý Anh Tuấn (\`tuanla@tlu.edu.vn\`).
- **Khối lượng:** 3 tín chỉ (**30 tiết lý thuyết** & **15 tiết thực hành**).

## Hình thức đánh giá
- **Điểm quá trình (50%):** Thi giữa kỳ + điểm chuyên cần.
- **Điểm thi cuối kỳ (50%):** Lập trình trên máy (**90 phút**).

## Tóm tắt 7 chuyên đề chính
1. Giới thiệu Ngôn ngữ Lập trình C++
2. Hàm và nạp chồng hàm
3. Cấu trúc và Lớp
4. Nạp chồng toán tử
5. Kế thừa
6. Khuôn mẫu (Template) và thư viện chuẩn (STL)
7. Hàm ảo và đa hình

## Tài liệu tham khảo
- **Giáo trình chính:** *C++ toàn tập* (Phạm Văn Tùng dịch), NXB Khoa học Tự nhiên và Công nghệ, 2013.
- **Tham khảo:**
  - W. Savitch, *Absolute C++ First Edition*, Addison-Wesley Pub. Co., 2003.
  - Phạm Văn Ất, Lê Trường Thông, *Giáo trình C++ và Lập trình hướng đối tượng*, NXB Bách Khoa Hà Nội, 2018.`
    },
    {
      slug: 'oop-2-1',
      han: '函',
      title: 'Bài 2.1 — Hàm định nghĩa trước, Hàm tự định nghĩa & Phạm vi',
      category: 'Bài 2 · Hàm',
      minutes: 35,
      exp: 260,
      tier: 1,
      description: 'Mô hình I-P-O, hàm thư viện toán học & sinh số ngẫu nhiên, nguyên mẫu/định nghĩa/lời gọi hàm, hàm void và phạm vi biến.',
      content: `## 1. Giới thiệu hàm & Mô hình I-P-O
- Hàm là khối xây dựng chương trình theo hướng **chia để trị**, tăng tính khả đọc và khả năng tái sử dụng.
- Mọi chương trình đều gồm 3 phần cơ bản **I-P-O** (*Đầu vào — Xử lý — Đầu ra*), mỗi phần nên tách thành hàm riêng.
- Hai loại hàm trong C++: **Hàm trả về giá trị** và **Hàm không trả về giá trị (\`void\`)**.

## 2. Hàm định nghĩa trước (Thư viện chuẩn)
Cần \`#include\` thư viện tương ứng (\`<cmath>\`, \`<cstdlib>\`, \`<iostream>\`, \`<ctime>\`):

| Tên hàm | Mô tả | Đối số | Trả về | Ví dụ → Kết quả | Thư viện |
|---|---|---|---|---|---|
| \`sqrt(x)\` | Căn bậc hai | \`double\` | \`double\` | \`sqrt(4.0)\` → \`2.0\` | \`<cmath>\` |
| \`pow(x, y)\` | Luỹ thừa \`x^y\` | \`double\` | \`double\` | \`pow(2.0, 3.0)\` → \`8.0\` | \`<cmath>\` |
| \`abs(x)\` | Trị tuyệt đối | \`int\` | \`int\` | \`abs(-7)\` → \`7\` | \`<cstdlib>\` |
| \`labs(x)\` | Trị tuyệt đối | \`long\` | \`long\` | \`labs(-70000)\` → \`70000\` | \`<cstdlib>\` |
| \`fabs(x)\` | Trị tuyệt đối | \`double\` | \`double\` | \`fabs(-7.5)\` → \`7.5\` | \`<cmath>\` |
| \`ceil(x)\` | Làm tròn lên | \`double\` | \`double\` | \`ceil(3.2)\` → \`4.0\` | \`<cmath>\` |
| \`floor(x)\` | Làm tròn xuống | \`double\` | \`double\` | \`floor(3.9)\` → \`3.0\` | \`<cmath>\` |
| \`exit(code)\` | Kết thúc chương trình | \`int\` | \`void\` | \`exit(1);\` | \`<cstdlib>\` |
| \`rand()\` | Số nguyên ngẫu nhiên | Không có | \`int\` | \`0 .. RAND_MAX\` | \`<cstdlib>\` |
| \`srand(seed)\` | Đặt hạt giống cho \`rand\` | \`unsigned int\` | \`void\` | \`srand(time(0));\` | \`<cstdlib>\` |

### Ví dụ sinh số ngẫu nhiên
\`\`\`cpp
srand(time(0));
double r01 = (RAND_MAX - rand()) / static_cast<double>(RAND_MAX); // 0.0 -> 1.0
int dice   = rand() % 6 + 1;    // số nguyên từ 1 đến 6
int n10_20 = rand() % 11 + 10;  // số nguyên từ 10 đến 20
\`\`\`

## 3. Hàm người dùng định nghĩa
Gồm 3 thành phần: **Khai báo (nguyên mẫu hàm)** đặt trước lời gọi, **Lời gọi hàm** (truyền *đối số thực sự*), và **Định nghĩa hàm** (thường đặt sau \`main()\`, các hàm là bình đẳng, hàm tự gọi chính nó là **đệ quy**).

\`\`\`cpp
#include <iostream>
using namespace std;

// Khai báo (nguyên mẫu hàm) — có thể bỏ tên tham số nhưng nên giữ cho dễ đọc
double totalCost(int numberParameter, double priceParameter);

int main() {
    double price, bill;
    int number;
    cin >> number >> price;
    bill = totalCost(number, price); // Lời gọi hàm
    cout << "Tong hoa don (gom VAT 10%): " << bill << endl;
    return 0;
}

double totalCost(int numberParameter, double priceParameter) {
    const double TAXRATE = 0.1;
    double subtotal = priceParameter * numberParameter;
    return (subtotal + subtotal * TAXRATE);
}
\`\`\`
- **Hàm trả về \`bool\`:** trả về \`true\` / \`false\`, dùng trực tiếp trong \`if (appropriate(rate))\`.
- **Hàm \`void\`:** không trả về giá trị (không dùng để gán), câu lệnh \`return;\` là tuỳ chọn.
- **\`main()\`:** chỉ tồn tại duy nhất một hàm \`main()\` trong chương trình, được hệ điều hành gọi và trả về mã thoát \`int\`.

## 4. Phạm vi (Scope)
- **Biến cục bộ:** Khai báo bên trong thân hàm, chỉ tồn tại trong hàm đó; các hàm khác nhau có thể dùng trùng tên biến.
- **Hằng & Biến toàn cục:** Khai báo ngoài thân hàm, có hiệu lực với mọi hàm trong file. Phù hợp cho **hằng** (\`const double TAXRATE = 0.1;\`), **hạn chế dùng biến toàn cục** vì khó kiểm soát.
- **Phạm vi khối:** Biến khai báo trong lệnh kép \`{ ... }\` hoặc vòng \`for (int ctr = 0; ctr < 10; ctr++)\` chỉ tồn tại trong khối đó.`
    },
    {
      slug: 'oop-2-2',
      han: '參',
      title: 'Bài 2.2 — Truyền tham số, Nạp chồng hàm & Đối số mặc định',
      category: 'Bài 2 · Hàm',
      minutes: 35,
      exp: 280,
      tier: 2,
      description: 'Phân biệt truyền giá trị và truyền tham chiếu (&), tham chiếu hằng (const &), nạp chồng hàm và đối số mặc định.',
      content: `## 1. Truyền giá trị (Pass-by-Value)
- Là cơ chế **mặc định** trong C++: truyền **bản sao** của đối số thực sự vào tham số hình thức.
- Thay đổi tham số bên trong thân hàm **không ảnh hưởng** tới biến gốc ở nơi gọi.
- **Lỗi thường gặp:** Không được khai báo lại biến cục bộ trùng tên với tham số hình thức trong thân hàm.

## 2. Truyền tham chiếu (Pass-by-Reference — \`&\`)
- Truyền **địa chỉ vùng nhớ** của đối số thực sự (đối số bắt buộc phải là biến) → hàm có thể **sửa đổi trực tiếp** dữ liệu gốc.
- Thường dùng cho hàm nhập dữ liệu hoặc hàm hoán đổi giá trị:

\`\`\`cpp
void getNumbers(int& input1, int& input2) {
    cout << "Nhap hai so nguyen: ";
    cin >> input1 >> input2;
}

void swapValues(int& variable1, int& variable2) {
    int temp = variable1;
    variable1 = variable2;
    variable2 = temp;
}
\`\`\`

### Tham số tham chiếu hằng (\`const T&\`) & Danh sách tham số trộn
- Dùng \`const\` kèm \`&\` (ví dụ \`void sendConstRef(const int& par1, const int& par2);\`) giúp tránh sao chép mà vẫn đảm bảo tham số **chỉ đọc**, bảo vệ dữ liệu khỏi bị sửa ngoài ý muốn.
- Có thể trộn tham số truyền giá trị và tham chiếu trong cùng một hàm (thứ tự đối số phải khớp chính xác): \`void mixedCall(int& par1, int par2, double& par3);\`.

## 3. Nạp chồng hàm (Function Overloading)
Nhiều hàm có **cùng tên** nhưng **danh sách tham số khác nhau** (tín hiệu hàm = tên hàm + danh sách tham số phải duy nhất). Nên chỉ nạp chồng cho các hàm thực hiện cùng một công việc.

\`\`\`cpp
double average(double n1, double n2) {
    return (n1 + n2) / 2.0;
}
double average(double n1, double n2, double n3) {
    return (n1 + n2 + n3) / 3.0;
}
\`\`\`

### Chuyển kiểu tự động & Tránh nhập nhằng
- Với tham số dạng \`double\`, C++ tự động chuyển \`int\`, \`float\`, \`char\` → \`double\` (ví dụ \`mpg(5, 20)\` hay \`mpg(5, 2.4)\`).
- **Cẩn thận nạp chồng nhập nhằng:** Nếu có \`f(int, double)\`, \`f(double, int)\`, \`f(int, int)\` thì lời gọi \`f(4.3, 5.2)\` sẽ gây **lỗi biên dịch do nhập nhằng**!

## 4. Đối số mặc định (Default Arguments)
Cho phép bỏ qua một số đối số ở cuối danh sách khi gọi hàm. **Chỉ ghi giá trị mặc định trong khai báo (nguyên mẫu), không lặp lại ở phần định nghĩa:**

\`\`\`cpp
void showVolume(int length, int width = 1, int height = 1); // Khai báo

int main() {
    showVolume(4, 6, 2); // 48
    showVolume(4, 6);    // height = 1 -> 24
    showVolume(4);       // width = 1, height = 1 -> 4
}

void showVolume(int length, int width, int height) {       // Định nghĩa (không lặp = 1)
    cout << "The tich = " << length * width * height << endl;
}
\`\`\``
    },
    {
      slug: 'oop-3-1',
      han: '構',
      title: 'Bài 3.1 — Cấu trúc (struct) trong C++',
      category: 'Bài 3 · Cấu trúc & Lớp',
      minutes: 25,
      exp: 200,
      tier: 2,
      description: 'Định nghĩa struct, truy cập biến thành viên bằng toán tử chấm (.), phép gán, khởi tạo và truyền struct vào hàm.',
      content: `## 1. Khái niệm Cấu trúc (\`struct\`)
- Là kiểu dữ liệu gộp giống mảng, nhưng **mảng** chứa các giá trị cùng kiểu còn **cấu trúc** gom các giá trị có thể **khác kiểu nhau**.
- Định nghĩa cấu trúc đặt ở phạm vi toàn cục trước khi khai báo biến; bản thân định nghĩa **không cấp phát bộ nhớ** (chỉ khi khai báo biến mới cấp phát).
- **Lỗi kinh điển:** Quên dấu chấm phẩy \`;\` ngay sau dấu đóng ngoặc \`}\` của \`struct\`.

\`\`\`cpp
struct CDAccountV1 {
    double balance;
    double interestRate;
    int term; // so thang gui
}; // <-- Bat buoc co dau cham phay!
\`\`\`

## 2. Truy cập thành viên, Khởi tạo & Phép gán
- Dùng toán tử chấm \`.\` để truy cập biến thành viên: \`account.balance\`, \`account.interestRate\`, \`account.term\`.
- Các cấu trúc khác nhau có thể có biến thành viên trùng tên.
- **Khởi tạo lúc khai báo:**
\`\`\`cpp
struct Date { int day; int month; int year; };
Date dueDate = {31, 12, 2003};
\`\`\`
- **Phép gán cấu trúc:** Với hai biến cùng kiểu \`CropYield apples, oranges;\`, lệnh \`apples = oranges;\` sẽ sao chép giá trị từng biến thành viên của \`oranges\` sang \`apples\`.

## 3. Cấu trúc làm đối số và kiểu trả về của hàm
Cấu trúc có thể truyền **theo giá trị**, **theo tham chiếu (\`&\`)** hoặc làm **kiểu trả về** của hàm:

\`\`\`cpp
void getData(CDAccountV1& theAccount) {
    cout << "Nhap so tien gui (VND): ";   cin >> theAccount.balance;
    cout << "Nhap lai suat (%): ";        cin >> theAccount.interestRate;
    cout << "Nhap so thang gui: ";        cin >> theAccount.term;
}

int main() {
    CDAccountV1 account;
    getData(account);
    double interest = account.balance * (account.interestRate / 100.0) * (account.term / 12.0);
    account.balance += interest;
    cout << "So tien khi dao han: " << account.balance << " VND" << endl;
    return 0;
}
\`\`\``
    },
    {
      slug: 'oop-3-2',
      han: '類',
      title: 'Bài 3.2 — Lớp (class), Đóng gói & Bài tập HinhTron',
      category: 'Bài 3 · Cấu trúc & Lớp',
      minutes: 40,
      exp: 320,
      tier: 3,
      description: 'Định nghĩa lớp, hàm thành viên (:: vs .), 3 nguyên tắc OOP (Ẩn thông tin, Trừu tượng, Đóng gói), public/private và bài tập lớp HinhTron.',
      content: `## 1. Lớp (\`class\`) và Đối tượng
- Trong lập trình hướng đối tượng (OOP), trọng tâm chuyển từ *thuật toán* sang **dữ liệu và các đối tượng tương tác với nhau**.
- **Lớp** là một kiểu dữ liệu đầy đủ gồm **dữ liệu thành viên** và **hàm thành viên**. Trong C++, biến thuộc kiểu lớp gọi là **đối tượng**.
- **Phân biệt \`.\` và \`::\`:**
  - Toán tử chấm \`.\` chỉ thành viên của một **đối tượng** (\`today.output();\`).
  - Toán tử phân giải phạm vi \`::\` chỉ hàm được định nghĩa thuộc **lớp** nào (\`void DayOfYear::output()\`), tên lớp đứng trước \`::\` gọi là *từ định kiểu*.

## 2. Các nguyên tắc OOP & Tách biệt giao diện — thi hành
- **Kiểu dữ liệu trừu tượng (ADT):** Tập giá trị dữ liệu và tập thao tác cơ bản trên dữ liệu đó (độc lập ngôn ngữ; trong C++ cài đặt bằng \`class\`).
- **Ẩn thông tin:** Người dùng lớp không cần biết chi tiết bên trong thao tác được cài đặt ra sao.
- **Trừu tượng dữ liệu:** Ẩn chi tiết cách dữ liệu được tổ chức/vận hành bên trong lớp.
- **Đóng gói (Encapsulation):** Gom dữ liệu và thao tác vào một đơn vị duy nhất, chỉ công khai **giao diện** (\`public\`) và ẩn phần dữ liệu/thi hành (\`private\`).

## 3. Thành viên \`public\`, \`private\`, Hàm truy cập & Hàm biến đổi
- Dữ liệu thành viên nên đặt trong \`private\` (không truy cập trực tiếp từ bên ngoài như \`today.day\`).
- Các hàm giao diện đặt trong \`public\` (nên đặt \`public\` trước để người dùng dễ đọc):
  - **Hàm truy cập (accessor / getter):** cho phép đọc dữ liệu (\`getDay()\`, \`getMonth()\`).
  - **Hàm biến đổi (mutator):** cho phép thay đổi dữ liệu (\`input()\`, \`set...\`).

| Tiêu chí | Cấu trúc (\`struct\`) | Lớp (\`class\`) |
|---|---|---|
| Dữ liệu thành viên | Thường là \`public\` | Thường là \`private\` |
| Hàm thành viên | Thường không có | Có các hàm thành viên giao diện \`public\` |

## 4. Bài tập & Lời giải mẫu: Lớp \`HinhTron\`
**Đề bài:** Định nghĩa và thực thi lớp \`HinhTron\` gồm \`bankinh\` (\`double\`), \`mausac\` (\`string\`) ở \`private\` và các hàm \`getBankinh()\`, \`getMausac()\`, \`Dientich()\`, \`input()\`, \`output()\` ở \`public\`. Tạo hai đối tượng \`c1, c2\` trong \`main()\` để kiểm tra.

\`\`\`cpp
#include <iostream>
#include <string>
using namespace std;

class HinhTron {
private:
    double bankinh;
    string mausac;
public:
    double getBankinh();
    string getMausac();
    double Dientich();
    void input();
    void output();
};

double HinhTron::getBankinh() { return bankinh; }
string HinhTron::getMausac()  { return mausac; }
double HinhTron::Dientich()   { return bankinh * bankinh * 3.1416; }

void HinhTron::input() {
    cout << "Nhap hinh tron:\\n";
    cout << "Ban kinh: "; cin >> bankinh;
    cout << "Mau sac: ";  cin >> mausac;
}

void HinhTron::output() {
    cout << "Thong so cua hinh tron:\\n";
    cout << "Ban kinh=" << bankinh << " Dien tich=" << Dientich()
         << " Mau sac=" << mausac << endl;
}

int main() {
    HinhTron c1, c2;
    c1.input(); c1.output();
    c2.input(); c2.output();
    return 0;
}
\`\`\``
    },
    {
      slug: 'oop-4-1',
      han: '創',
      title: 'Bài 4.1 — Hàm tạo (Constructor) & Biến thành viên kiểu lớp',
      category: 'Bài 4 · Hàm tạo & Công cụ',
      minutes: 35,
      exp: 300,
      tier: 3,
      description: 'Cú pháp & danh sách khởi tạo hàm tạo, nạp chồng hàm tạo, hàm tạo mặc định, gọi tường minh và lớp lồng đối tượng thành viên.',
      content: `## 1. Hàm tạo (Constructor)
- Hàm thành viên đặc biệt được **gọi tự động** khi khai báo đối tượng để khởi tạo dữ liệu thành viên (và có thể kiểm tra/xác thực dữ liệu hợp lệ).
- **Quy tắc bắt buộc:**
  - Có **cùng tên** với tên lớp.
  - **Không có kiểu trả về** (kể cả \`void\`).
  - Không thể gọi như hàm thành viên thông thường (\`date1.DayOfYear(4, 7);\` là **sai**!).

### Hai cách định nghĩa hàm tạo
\`\`\`cpp
// Cách 1: Gán trong thân hàm
DayOfYear::DayOfYear(int dayValue, int monthValue) {
    day = dayValue;
    month = monthValue;
}

// Cách 2: Dùng phần khởi tạo (member initializer list)
DayOfYear::DayOfYear(int dayValue, int monthValue)
    : day(dayValue), month(monthValue) {
    testDate(); // Kiểm tra tính hợp lệ của ngày/tháng
}
\`\`\`

## 2. Nạp chồng hàm tạo, Hàm tạo mặc định & Gọi tường minh
- Có thể **nạp chồng nhiều hàm tạo** với danh sách tham số khác nhau (\`DayOfYear(int, int)\`, \`DayOfYear(int)\`, \`DayOfYear()\`).
- **Hàm tạo mặc định (không đối số):**
  - Trình biên dịch chỉ tự sinh nếu bạn **không định nghĩa bất kỳ hàm tạo nào**. Nếu đã viết ít nhất 1 hàm tạo có tham số mà không viết hàm tạo mặc định thì sẽ **không thể** khai báo \`MyClass obj;\`.
  - **Chú ý cú pháp:** Viết \`DayOfYear date1;\` (**đúng**), KHÔNG viết \`DayOfYear date();\` (**sai**, trình biên dịch hiểu nhầm là khai báo hàm!).
- **Gọi tường minh hàm tạo:** Tạo một *đối tượng vô danh* rồi gán lại cho đối tượng đang có:
  \`holiday = DayOfYear(5, 5);\`

## 3. Biến thành viên kiểu lớp (Composition)
Một lớp có thể chứa đối tượng của lớp khác làm biến thành viên, và gọi hàm tạo của đối tượng thành viên ngay trong **phần khởi tạo** của lớp bao chứa:

\`\`\`cpp
class Holiday {
public:
    Holiday();
    Holiday(int day, int month, bool theEnforcement);
    void output();
private:
    DayOfYear date;         // Biến thành viên kiểu lớp DayOfYear
    bool parkingEnforcement;
};

Holiday::Holiday() : date(1, 1), parkingEnforcement(false) {}

Holiday::Holiday(int day, int month, bool theEnforcement)
    : date(day, month), parkingEnforcement(theEnforcement) {}
\`\`\``
    },
    {
      slug: 'oop-4-2',
      han: '靜',
      title: 'Bài 4.2 — Tham số const, Hàm inline & Thành viên static',
      category: 'Bài 4 · Hàm tạo & Công cụ',
      minutes: 30,
      exp: 280,
      tier: 3,
      description: 'Truyền tham chiếu hằng cho đối tượng lớp, tối ưu bằng hàm nội tuyến (inline), biến tĩnh và hàm thành viên tĩnh (static).',
      content: `## 1. Bổ từ \`const\` cho tham số kiểu lớp
- Với kiểu dữ liệu nhỏ (\`int\`, \`double\`), truyền giá trị và truyền tham biến gần như tương đương.
- Với **kiểu lớp (dữ liệu lớn)**, truyền tham chiếu (\`&\`) tiết kiệm chi phí sao chép rõ rệt.
- Kết hợp \`const\` tạo **tham chiếu hằng (\`const ClassName& param\`)**: vừa nhanh, vừa đảm bảo tham số là **chỉ đọc** (cố sửa bên trong hàm sẽ báo lỗi biên dịch).

## 2. Hàm nội tuyến (\`inline\`)
- Khi biên dịch, mã lệnh của hàm nội tuyến được **chèn trực tiếp vào nơi gọi**, loại bỏ phụ phí lời gọi hàm.
- **Chỉ nên dùng cho các hàm rất ngắn.**
- Cách khai báo:
  - Hàm không phải thành viên: thêm từ khoá \`inline\` ở khai báo và đầu mục hàm.
  - Hàm thành viên lớp: đặt trực tiếp phần thi hành **bên trong định nghĩa lớp** → tự động trở thành \`inline\`.

## 3. Thành viên tĩnh (\`static\`)
### Biến thành viên tĩnh
- Đặt từ khoá \`static\` trước kiểu dữ liệu; **tất cả các đối tượng của lớp dùng chung duy nhất một bản sao**.
- Khi một đối tượng thay đổi biến \`static\`, mọi đối tượng khác đều thấy sự thay đổi đó (rất hữu ích để đếm số đối tượng hoặc giám sát lượt gọi).
- Phải được định nghĩa & khởi tạo ở phạm vi toàn cục bên ngoài lớp (\`int Server::turn = 0;\`).

### Hàm thành viên tĩnh
- Dùng cho thao tác thuộc về lớp mà không truy cập dữ liệu riêng của đối tượng cụ thể nào.
- **Chỉ được phép truy cập biến \`static\` và gọi hàm \`static\` khác.**
- Có thể gọi bằng tên lớp \`Server::getTurn();\` hoặc qua đối tượng \`s1.getTurn();\`.

\`\`\`cpp
class Server {
public:
    Server(char letterName);
    static int getTurn();
    static bool stillOpen();
    void serveOne();
private:
    static int turn;
    static int lastServed;
    static bool nowOpen;
    char name;
};

int  Server::turn = 0;
int  Server::lastServed = 0;
bool Server::nowOpen = true;

int  Server::getTurn()   { return ++turn; }
bool Server::stillOpen() { return nowOpen; }
\`\`\``
    },
    {
      slug: 'oop-5-1',
      han: '算',
      title: 'Bài 5.1 — Nạp chồng toán tử cơ sở, Một ngôi & Hàm bạn (friend)',
      category: 'Bài 5 · Nạp chồng toán tử',
      minutes: 40,
      exp: 340,
      tier: 4,
      description: 'Nạp chồng toán tử hai ngôi (+, ==), một ngôi (-), toán tử thành viên, toán tử gọi hàm (), hàm bạn (friend) và lớp bạn.',
      content: `## 1. Bản chất của nạp chồng toán tử
- Các toán tử C++ (\`+\`, \`-\`, \`*\`, \`/\`, \`%\`, \`==\`...) thực chất là **các hàm** được gọi bằng cú pháp trung tố (\`x + 7\` tương đương \`+(x, 7)\`).
- Ta có thể nạp chồng toán tử để làm việc trực quan với các kiểu lớp tự định nghĩa (luôn giữ ý nghĩa tương đồng với thao tác quen thuộc).

## 2. Nạp chồng toán tử độc lập (ngoài lớp) & Kiểu trả về \`const\`
\`\`\`cpp
const Money operator +(const Money& amount1, const Money& amount2) {
    int allCents1 = amount1.getCents() + amount1.getDollars() * 100;
    int allCents2 = amount2.getCents() + amount2.getDollars() * 100;
    int sumAllCents = allCents1 + allCents2;
    int absAllCents = abs(sumAllCents);
    int finalDollars = absAllCents / 100;
    int finalCents = absAllCents % 100;
    if (sumAllCents < 0) { finalDollars = -finalDollars; finalCents = -finalCents; }
    return Money(finalDollars, finalCents);
}

bool operator ==(const Money& amount1, const Money& amount2) {
    return (amount1.getDollars() == amount2.getDollars())
        && (amount1.getCents() == amount2.getCents());
}
\`\`\`
- **Tại sao nên trả về \`const Money\`?** Để đối tượng tạm tạo ra từ \`m1 + m2\` là hằng (không bị sửa đổi ngoài ý muốn).
- **Toán tử một ngôi (chỉ 1 toán hạng):** Ví dụ đổi dấu \`-\` (cùng tồn tại song song với phép trừ hai ngôi \`-\`):
\`\`\`cpp
const Money operator -(const Money& amount) {
    return Money(-amount.getDollars(), -amount.getCents());
}
\`\`\`

## 3. Nạp chồng như hàm thành viên & Lưu ý các toán tử đặc biệt
- Khi nạp chồng toán tử hai ngôi là **hàm thành viên**, hàm chỉ nhận **1 tham số** (đối tượng gọi đóng vai trò toán hạng thứ nhất: \`cost + tax\` hiểu như \`cost.+(tax)\`):
  \`const Money operator +(const Money& amount);\`
- **Toán tử gọi hàm \`()\`:** Bắt buộc là **hàm thành viên**, có thể nhận số lượng đối số bất kỳ, cho phép dùng đối tượng giống như một hàm (\`anObject(42);\`).
- **Không nên nạp chồng \`&&\`, \`||\`, và toán tử dấu phẩy \`,\`** vì phiên bản nạp chồng sẽ làm mất cơ chế **đánh giá tắt (short-circuit evaluation)**.

## 4. Hàm bạn (\`friend\`) và Lớp bạn (\`friend class\`)
- Toán tử độc lập ngoài lớp phải gọi qua \`getDollars()/getCents()\` gây phụ phí lời gọi.
- Khai báo từ khoá **\`friend\`** bên trong lớp cho phép hàm ngoài lớp **truy cập trực tiếp thành viên \`private\`** giống hàm thành viên (nhưng bản thân hàm bạn **không phải** hàm thành viên):
\`\`\`cpp
class Money {
public:
    friend const Money operator +(const Money& a1, const Money& a2);
    friend bool operator ==(const Money& a1, const Money& a2);
private:
    int dollars, cents;
};
\`\`\`
- **Lớp bạn (\`friend class F;\`):** Đặt trong lớp \`C\` để toàn bộ hàm thành viên của lớp \`F\` trở thành bạn của \`C\` (lưu ý quan hệ bạn **không có tính đối xứng**, chiều ngược lại không đúng).`
    },
    {
      slug: 'oop-5-2',
      han: '流',
      title: 'Bài 5.2 — Tham chiếu, Nạp chồng <<, >> và =, [], ++, --',
      category: 'Bài 5 · Nạp chồng toán tử',
      minutes: 40,
      exp: 360,
      tier: 4,
      description: 'Trả về tham chiếu, nạp chồng toán tử nhập/xuất (<<, >>) cho phép nối tiếp, toán tử gán (=), mảng ([]) và tăng giảm tiền tố/hậu tố.',
      content: `## 1. Tham chiếu & Trả về tham chiếu
- **Tham chiếu** là tên bí danh trỏ tới vị trí lưu trữ của biến khác (\`int robert; int& bob = robert;\` → đổi \`bob\` sẽ đổi \`robert\`).
- **Trả về tham chiếu** (\`double& f(double& v) { return v; }\`):
  - Kiểu trả về \`double&\` khác \`double\` và phải khớp giữa khai báo và định nghĩa.
  - Giá trị trả về **phải có vị trí bộ nhớ tồn tại** (không được trả tham chiếu tới biểu thức tạm như \`x + 5\`).

## 2. Nạp chồng toán tử xuất \`<<\` và nhập \`>>\`
Cho phép dùng tự nhiên \`cin >> myObj; cout << myObj;\` và **nối tiếp nhiều lần** (\`cout << "I have " << amount << endl;\`) nhờ **trả về tham chiếu luồng** (\`ostream&\`, \`istream&\`). Thường khai báo là hàm \`friend\`:

\`\`\`cpp
// Khai báo trong class Money:
friend ostream& operator <<(ostream& outputStream, const Money& amount);
friend istream& operator >>(istream& inputStream, Money& amount);

// Định nghĩa:
ostream& operator <<(ostream& outputStream, const Money& amount) {
    int absDollars = abs(amount.dollars);
    int absCents = abs(amount.cents);
    outputStream << ((amount.dollars < 0 || amount.cents < 0) ? "$-" : "$") << absDollars;
    outputStream << (absCents >= 10 ? "." : ".0") << absCents;
    return outputStream; // Trả về tham chiếu để nối tiếp
}

istream& operator >>(istream& inputStream, Money& amount) {
    char dollarSign;
    inputStream >> dollarSign;
    if (dollarSign != '$') { cout << "Khong co dau dollar!\\n"; exit(1); }
    double amountAsDouble;
    inputStream >> amountAsDouble;
    amount.dollars = amount.dollarsPart(amountAsDouble);
    amount.cents = amount.centsPart(amountAsDouble);
    return inputStream;  // Trả về tham chiếu để nối tiếp
}
\`\`\`

## 3. Các toán tử đặc biệt: \`=\`, \`[]\`, \`++\`, \`--\`
- **Toán tử gán (\`=\`):**
  - **Bắt buộc** là hàm thành viên.
  - C++ tạo sẵn toán tử gán mặc định (sao chép từng biến thành viên) — đủ dùng cho lớp đơn giản, **nhưng nếu lớp có con trỏ thì phải tự viết**.
- **Toán tử tăng/giảm (\`++\`, \`--\`):**
  - Nạp chồng chuẩn (không tham số phụ) → phiên bản **tiền tố** (\`++x\`).
  - Thêm tham số đánh dấu kiểu \`int\` → phiên bản **hậu tố** (\`x++\`), giúp trình biên dịch phân biệt.
- **Toán tử chỉ số mảng (\`[]\`):**
  - **Bắt buộc** là hàm thành viên và **phải trả về một tham chiếu** (để có thể gán giá trị như \`arr[i] = val;\`).`
    }
  ]
};
