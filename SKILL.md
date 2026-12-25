---
name: maven-windows
description: Cách chạy Maven (mvn) đúng trên Windows. BẮT BUỘC dùng skill này mỗi khi cần build, test, compile, package, clean hoặc chạy bất kỳ lệnh Maven nào trong dự án Java/Spring Boot trên Windows, kể cả khi người dùng chỉ nói "build đi", "chạy test", "chạy project", hoặc khi gặp lỗi "'mvn' is not recognized", "mvn is not recognized as the name of a cmdlet", "JAVA_HOME not set" hoặc "mvn.cmd".
---

# Chạy Maven trên Windows

## Vấn đề cần nhớ

Trên Windows, `mvn` KHÔNG phải một chương trình thực thi thông thường. Nó là file script `mvn.cmd` (hoặc `mvnw.cmd` nếu dùng Maven Wrapper). Hệ điều hành phải TÌM ĐƯỢC file này (qua thư mục hiện tại hoặc biến môi trường `PATH`) thì mới chạy được. Vì vậy gõ `mvn ...` có thể báo lỗi dù Maven đã cài.

KHÔNG được:
- Cứ gõ lại `mvn ...` nhiều lần khi đã bị lỗi "not recognized".
- Dùng cú pháp của Linux/macOS như `./mvnw`, `export JAVA_HOME=...`, `&&` trong PowerShell cũ, `ls`, `rm -rf`, `cat`.
- Tự đoán đường dẫn Maven hay JDK mà không kiểm tra.

## Quy trình bắt buộc (làm theo đúng thứ tự)

### Bước 1: Xác định đang dùng shell nào
- PowerShell: dấu nhắc bắt đầu bằng `PS C:\...>`
- CMD: dấu nhắc bắt đầu bằng `C:\...>`

### Bước 2: Tìm file Maven trong dự án trước (ưu tiên Maven Wrapper)
Kiểm tra thư mục gốc dự án (nơi có `pom.xml`) xem có file `mvnw.cmd` không.

PowerShell:
```powershell
Test-Path .\mvnw.cmd
```
CMD:
```cmd
dir mvnw.cmd
```

- Nếu CÓ `mvnw.cmd` → dùng nó (xem Bước 3A).
- Nếu KHÔNG có → kiểm tra Maven đã cài trên máy (Bước 3B).

### Bước 3A: Chạy bằng Maven Wrapper (khuyến nghị)

PowerShell:
```powershell
.\mvnw.cmd clean install
```
CMD:
```cmd
mvnw.cmd clean install
```
Lưu ý: PowerShell bắt buộc phải có `.\` ở đầu, nếu không sẽ báo không tìm thấy lệnh.

### Bước 3B: Chạy bằng Maven đã cài trên máy

1. Kiểm tra Windows có tìm thấy `mvn` không:
   ```powershell
   Get-Command mvn
   ```
   hoặc CMD: `where mvn`
2. Nếu tìm thấy → chạy `mvn clean install` bình thường.
3. Nếu KHÔNG tìm thấy → tìm file `mvn.cmd` trên máy:
   ```powershell
   Get-ChildItem -Path C:\ -Filter mvn.cmd -Recurse -ErrorAction SilentlyContinue | Select-Object -First 5 FullName
   ```
   Sau đó chạy bằng ĐƯỜNG DẪN ĐẦY ĐỦ (dùng dấu `&` trong PowerShell và đặt trong dấu nháy nếu đường dẫn có khoảng trắng):
   ```powershell
   & "C:\Tools\apache-maven-3.9.9\bin\mvn.cmd" clean install
   ```
   CMD:
   ```cmd
   "C:\Tools\apache-maven-3.9.9\bin\mvn.cmd" clean install
   ```
4. Nếu máy chưa có Maven → báo cho người dùng và đề xuất dùng Maven Wrapper hoặc cài Maven. Không tự cài khi chưa được cho phép.

### Bước 4: Kiểm tra Java (Maven cần JDK)

```powershell
java -version
echo $env:JAVA_HOME
```
CMD: `echo %JAVA_HOME%`

Nếu `JAVA_HOME` trống hoặc sai, chỉ đặt tạm cho phiên làm việc hiện tại:

PowerShell:
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```
CMD:
```cmd
set JAVA_HOME=C:\Program Files\Java\jdk-21
set PATH=%JAVA_HOME%\bin;%PATH%
```
(Thay đường dẫn bằng thư mục JDK thật, kiểm tra bằng `dir "C:\Program Files\Java"`.)

## Mẹo xử lý lỗi thường gặp

| Lỗi | Nguyên nhân | Cách xử lý |
|---|---|---|
| `'mvn' is not recognized...` | Maven chưa có trong PATH | Dùng `mvnw.cmd` hoặc đường dẫn đầy đủ tới `mvn.cmd` |
| `The term 'mvnw.cmd' is not recognized` (PowerShell) | Thiếu `.\` | Gõ `.\mvnw.cmd` |
| `JAVA_HOME not found` / `JAVA_HOME is set to an invalid directory` | JDK chưa cấu hình | Làm Bước 4 |
| `No POM in this directory` | Đang đứng sai thư mục | `cd` vào thư mục có `pom.xml` |
| Chạy xong nhưng lỗi tiếng Việt/đường dẫn có dấu cách | Đường dẫn không có nháy | Đặt đường dẫn trong dấu `" "` |

## Quy tắc ghi nhớ

1. Luôn kiểm tra file `mvnw.cmd` / `mvn.cmd` trước khi chạy, không chạy mò.
2. Ưu tiên `mvnw.cmd` hơn `mvn`.
3. PowerShell: dùng `.\mvnw.cmd` hoặc `& "đường\dẫn\mvn.cmd"`.
4. Nếu một cách bị lỗi, đổi cách theo bảng trên, không lặp lại lệnh cũ.
5. Chỉ chạy lệnh có cú pháp Windows. Không dùng lệnh Linux/macOS.
