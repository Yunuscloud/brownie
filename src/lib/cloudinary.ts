export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
  );
}

/**
 * Injects automatic WebP/AVIF format & quality optimization into a Cloudinary delivery URL.
 */
export function optimizeCloudinaryUrl(url: string): string {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }
  if (url.includes("/upload/f_auto")) {
    return url;
  }
  return url.replace("/upload/", "/upload/f_auto,q_auto:good,w_1200,c_limit/");
}

/**
 * Compresses & resizes a local image file in the browser into a lightweight
 * WebP/JPEG data URL so device uploads ALWAYS succeed even without Cloudinary.
 */
export function compressImageToDataUrl(
  file: File,
  maxDimension = 1000,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Görsel dosyası okunamadı."));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const webp = canvas.toDataURL("image/webp", quality);
          if (webp.startsWith("data:image/webp")) {
            resolve(webp);
          } else {
            resolve(canvas.toDataURL("image/jpeg", quality));
          }
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadToCloudinary(
  file: File
): Promise<CloudinaryUploadResult> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (cloudName && uploadPreset) {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", uploadPreset);
      formData.append("folder", "brownie-luxury");

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data?.secure_url) {
          return {
            url: optimizeCloudinaryUrl(data.secure_url),
            publicId: data.public_id,
          };
        }
      }
    } catch {
      // Fall through cleanly to local compressed data URL
    }
  }

  // Fallback: compress & store directly as optimized WebP/JPEG data URL
  const dataUrl = await compressImageToDataUrl(file);
  return {
    url: dataUrl,
    publicId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  };
}
