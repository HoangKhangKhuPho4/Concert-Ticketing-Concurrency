export async function uploadToCloudinary(file) {
  if (!file) {
    throw new Error('Chưa chọn file ảnh.');
  }

  // Validate file type
  if (!file.type.startsWith('image/')) {
    throw new Error('Chỉ chấp nhận file định dạng hình ảnh (PNG, JPG, JPEG, WEBP...).');
  }

  // Validate file size (max 5MB)
  const maxSize = 5 * 1024 * 1024;
  if (file.size > maxSize) {
    throw new Error('Kích thước ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 5MB.');
  }

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset || cloudName === 'your_cloud_name') {
    throw new Error('Chưa cấu hình Cloud Name hoặc Upload Preset trong file .env');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || 'Không thể tải ảnh lên Cloudinary.');
  }

  return data.secure_url;
}

