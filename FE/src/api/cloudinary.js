export async function uploadToCloudinary(file) {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  // Debug bằng Alert để thấy tận mắt trên Server
  if (!cloudName || !uploadPreset) {
     alert(`LỖI CONFIG: CloudName=${cloudName}, Preset=${uploadPreset}`);
     throw new Error(`Cấu hình Cloudinary bị thiếu.`);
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
    alert(`LỖI CLOUDINARY: ${data.error?.message}`);
    throw new Error(data.error?.message || 'Lỗi upload Cloudinary');
  }

  return data.secure_url;
}

