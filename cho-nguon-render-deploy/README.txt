CHO NGUON MARKETPLACE 2.1 — RENDER DEPLOY GUIDE
================================================

A. TRƯỚC KHI ĐƯA LÊN MẠNG
- Đây là dự án Node.js + Express, phải tạo Render Web Service (không chọn Static Site).
- Đăng ký/đăng nhập Render và GitHub bằng tài khoản của bạn. Không gửi mật khẩu cho người khác.
- Tải ZIP, giải nén, tạo repository GitHub mới và upload toàn bộ NỘI DUNG thư mục dự án (package.json, render.yaml, server/, public/...). Không upload node_modules, .env hay mật khẩu.
- Tại GitHub, để repository Private nếu không muốn mã nguồn công khai.

B. TRIỂN KHAI TRÊN RENDER
Cách dễ nhất dùng Blueprint:
1. Vào https://dashboard.render.com/blueprints
2. Chọn New Blueprint Instance / Connect a repository.
3. Chọn repository Chợ Nguồn vừa đưa lên GitHub.
4. Render đọc render.yaml. Kiểm tra dịch vụ là Web Service, tên cho dễ nhớ.
5. Tại biến ADMIN_PASSWORD, nhập mật khẩu quản trị mới, dài và khó đoán. Không dùng mật khẩu mặc định.
6. Tạo Blueprint và chờ deploy hoàn tất.
7. Mở URL .onrender.com mà Render cung cấp.

Nếu tạo Web Service thủ công:
- Root Directory: để trống (thư mục gốc repo)
- Runtime: Node
- Build Command: npm install
- Start Command: npm start
- Health Check Path: /api/health
- Environment:
  NODE_ENV = production
  SESSION_SECRET = chuỗi bí mật ngẫu nhiên dài
  ADMIN_PASSWORD = mật khẩu admin mới
  DATA_DIR = /var/data
- Gắn Persistent Disk mount path /var/data. Bản này lưu JSON ở đó. Persistent Disk chỉ dùng được trên gói trả phí; nếu chọn Free thì dữ liệu file có thể mất khi restart/redeploy. Tốt hơn cho website kinh doanh lâu dài là chuyển sang Render Postgres.
Tài liệu chính thức:
https://render.com/docs/deploy-node-express-app
https://render.com/docs/blueprint-spec
https://render.com/docs/disks

C. TÀI KHOẢN QUẢN TRỊ
Email đăng nhập: admin@chonguon.local
Mật khẩu: giá trị ADMIN_PASSWORD bạn đã tự đặt trên Render.
Đăng nhập bằng email ở trên (không phải username "admin").
Không chia sẻ thông tin đăng nhập. Nếu cần đổi mật khẩu admin sau khi tạo tài khoản, cần bổ sung luồng đổi mật khẩu an toàn hoặc thay dữ liệu quản trị ở backend.

D. KẾT NỐI DESIGNER VỚI WEBSITE
1. Mở website online và đăng nhập Admin.
2. Mở mục Thiết kế website.
3. Thêm/sửa thành phần, nhấn Lưu thiết kế.
4. Designer gửi nội dung lên /api/design; website chính tải bản thiết kế đã xuất bản.
Lưu ý: bản hiện tại chèn các khối thiết kế vào khu vực nội dung tùy chỉnh phía dưới trang chủ; chưa cho phép thay thế toàn bộ header, menu, luồng checkout hoặc tất cả thành phần thương mại điện tử.

E. CÁC VIỆC CẦN HOÀN THIỆN TRƯỚC KHI KINH DOANH THẬT
- Kiểm thử lại toàn bộ đăng ký/đăng nhập/đặt hàng/admin trên môi trường production. Đây là bản nền tảng/demo, chưa được kiểm toán bảo mật.
- Hiện session store mặc định của express-session là MemoryStore, không phù hợp production nhiều người dùng/scale; cần thay bằng Redis hoặc session store bền vững.
- Cần CSRF protection, rate limit đăng nhập, xác minh email, reset mật khẩu, phân trang, log, backup và cơ chế phục hồi.
- Dữ liệu JSON không phù hợp nhiều người dùng/scale; chuyển sang PostgreSQL trước khi sử dụng thật.
- Chưa tích hợp thanh toán, vận chuyển, hóa đơn hoặc AI model trực tuyến. AI Designer hiện tạo mẫu theo quy tắc, chưa phải AI sinh code thực.
- Không nhập API key bí mật vào frontend; chỉ lưu secrets ở Environment Variables và gọi AI từ backend.

F. LƯU Ý CHI PHÍ / SLEEP
Render Free Web Services có thể tự sleep sau thời gian không hoạt động và khởi động lại chậm khi có lượt truy cập mới. Dữ liệu trên filesystem mặc định là ephemeral; muốn giữ file phải dùng persistent disk (gói phù hợp) hoặc cơ sở dữ liệu managed. Xem tài liệu Render mới nhất trước khi chọn gói:
https://render.com/docs/your-first-deploy
https://render.com/docs/faq

Chợ Nguồn là dự án marketplace demo độc lập, lấy cảm hứng từ mô hình B2B,
không phải website chính thức và không liên kết với Alibaba.
