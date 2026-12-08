# API v1

GET /api/v1/health trả phiên bản, sync và AI. POST /guest/session tạo phiên thử nghiệm; GET/PUT /guest/profile đọc/ghi hồ sơ của cookie; DELETE /guest/session xóa phiên và snapshot. Payload {profile,revision}; 409 với bản ghi cũ, 413 trên 8192 byte. Lỗi trả {error:{code}}. Sync bị tắt mặc định, không có giao diện đồng bộ cloud.
