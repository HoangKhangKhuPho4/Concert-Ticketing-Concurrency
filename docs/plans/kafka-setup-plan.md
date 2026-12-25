# Kế hoạch Thiết lập & Kiểm thử Apache Kafka trên Windows (KRaft Mode)

> **Tài liệu tham khảo chính thức:** [Apache Kafka Quickstart](https://kafka.apache.org/quickstart/)  
> **Mục tiêu:** Thiết lập môi trường Apache Kafka ở chế độ KRaft (không dùng ZooKeeper) trên Windows và kiểm thử gửi/nhận event thành công.

---

## 📋 Các Bước Triển khai Chi tiết

### Bước 1: Kiểm tra điều kiện tiên quyết (Prerequisites)
- **Java Runtime (JDK 11+):** Kafka yêu cầu Java. Dự án hiện tại đang dùng JDK 21 nên môi trường đã sẵn sàng. 
- Kiểm tra bằng lệnh:
  ```powershell
  java -version
  ```

### Bước 2: Tải và Giải nén Apache Kafka
1. Tải bản phân phối binary mới nhất từ [trang chủ Kafka](https://kafka.apache.org/downloads) (ví dụ: định dạng `.tgz` hoặc `.zip`).
2. Giải nén vào một thư mục ngắn gọn trên ổ đĩa để tránh lỗi đường dẫn quá dài trên Windows:
   - Ví dụ: `C:\kafka` hoặc `D:\kafka`.

### Bước 3: Khởi tạo Cluster ID & Định dạng Storage (KRaft Mode)
*Từ phiên bản 3.x, Kafka đã loại bỏ hoàn toàn ZooKeeper và chuyển sang sử dụng KRaft (Kafka Raft Metadata Mode).*
1. Mở PowerShell tại thư mục gốc của Kafka (`C:\kafka` hoặc tương đương).
2. Tạo UUID ngẫu nhiên cho cluster:
   ```powershell
   .\bin\windows\kafka-storage.sh random-uuid
   ```
3. Format thư mục log dữ liệu với Cluster ID vừa tạo (sử dụng file cấu hình `config\kraft\server.properties`):
   ```powershell
   .\bin\windows\kafka-storage.sh format -t <CLUSTER_ID_VUA_TAO> -c .\config\kraft\server.properties
   ```

### Bước 4: Khởi động Kafka Broker
1. Chạy lệnh khởi động server Kafka ở chế độ KRaft:
   ```powershell
   .\bin\windows\kafka-server-start.bat .\config\kraft\server.properties
   ```
2. **Lưu ý:** Giữ nguyên cửa sổ terminal này để Kafka tiếp tục chạy (lắng nghe ở cổng mặc định `9092`).

### Bước 5: Kiểm tra Gửi & Nhận Event (Produce & Consume Test)
1. **Tạo Topic thử nghiệm** (ví dụ: `ticket-events`):
   ```powershell
   .\bin\windows\kafka-topics.bat --create --topic ticket-events --bootstrap-server localhost:9092 --partitions 1 --replication-factor 1
   ```
2. **Khởi động Kafka Console Producer** (để gửi message):
   ```powershell
   .\bin\windows\kafka-console-producer.bat --topic ticket-events --bootstrap-server localhost:9092
   ```
   *(Nhập một vài dòng văn bản/event và nhấn Enter để gửi).*
3. **Khởi động Kafka Console Consumer** ở một cửa sổ terminal khác (để nhận message):
   ```powershell
   .\bin\windows\kafka-console-consumer.bat --topic ticket-events --from-beginning --bootstrap-server localhost:9092
   ```
   *(Xác nhận các message đã gửi ở Producer xuất hiện chính xác bên Consumer).*

---
*Ghi chú:* Khi không sử dụng nữa, bạn có thể tắt các cửa sổ terminal chạy broker để giải phóng tài nguyên.
